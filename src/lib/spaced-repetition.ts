// ============================================================
// SM-2 Spaced Repetition Algorithm
// ============================================================
// Based on the SuperMemo 2 algorithm by Piotr Wozniak
// Reference: https://en.wikipedia.org/wiki/SuperMemo#Description_of_SM-2_algorithm
// ============================================================

import type { SM2Params } from '@/types';

/** Minimum ease factor to prevent cards from becoming too hard */
const MIN_EASE_FACTOR = 1.3;
/** Default ease factor for new cards */
const DEFAULT_EASE_FACTOR = 2.5;
/** Quality response: 0 = no recall, 5 = perfect recall */
type Quality = 0 | 1 | 2 | 3 | 4 | 5;

/**
 * Validates that a quality rating is within the allowed range.
 * @throws {Error} If quality is not an integer between 0 and 5
 */
function validateQuality(quality: number): asserts quality is Quality {
  if (!Number.isInteger(quality) || quality < 0 || quality > 5) {
    throw new Error(
      `Invalid quality rating: ${quality}. Must be an integer between 0 and 5.`
    );
  }
}

/**
 * Applies the SM-2 algorithm to calculate the next review parameters.
 *
 * The algorithm works as follows:
 * - Quality < 3: Reset repetitions, review again soon
 * - Quality >= 3: Increase interval using progressive spacing
 * - Ease factor adjusts based on response quality
 *
 * @param current - Current SM-2 parameters for the memory point
 * @param quality - User's self-assessed recall quality (0-5)
 * @returns Updated SM-2 parameters with next interval
 */
export function calculateNextReview(
  current: SM2Params,
  quality: number
): SM2Params & { nextReview: Date } {
  validateQuality(quality);

  const { easeFactor, interval, repetitions } = current;

  let newEaseFactor = easeFactor;
  let newInterval = interval;
  let newRepetitions = repetitions;

  // Update ease factor: EF' = EF + (0.1 - (5 - q) * (0.08 + (5 - q) * 0.02))
  newEaseFactor =
    easeFactor + (0.1 - (5 - quality) * (0.08 + (5 - quality) * 0.02));

  // Enforce minimum ease factor
  if (newEaseFactor < MIN_EASE_FACTOR) {
    newEaseFactor = MIN_EASE_FACTOR;
  }

  if (quality >= 3) {
    // Correct response — increase interval
    if (newRepetitions === 0) {
      newInterval = 1; // First correct: review in 1 day
    } else if (newRepetitions === 1) {
      newInterval = 6; // Second correct: review in 6 days
    } else {
      // Subsequent: multiply by ease factor
      newInterval = Math.round(interval * newEaseFactor);
    }
    newRepetitions += 1;
  } else {
    // Incorrect response — reset repetitions, review again soon
    newRepetitions = 0;
    newInterval = 1;
  }

  return {
    easeFactor: Math.round(newEaseFactor * 100) / 100,
    interval: newInterval,
    repetitions: newRepetitions,
    nextReview: new Date(Date.now() + newInterval * 24 * 60 * 60 * 1000),
  };
}

/**
 * Creates default SM-2 parameters for a new memory point.
 * New items should be reviewed within 1 day.
 */
export function createDefaultSM2(): SM2Params {
  return {
    easeFactor: DEFAULT_EASE_FACTOR,
    interval: 1,
    repetitions: 0,
  };
}

/**
 * Calculates the memory strength percentage based on SM-2 parameters.
 * Strength ranges from 0% (never reviewed) to 100% (well mastered).
 *
 * Formula considers:
 * - Number of successful repetitions
 * - Current interval (longer = stronger)
 * - Ease factor (higher = easier to recall)
 */
export function calculateMemoryStrength(params: SM2Params): number {
  if (params.repetitions === 0) return 0;

  // Weighted calculation
  const repScore = Math.min(params.repetitions / 8, 1) * 40; // 0-40%
  const intervalScore = Math.min(Math.log2(params.interval) / 8, 1) * 35; // 0-35%
  const easeScore = Math.min((params.easeFactor - 1.3) / 2.2, 1) * 25; // 0-25%

  return Math.round(repScore + intervalScore + easeScore);
}

/**
 * Returns a human-readable label for the memory strength level.
 */
export function getStrengthLabel(strength: number): string {
  if (strength === 0) return 'New';
  if (strength < 25) return 'Learning';
  if (strength < 50) return 'Familiar';
  if (strength < 75) return 'Known';
  if (strength < 90) return 'Strong';
  return 'Mastered';
}

/**
 * Returns a color class based on memory strength.
 */
export function getStrengthColor(strength: number): string {
  if (strength === 0) return 'text-gray-400';
  if (strength < 25) return 'text-red-400';
  if (strength < 50) return 'text-orange-400';
  if (strength < 75) return 'text-yellow-400';
  if (strength < 90) return 'text-emerald-400';
  return 'text-emerald-600';
}
