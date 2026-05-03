// ============================================================
// Single Palace Operations — Get, Update, Delete
// ============================================================

import { NextRequest, NextResponse } from 'next/server';
import { db } from '@/lib/db';

// ── GET: Fetch a single palace by ID ──
export async function GET(
  request: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    const { id } = await params;

    if (!id) {
      return NextResponse.json(
        { error: 'Palace ID is required.' },
        { status: 400 }
      );
    }

    const palace = await db.palace.findUnique({
      where: { id },
      include: {
        memoryPoints: {
          include: {
            reviewLogs: { orderBy: { createdAt: 'desc' }, take: 1 },
          },
          orderBy: { order: 'asc' },
        },
      },
    });

    if (!palace) {
      return NextResponse.json(
        { error: 'Palace not found. It may have been deleted.' },
        { status: 404 }
      );
    }

    const enriched = {
      ...palace,
      waypoints: JSON.parse(palace.waypoints || '[]'),
      memoryPoints: palace.memoryPoints.map((mp) => ({
        ...mp,
        waypoint: JSON.parse(mp.waypoint || '{}'),
        easeFactor: mp.reviewLogs[0]?.easeFactor ?? 2.5,
        interval: mp.reviewLogs[0]?.interval ?? 1,
        repetitions: mp.reviewLogs[0]?.repetitions ?? 0,
        nextReview: mp.reviewLogs[0]?.nextReview
          ? mp.reviewLogs[0].nextReview.toISOString()
          : new Date().toISOString(),
        lastQuality: mp.reviewLogs[0]?.quality,
      })),
    };

    return NextResponse.json({ palace: enriched });
  } catch (error) {
    console.error('Error fetching palace:', error);
    return NextResponse.json(
      { error: 'Failed to fetch palace.' },
      { status: 500 }
    );
  }
}

// ── DELETE: Delete a palace by ID ──
export async function DELETE(
  request: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    const { id } = await params;

    if (!id) {
      return NextResponse.json(
        { error: 'Palace ID is required.' },
        { status: 400 }
      );
    }

    // Check palace exists
    const existing = await db.palace.findUnique({ where: { id } });
    if (!existing) {
      return NextResponse.json(
        { error: 'Palace not found.' },
        { status: 404 }
      );
    }

    await db.palace.delete({ where: { id } });

    return NextResponse.json({
      message: 'Palace deleted successfully.',
    });
  } catch (error) {
    console.error('Error deleting palace:', error);
    return NextResponse.json(
      { error: 'Failed to delete palace.' },
      { status: 500 }
    );
  }
}
