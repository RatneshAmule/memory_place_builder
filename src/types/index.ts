// ============================================================
// Memory Palace Builder — Type Definitions
// ============================================================

/** Geographic coordinate */
export interface Coordinates {
  lat: number;
  lng: number;
}

/** A waypoint along the memory palace route */
export interface Waypoint extends Coordinates {
  id?: string;
}

/** Palace creation input from user */
export interface PalaceCreateInput {
  title: string;
  description?: string;
  topic: string;
  startLocation: string;
  endLocation: string;
  facts: string[];
}

/** AI-generated scene for a memory point */
export interface GeneratedScene {
  fact: string;
  scene: string;
  sceneImage: string;
}

/** Memory point with spaced repetition data */
export interface MemoryPointWithReview extends GeneratedScene {
  id: string;
  palaceId: string;
  order: number;
  waypoint: Coordinates;
  easeFactor: number;
  interval: number;
  repetitions: number;
  nextReview: string;
  lastQuality?: number;
}

/** Full palace with all data */
export interface PalaceWithPoints {
  id: string;
  title: string;
  description: string | null;
  topic: string;
  startLocation: string;
  endLocation: string;
  waypoints: Waypoint[];
  createdAt: string;
  updatedAt: string;
  memoryPoints: MemoryPointWithReview[];
}

/** Spaced repetition review result */
export interface ReviewResult {
  memoryPointId: string;
  quality: number;
  easeFactor: number;
  interval: number;
  repetitions: number;
  nextReview: string;
}

/** SM-2 algorithm parameters */
export interface SM2Params {
  easeFactor: number;
  interval: number;
  repetitions: number;
}

/** App navigation views */
export type AppView =
  | 'landing'
  | 'create'
  | 'palaces'
  | 'walk'
  | 'review'
  | 'review-session';

/** Walkthrough mode step */
export interface WalkStep {
  index: number;
  fact: string;
  scene: string;
  sceneImage: string;
  coordinates: Coordinates;
  isRevealed: boolean;
}

/** Palace stats for dashboard */
export interface PalaceStats {
  totalPalaces: number;
  totalMemories: number;
  masteredMemories: number;
  dueForReview: number;
  averageEase: number;
}
