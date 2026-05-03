// ============================================================
// Application State Management — Zustand Store
// ============================================================

import { create } from 'zustand';
import type {
  AppView,
  PalaceWithPoints,
  GeneratedScene,
  Coordinates,
  WalkStep,
} from '@/types';

// ── State Interfaces ──

interface CreatePalaceState {
  title: string;
  description: string;
  topic: string;
  routeKey: string;
  facts: string[];
  generatedScenes: GeneratedScene[];
  waypoints: Coordinates[];
  isGenerating: boolean;
  currentStep: 'input' | 'route' | 'generate' | 'review' | 'save';
}

interface WalkState {
  currentPalace: PalaceWithPoints | null;
  currentIndex: number;
  isPlaying: boolean;
  isRevealed: boolean;
  steps: WalkStep[];
}

interface ReviewState {
  currentPalace: PalaceWithPoints | null;
  currentIndex: number;
  isShowingScene: boolean;
  score: number;
  totalReviewed: number;
  isLoading: boolean;
}

// ── Main Store ──

interface AppStore {
  // Navigation
  currentView: AppView;
  setView: (view: AppView) => void;

  // Create Palace
  create: CreatePalaceState;
  setCreateField: <K extends keyof CreatePalaceState>(
    key: K,
    value: CreatePalaceState[K]
  ) => void;
  resetCreate: () => void;

  // Walk Palace
  walk: WalkState;
  setWalkPalace: (palace: PalaceWithPoints) => void;
  setWalkIndex: (index: number) => void;
  toggleWalkReveal: () => void;
  setWalkPlaying: (playing: boolean) => void;
  resetWalk: () => void;

  // Review
  review: ReviewState;
  setReviewPalace: (palace: PalaceWithPoints) => void;
  setReviewIndex: (index: number) => void;
  toggleReviewScene: () => void;
  setReviewScore: (score: number) => void;
  incrementReviewed: () => void;
  resetReview: () => void;

  // Data
  palaces: PalaceWithPoints[];
  setPalaces: (palaces: PalaceWithPoints[]) => void;
  isLoadingPalaces: boolean;
  setIsLoadingPalaces: (loading: boolean) => void;
}

// ── Default States ──

const defaultCreateState: CreatePalaceState = {
  title: '',
  description: '',
  topic: '',
  routeKey: '',
  facts: [''],
  generatedScenes: [],
  waypoints: [],
  isGenerating: false,
  currentStep: 'input',
};

const defaultWalkState: WalkState = {
  currentPalace: null,
  currentIndex: 0,
  isPlaying: false,
  isRevealed: false,
  steps: [],
};

const defaultReviewState: ReviewState = {
  currentPalace: null,
  currentIndex: 0,
  isShowingScene: false,
  score: 0,
  totalReviewed: 0,
  isLoading: false,
};

// ── Store Implementation ──

export const useAppStore = create<AppStore>((set, get) => ({
  // Navigation
  currentView: 'landing' as AppView,
  setView: (view) => set({ currentView: view }),

  // Create Palace
  create: { ...defaultCreateState },
  setCreateField: (key, value) =>
    set((state) => ({
      create: { ...state.create, [key]: value },
    })),
  resetCreate: () =>
    set({
      create: { ...defaultCreateState, facts: [''] },
    }),

  // Walk Palace
  walk: { ...defaultWalkState },
  setWalkPalace: (palace) =>
    set({
      walk: {
        ...defaultWalkState,
        currentPalace: palace,
        steps: palace.memoryPoints.map((mp, i) => ({
          index: i,
          fact: mp.fact,
          scene: mp.scene,
          sceneImage: mp.sceneImage,
          coordinates: mp.waypoint,
          isRevealed: false,
        })),
      },
    }),
  setWalkIndex: (index) =>
    set((state) => ({
      walk: {
        ...state.walk,
        currentIndex: index,
        isRevealed: state.walk.steps[index]?.isRevealed ?? false,
      },
    })),
  toggleWalkReveal: () =>
    set((state) => {
      const { currentIndex, steps } = state.walk;
      const newSteps = [...steps];
      if (newSteps[currentIndex]) {
        newSteps[currentIndex] = {
          ...newSteps[currentIndex],
          isRevealed: !newSteps[currentIndex].isRevealed,
        };
      }
      return {
        walk: {
          ...state.walk,
          isRevealed: !state.walk.isRevealed,
          steps: newSteps,
        },
      };
    }),
  setWalkPlaying: (playing) =>
    set((state) => ({
      walk: { ...state.walk, isPlaying: playing },
    })),
  resetWalk: () => set({ walk: { ...defaultWalkState } }),

  // Review
  review: { ...defaultReviewState },
  setReviewPalace: (palace) =>
    set({
      review: { ...defaultReviewState, currentPalace: palace },
    }),
  setReviewIndex: (index) =>
    set((state) => ({
      review: { ...state.review, currentIndex: index, isShowingScene: false },
    })),
  toggleReviewScene: () =>
    set((state) => ({
      review: { ...state.review, isShowingScene: !state.review.isShowingScene },
    })),
  setReviewScore: (score) =>
    set((state) => ({
      review: { ...state.review, score: state.review.score + score },
    })),
  incrementReviewed: () =>
    set((state) => ({
      review: {
        ...state.review,
        totalReviewed: state.review.totalReviewed + 1,
      },
    })),
  resetReview: () => set({ review: { ...defaultReviewState } }),

  // Data
  palaces: [],
  setPalaces: (palaces) => set({ palaces }),
  isLoadingPalaces: false,
  setIsLoadingPalaces: (loading) => set({ isLoadingPalaces: loading }),
}));
