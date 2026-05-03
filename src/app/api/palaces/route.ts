// ============================================================
// Palace CRUD API — Create, Read, Update, Delete operations
// ============================================================

import { NextRequest, NextResponse } from 'next/server';
import { db } from '@/lib/db';
import type { PalaceWithPoints, MemoryPointWithReview, PalaceStats } from '@/types';

// ── GET: Fetch all palaces with their memory points ──
export async function GET() {
  try {
    const palaces = await db.palace.findMany({
      orderBy: { createdAt: 'desc' },
      include: {
        memoryPoints: {
          include: {
            reviewLogs: {
              orderBy: { createdAt: 'desc' },
              take: 1,
            },
          },
          orderBy: { order: 'asc' },
        },
      },
    });

    const enriched: PalaceWithPoints[] = palaces.map((palace) => ({
      id: palace.id,
      title: palace.title,
      description: palace.description,
      topic: palace.topic,
      startLocation: palace.startLocation,
      endLocation: palace.endLocation,
      waypoints: JSON.parse(palace.waypoints || '[]'),
      createdAt: palace.createdAt.toISOString(),
      updatedAt: palace.updatedAt.toISOString(),
      memoryPoints: palace.memoryPoints.map((mp) => {
        const latestReview = mp.reviewLogs[0];
        return {
          id: mp.id,
          palaceId: mp.palaceId,
          order: mp.order,
          fact: mp.fact,
          scene: mp.scene,
          sceneImage: mp.sceneImage ?? '',
          waypoint: JSON.parse(mp.waypoint || '{}'),
          easeFactor: latestReview?.easeFactor ?? 2.5,
          interval: latestReview?.interval ?? 1,
          repetitions: latestReview?.repetitions ?? 0,
          nextReview: latestReview?.nextReview
            ? latestReview.nextReview.toISOString()
            : new Date().toISOString(),
          lastQuality: latestReview?.quality,
        } satisfies MemoryPointWithReview;
      }),
    }));

    return NextResponse.json({ palaces: enriched });
  } catch (error) {
    console.error('Error fetching palaces:', error);
    return NextResponse.json(
      { error: 'Failed to fetch palaces. Please try again.' },
      { status: 500 }
    );
  }
}

// ── POST: Create a new palace with memory points ──
export async function POST(request: NextRequest) {
  try {
    const body = await request.json();
    const {
      title,
      description,
      topic,
      startLocation,
      endLocation,
      waypoints,
      memoryPoints,
    } = body;

    // Input validation
    if (!title?.trim()) {
      return NextResponse.json(
        { error: 'Palace title is required.' },
        { status: 400 }
      );
    }

    if (!topic?.trim()) {
      return NextResponse.json(
        { error: 'Topic is required.' },
        { status: 400 }
      );
    }

    if (!memoryPoints || !Array.isArray(memoryPoints) || memoryPoints.length === 0) {
      return NextResponse.json(
        { error: 'At least one memory point is required.' },
        { status: 400 }
      );
    }

    if (memoryPoints.length > 30) {
      return NextResponse.json(
        { error: 'Maximum 30 memory points per palace.' },
        { status: 400 }
      );
    }

    // Create palace with memory points in a transaction
    const palace = await db.$transaction(async (tx) => {
      const newPalace = await tx.palace.create({
        data: {
          title: title.trim(),
          description: description?.trim() || null,
          topic: topic.trim(),
          startLocation: startLocation || 'Unknown',
          endLocation: endLocation || 'Unknown',
          waypoints: JSON.stringify(waypoints || []),
        },
      });

      for (const mp of memoryPoints) {
        if (!mp.fact?.trim() || !mp.scene?.trim()) continue;

        await tx.memoryPoint.create({
          data: {
            palaceId: newPalace.id,
            order: mp.order ?? 0,
            fact: mp.fact.trim(),
            scene: mp.scene.trim(),
            sceneImage: mp.sceneImage?.trim() || null,
            waypoint: JSON.stringify(mp.waypoint || {}),
          },
        });
      }

      return newPalace;
    });

    return NextResponse.json(
      { message: 'Palace created successfully!', palaceId: palace.id },
      { status: 201 }
    );
  } catch (error) {
    console.error('Error creating palace:', error);
    return NextResponse.json(
      { error: 'Failed to create palace. Please check your input and try again.' },
      { status: 500 }
    );
  }
}
