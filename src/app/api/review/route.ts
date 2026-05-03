// ============================================================
// Review API — Submit spaced repetition review results
// ============================================================

import { NextRequest, NextResponse } from 'next/server';
import { db } from '@/lib/db';
import {
  calculateNextReview,
  calculateMemoryStrength,
} from '@/lib/spaced-repetition';

interface ReviewSubmitRequest {
  memoryPointId: string;
  quality: number; // 0-5
}

// ── POST: Submit a review for a memory point ──
export async function POST(request: NextRequest) {
  try {
    const body = await request.json();
    const { memoryPointId, quality } = body as ReviewSubmitRequest;

    // Validate inputs
    if (!memoryPointId || typeof memoryPointId !== 'string') {
      return NextResponse.json(
        { error: 'Memory point ID is required.' },
        { status: 400 }
      );
    }

    if (typeof quality !== 'number' || quality < 0 || quality > 5 || !Number.isInteger(quality)) {
      return NextResponse.json(
        { error: 'Quality must be an integer between 0 and 5.' },
        { status: 400 }
      );
    }

    // Fetch the memory point with its latest review
    const memoryPoint = await db.memoryPoint.findUnique({
      where: { id: memoryPointId },
      include: {
        reviewLogs: { orderBy: { createdAt: 'desc' }, take: 1 },
      },
    });

    if (!memoryPoint) {
      return NextResponse.json(
        { error: 'Memory point not found.' },
        { status: 404 }
      );
    }

    const latestReview = memoryPoint.reviewLogs[0];

    // Calculate next review using SM-2
    const result = calculateNextReview(
      {
        easeFactor: latestReview?.easeFactor ?? 2.5,
        interval: latestReview?.interval ?? 1,
        repetitions: latestReview?.repetitions ?? 0,
      },
      quality
    );

    // Save the review log
    const reviewLog = await db.reviewLog.create({
      data: {
        memoryPointId,
        quality,
        easeFactor: result.easeFactor,
        interval: result.interval,
        repetitions: result.repetitions,
        nextReview: result.nextReview,
      },
    });

    // Calculate new strength
    const strength = calculateMemoryStrength({
      easeFactor: result.easeFactor,
      interval: result.interval,
      repetitions: result.repetitions,
    });

    return NextResponse.json({
      message: 'Review recorded!',
      reviewLog: {
        id: reviewLog.id,
        quality: reviewLog.quality,
        easeFactor: result.easeFactor,
        interval: result.interval,
        repetitions: result.repetitions,
        nextReview: result.nextReview.toISOString(),
        strength,
      },
    });
  } catch (error) {
    console.error('Error submitting review:', error);
    return NextResponse.json(
      { error: 'Failed to submit review.' },
      { status: 500 }
    );
  }
}
