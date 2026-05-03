// ============================================================
// Gemini AI Scene Generation API
// ============================================================
// Uses Z.ai SDK (Gemini-powered) to transform dry facts
// into vivid, absurd, memorable visual scenes using the
// ancient Method of Loci (Memory Palace) technique.
// ============================================================

import { NextRequest, NextResponse } from 'next/server';
import type { GeneratedScene } from '@/types';

interface GenerateScenesRequest {
  facts: string[];
  topic: string;
  routeName: string;
}

/**
 * Generates vivid, memorable scenes for each fact using AI.
 * Each scene follows the Memory Palace technique:
 * - Bizarre/exaggerated imagery for stronger encoding
 * - Multi-sensory descriptions (sight, sound, smell, touch)
 * - Spatial anchoring to specific locations along the route
 * - Emotional triggers for deeper memory formation
 */
export async function POST(request: NextRequest) {
  try {
    const body = await request.json();
    const { facts, topic, routeName } = body as GenerateScenesRequest;

    // ── Input Validation ──
    if (!facts || !Array.isArray(facts) || facts.length === 0) {
      return NextResponse.json(
        { error: 'At least one fact is required to generate scenes.' },
        { status: 400 }
      );
    }

    if (facts.length > 30) {
      return NextResponse.json(
        { error: 'Maximum 30 facts per palace for optimal memory retention.' },
        { status: 400 }
      );
    }

    if (!topic || typeof topic !== 'string' || topic.trim().length === 0) {
      return NextResponse.json(
        { error: 'A topic is required to contextualize the scenes.' },
        { status: 400 }
      );
    }

    if (!routeName || typeof routeName !== 'string') {
      return NextResponse.json(
        { error: 'A route name is required to anchor scenes to locations.' },
        { status: 400 }
      );
    }

    // ── Build the AI Prompt ──
    const factsList = facts
      .map((f, i) => `${i + 1}. ${f}`)
      .join('\n');

    const prompt = `You are a world-class memory coach specializing in the ancient Method of Loci (Memory Palace) technique.

TOPIC: ${topic}
ROUTE: ${routeName}

TASK: Transform each of these dry facts into VIVID, ABSURD, UNFORGETTABLE visual scenes. Each scene should be placed at a specific location along the route.

RULES FOR SCENE CREATION:
1. Make it BIZARRE and EXAGGERATED — the brain remembers the unusual
2. Use ALL FIVE SENSES — what does it look, sound, smell, feel, taste like?
3. Add EMOTION — fear, surprise, joy, disgust amplify memory
4. Make it INTERACTIVE — imagine yourself physically interacting with the scene
5. Use SIZE EXAGGERATION — make important things enormous, unimportant tiny
6. Include a SPECIFIC LOCATION ANCHOR along the route for each scene
7. Keep scenes CONCISE but IMPACTFUL (2-3 sentences each)
8. Add a MEMORABLE HOOK — a wordplay, rhyme, or absurd detail that sticks

FACTS TO TRANSFORM:
${factsList}

RESPOND IN THIS EXACT JSON FORMAT (no markdown, no code blocks, just raw JSON):
{
  "scenes": [
    {
      "fact": "the original fact text",
      "scene": "vivid 2-3 sentence scene description with sensory details",
      "sceneImage": "detailed visual description for generating an illustration of this scene, include colors, lighting, mood, art style"
    }
  ]
}`;

    // ── Call Gemini AI via Z.ai SDK ──
    let aiResponse: string;
    try {
      const { default: ZAI } = await import('z-ai-web-dev-sdk');
      const zai = await ZAI.create();

      const completion = await zai.chat.completions.create({
        messages: [
          {
            role: 'system',
            content:
              'You are a memory palace expert. Always respond with valid JSON only. No markdown, no code blocks, no explanation — just the JSON object.',
          },
          { role: 'user', content: prompt },
        ],
        temperature: 0.9,
        max_tokens: 4000,
      });

      aiResponse =
        completion.choices?.[0]?.message?.content?.trim() ?? '';

      if (!aiResponse) {
        throw new Error('AI returned an empty response.');
      }
    } catch (aiError) {
      console.error('AI service error:', aiError);
      return NextResponse.json(
        {
          error:
            'Failed to generate scenes. The AI service is temporarily unavailable. Please try again.',
        },
        { status: 503 }
      );
    }

    // ── Parse AI Response ──
    let scenes: GeneratedScene[];
    try {
      // Strip markdown code blocks if present
      const cleaned = aiResponse
        .replace(/^```json?\s*/m, '')
        .replace(/\s*```$/m, '')
        .trim();

      const parsed = JSON.parse(cleaned);

      if (!parsed.scenes || !Array.isArray(parsed.scenes)) {
        throw new Error('AI response missing "scenes" array');
      }

      scenes = parsed.scenes.map(
        (s: { fact: string; scene: string; sceneImage: string }, i: number) => ({
          fact: s.fact || facts[i] || `Fact ${i + 1}`,
          scene:
            s.scene ||
            `Imagine ${facts[i] || 'this concept'} displayed in an unforgettable way at this location.`,
          sceneImage:
            s.sceneImage ||
            `An artistic, surreal illustration of: ${s.scene || facts[i] || 'a memory scene'}`,
        })
      );

      // Ensure we have exactly as many scenes as facts
      if (scenes.length < facts.length) {
        for (let i = scenes.length; i < facts.length; i++) {
          scenes.push({
            fact: facts[i],
            scene: `Visualize "${facts[i]}" as a giant glowing monument at this location. Walk around it, touch its surface, feel its texture.`,
            sceneImage: `A surreal illustration of the concept "${facts[i]}" as a monumental glowing structure`,
          });
        }
      }
    } catch (parseError) {
      console.error('Failed to parse AI response:', parseError);
      console.error('Raw AI response:', aiResponse);

      // Fallback: generate basic scenes without AI
      scenes = facts.map((fact) => ({
        fact,
        scene: `Picture "${fact}" as a giant, glowing 3D billboard at this location. Walk up to it, touch it, smell it — make it real in your mind.`,
        sceneImage: `A surreal, dreamlike illustration of "${fact}" as a monumental installation`,
      }));

      return NextResponse.json({
        scenes,
        warning:
          'AI response was not in expected format. Using fallback scene templates.',
      });
    }

    return NextResponse.json({ scenes });
  } catch (error) {
    console.error('Unexpected error in generate-scenes:', error);
    return NextResponse.json(
      {
        error:
          'An unexpected error occurred while generating scenes. Please try again.',
      },
      { status: 500 }
    );
  }
}
