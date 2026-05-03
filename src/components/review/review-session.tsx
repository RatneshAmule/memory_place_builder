'use client';

import { useState, useEffect, useCallback, useMemo } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { formatDistanceToNow } from 'date-fns';
import { toast } from 'sonner';
import {
  Brain,
  ChevronLeft,
  ChevronRight,
  RotateCcw,
  Home,
  Sparkles,
  MapPin,
  Star,
  Trophy,
  CheckCircle2,
  XCircle,
  Loader2,
  PartyPopper,
  Zap,
  Eye,
} from 'lucide-react';

import { useAppStore } from '@/store/use-app-store';
import type { PalaceWithPoints, MemoryPointWithReview } from '@/types';
import {
  calculateMemoryStrength,
  getStrengthLabel,
} from '@/lib/spaced-repetition';

import { Button } from '@/components/ui/button';
import {
  Card,
  CardHeader,
  CardTitle,
  CardDescription,
  CardContent,
  CardFooter,
} from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { Progress } from '@/components/ui/progress';
import { ScrollArea } from '@/components/ui/scroll-area';

// ── Quality Ratings ──

interface QualityOption {
  value: number;
  label: string;
  description: string;
  color: string;
  bgColor: string;
  hoverBg: string;
  darkBg: string;
  darkHover: string;
}

const QUALITY_OPTIONS: QualityOption[] = [
  {
    value: 0,
    label: 'Blackout',
    description: 'Complete blackout',
    color: 'text-red-600',
    bgColor: 'bg-red-50 border-red-200',
    hoverBg: 'hover:bg-red-100',
    darkBg: 'dark:bg-red-950 dark:border-red-800',
    darkHover: 'dark:hover:bg-red-900',
  },
  {
    value: 1,
    label: 'Incorrect',
    description: 'Remembered after seeing answer',
    color: 'text-orange-600',
    bgColor: 'bg-orange-50 border-orange-200',
    hoverBg: 'hover:bg-orange-100',
    darkBg: 'dark:bg-orange-950 dark:border-orange-800',
    darkHover: 'dark:hover:bg-orange-900',
  },
  {
    value: 2,
    label: 'Hard',
    description: 'Correct seemed easy to recall',
    color: 'text-yellow-600',
    bgColor: 'bg-yellow-50 border-yellow-200',
    hoverBg: 'hover:bg-yellow-100',
    darkBg: 'dark:bg-yellow-950 dark:border-yellow-800',
    darkHover: 'dark:hover:bg-yellow-900',
  },
  {
    value: 3,
    label: 'Difficult',
    description: 'Correct with serious difficulty',
    color: 'text-lime-600',
    bgColor: 'bg-lime-50 border-lime-200',
    hoverBg: 'hover:bg-lime-100',
    darkBg: 'dark:bg-lime-950 dark:border-lime-800',
    darkHover: 'dark:hover:bg-lime-900',
  },
  {
    value: 4,
    label: 'Hesitant',
    description: 'Correct after hesitation',
    color: 'text-emerald-600',
    bgColor: 'bg-emerald-50 border-emerald-200',
    hoverBg: 'hover:bg-emerald-100',
    darkBg: 'dark:bg-emerald-950 dark:border-emerald-800',
    darkHover: 'dark:hover:bg-emerald-900',
  },
  {
    value: 5,
    label: 'Perfect',
    description: 'Perfect recall',
    color: 'text-green-600',
    bgColor: 'bg-green-50 border-green-200',
    hoverBg: 'hover:bg-green-100',
    darkBg: 'dark:bg-green-950 dark:border-green-800',
    darkHover: 'dark:hover:bg-green-900',
  },
];

// ── Confetti Particle ──

function ConfettiParticle({
  color,
  delay,
  x,
  size,
}: {
  color: string;
  delay: number;
  x: number;
  size: number;
}) {
  return (
    <motion.div
      className="pointer-events-none absolute"
      style={{ left: `${x}%`, top: '40%' }}
      initial={{ y: 0, x: 0, opacity: 1, rotate: 0 }}
      animate={{
        y: [0, -120, -200, 300],
        x: [0, x * 0.8, -x * 0.5, x * 1.2],
        opacity: [1, 1, 0.8, 0],
        rotate: [0, 180, 360, 540],
      }}
      transition={{
        duration: 2.5,
        delay,
        ease: 'easeOut',
      }}
    >
      <div
        className="rounded-sm"
        style={{
          width: size,
          height: size * 1.6,
          backgroundColor: color,
        }}
      />
    </motion.div>
  );
}

// ── Session Summary ──

function SessionSummary({
  reviewResults,
  onRestart,
  onBack,
}: {
  reviewResults: {
    memoryPointId: string;
    quality: number;
    fact: string;
    newStrength: number;
    nextReview: string;
  }[];
  onRestart: () => void;
  onBack: () => void;
}) {
  const totalReviewed = reviewResults.length;
  const avgQuality =
    totalReviewed > 0
      ? (reviewResults.reduce((sum, r) => sum + r.quality, 0) / totalReviewed)
      : 0;
  const needsReview = reviewResults.filter((r) => r.quality < 3);
  const mastered = reviewResults.filter((r) => r.newStrength >= 90);

  // Star rating based on average quality
  const starCount =
    avgQuality >= 4.5
      ? 5
      : avgQuality >= 3.5
        ? 4
        : avgQuality >= 2.5
          ? 3
          : avgQuality >= 1.5
            ? 2
            : 1;

  const confettiColors = ['#f59e0b', '#10b981', '#8b5cf6', '#f43f5e', '#22c55e', '#eab308'];

  return (
    <motion.div
      initial={{ opacity: 0, scale: 0.95 }}
      animate={{ opacity: 1, scale: 1 }}
      transition={{ duration: 0.5 }}
      className="relative mx-auto w-full max-w-lg px-4 py-8"
    >
      {/* Confetti */}
      <div className="pointer-events-none fixed inset-0 z-50 overflow-hidden">
        {Array.from({ length: 30 }).map((_, i) => (
          <ConfettiParticle
            key={i}
            color={confettiColors[i % confettiColors.length]}
            delay={Math.random() * 0.8}
            x={Math.random() * 100}
            size={6 + Math.random() * 6}
          />
        ))}
      </div>

      <Card className="overflow-hidden border-border/60">
        {/* Trophy header */}
        <div className="bg-gradient-to-br from-amber-50 to-emerald-50 px-6 py-8 text-center dark:from-amber-950/40 dark:to-emerald-950/40">
          <motion.div
            initial={{ scale: 0, rotate: -30 }}
            animate={{ scale: 1, rotate: 0 }}
            transition={{ type: 'spring', stiffness: 200, damping: 12, delay: 0.2 }}
            className="mx-auto mb-4 flex size-20 items-center justify-center rounded-full bg-gradient-to-br from-amber-400 to-amber-600 shadow-xl shadow-amber-500/30"
          >
            <Trophy className="size-10 text-white" />
          </motion.div>
          <h2 className="text-2xl font-bold">Session Complete!</h2>
          <p className="mt-1 text-sm text-muted-foreground">
            Great job finishing your review session.
          </p>
        </div>

        <CardContent className="space-y-6 p-6">
          {/* Stars */}
          <div className="flex items-center justify-center gap-1">
            {Array.from({ length: 5 }).map((_, i) => (
              <motion.div
                key={i}
                initial={{ scale: 0, opacity: 0 }}
                animate={{ scale: 1, opacity: 1 }}
                transition={{ delay: 0.5 + i * 0.12, type: 'spring' }}
              >
                <Star
                  className={`size-8 ${
                    i < starCount
                      ? 'fill-amber-400 text-amber-400'
                      : 'fill-muted text-muted'
                  }`}
                />
              </motion.div>
            ))}
          </div>

          {/* Stats grid */}
          <div className="grid grid-cols-2 gap-3">
            <div className="rounded-xl bg-muted/50 p-3 text-center">
              <p className="text-2xl font-bold tabular-nums">{totalReviewed}</p>
              <p className="text-xs text-muted-foreground">Reviewed</p>
            </div>
            <div className="rounded-xl bg-muted/50 p-3 text-center">
              <p className="text-2xl font-bold tabular-nums">
                {avgQuality.toFixed(1)}
              </p>
              <p className="text-xs text-muted-foreground">Avg Quality</p>
            </div>
            <div className="rounded-xl bg-emerald-50 p-3 text-center dark:bg-emerald-950/50">
              <p className="text-2xl font-bold tabular-nums text-emerald-600">
                {mastered.length}
              </p>
              <p className="text-xs text-muted-foreground">Mastered</p>
            </div>
            <div className="rounded-xl bg-rose-50 p-3 text-center dark:bg-rose-950/50">
              <p className="text-2xl font-bold tabular-nums text-rose-600">
                {needsReview.length}
              </p>
              <p className="text-xs text-muted-foreground">Need Practice</p>
            </div>
          </div>

          {/* Points needing more review */}
          {needsReview.length > 0 && (
            <div className="space-y-2">
              <h3 className="text-sm font-semibold text-rose-600 dark:text-rose-400">
                Needs more practice:
              </h3>
              <ScrollArea className="max-h-36">
                <ul className="space-y-1.5">
                  {needsReview.map((r) => (
                    <li
                      key={r.memoryPointId}
                      className="flex items-start gap-2 rounded-lg bg-rose-50 p-2 text-xs dark:bg-rose-950/40"
                    >
                      <XCircle className="mt-0.5 size-3 shrink-0 text-rose-400" />
                      <span className="text-rose-700 dark:text-rose-300">
                        {r.fact.length > 80 ? `${r.fact.slice(0, 80)}...` : r.fact}
                      </span>
                    </li>
                  ))}
                </ul>
              </ScrollArea>
            </div>
          )}
        </CardContent>

        <CardFooter className="flex gap-3 border-t p-4">
          <Button
            variant="outline"
            onClick={onBack}
            className="flex-1"
          >
            <Home className="size-4" />
            Back to Palaces
          </Button>
          <Button
            onClick={onRestart}
            className="flex-1 bg-amber-500 text-white hover:bg-amber-600"
          >
            <RotateCcw className="size-4" />
            Review Again
          </Button>
        </CardFooter>
      </Card>
    </motion.div>
  );
}

// ── Flashcard Component ──

function Flashcard({
  fact,
  scene,
  isFlipped,
  onFlip,
}: {
  fact: string;
  scene: string;
  isFlipped: boolean;
  onFlip: () => void;
}) {
  return (
    <div
      className="perspective-1000 mx-auto w-full cursor-pointer"
      style={{ perspective: '1000px' }}
      onClick={onFlip}
    >
      <motion.div
        className="relative w-full"
        style={{ transformStyle: 'preserve-3d' }}
        animate={{ rotateY: isFlipped ? 180 : 0 }}
        transition={{ duration: 0.6, type: 'spring', stiffness: 100, damping: 20 }}
      >
        {/* Front of card */}
        <div
          className="relative w-full overflow-hidden rounded-2xl border border-border/60 bg-gradient-to-br from-white to-amber-50/50 p-6 shadow-lg dark:from-neutral-900 dark:to-amber-950/20 sm:p-8"
          style={{ backfaceVisibility: 'hidden' }}
        >
          <div className="mb-4 flex items-center gap-2 text-xs font-medium uppercase tracking-wider text-violet-500 dark:text-violet-400">
            <Brain className="size-3.5" />
            Fact — Tap to flip
          </div>
          <p className="min-h-[4rem] text-center text-lg font-semibold leading-relaxed text-foreground sm:text-xl">
            {fact}
          </p>
          <div className="mt-6 flex justify-center">
            <motion.div
              animate={{ opacity: [0.4, 0.8, 0.4] }}
              transition={{ repeat: Infinity, duration: 2 }}
              className="text-xs text-muted-foreground"
            >
              Tap card to reveal the scene
            </motion.div>
          </div>
        </div>

        {/* Back of card */}
        <div
          className="absolute inset-0 overflow-hidden rounded-2xl border border-emerald-200 bg-gradient-to-br from-emerald-50 to-white p-6 shadow-lg dark:border-emerald-800 dark:from-emerald-950/30 dark:to-neutral-900 sm:p-8"
          style={{
            backfaceVisibility: 'hidden',
            transform: 'rotateY(180deg)',
          }}
        >
          <div className="mb-4 flex items-center gap-2 text-xs font-medium uppercase tracking-wider text-emerald-600 dark:text-emerald-400">
            <Eye className="size-3.5" />
            Memory Scene
          </div>
          <ScrollArea className="max-h-48">
            <p className="text-center text-base leading-relaxed text-foreground sm:text-lg">
              {scene}
            </p>
          </ScrollArea>
        </div>
      </motion.div>
    </div>
  );
}

// ── Palace Selection View ──

function PalaceSelection({
  palaces,
  onSelect,
  isLoading,
}: {
  palaces: PalaceWithPoints[];
  onSelect: (palace: PalaceWithPoints) => void;
  isLoading: boolean;
}) {
  const { setView } = useAppStore();

  if (isLoading) {
    return (
      <div className="mx-auto w-full max-w-2xl px-4 py-8">
        <div className="mb-6 space-y-2">
          <div className="h-6 w-48 animate-pulse rounded bg-muted" />
          <div className="h-4 w-72 animate-pulse rounded bg-muted" />
        </div>
        <div className="space-y-3">
          {Array.from({ length: 3 }).map((_, i) => (
            <Card key={i}>
              <CardContent className="p-4">
                <div className="flex items-center justify-between gap-3">
                  <div className="space-y-2 flex-1">
                    <div className="h-5 w-2/3 animate-pulse rounded bg-muted" />
                    <div className="h-3 w-40 animate-pulse rounded bg-muted" />
                  </div>
                  <div className="h-9 w-28 animate-pulse rounded bg-muted" />
                </div>
              </CardContent>
            </Card>
          ))}
        </div>
      </div>
    );
  }

  return (
    <div className="mx-auto w-full max-w-2xl px-4 py-8">
      <div className="mb-6">
        <h2 className="flex items-center gap-2 text-xl font-bold">
          <RotateCcw className="size-5 text-emerald-500" />
          Choose a Palace to Review
        </h2>
        <p className="mt-1 text-sm text-muted-foreground">
          Select a memory palace to start a spaced repetition review session.
        </p>
      </div>

      {palaces.length === 0 ? (
        <Card className="border-dashed">
          <CardContent className="flex flex-col items-center py-12 text-center">
            <Brain className="mb-3 size-10 text-muted-foreground" />
            <p className="text-sm text-muted-foreground">
              No palaces available. Create one first!
            </p>
            <Button
              onClick={() => setView('create')}
              className="mt-4 bg-amber-500 text-white hover:bg-amber-600"
            >
              Create Palace
            </Button>
          </CardContent>
        </Card>
      ) : (
        <div className="space-y-3">
          <AnimatePresence>
            {palaces.map((palace, index) => {
              const mpCount = palace.memoryPoints.length;
              const avgStrength =
                mpCount > 0
                  ? Math.round(
                      palace.memoryPoints.reduce(
                        (s, mp) => s + calculateMemoryStrength(mp),
                        0
                      ) / mpCount
                    )
                  : 0;

              return (
                <motion.div
                  key={palace.id}
                  initial={{ opacity: 0, y: 12 }}
                  animate={{ opacity: 1, y: 0 }}
                  transition={{ delay: index * 0.05 }}
                >
                  <Card className="transition-shadow hover:shadow-md">
                    <CardContent className="flex items-center justify-between gap-4 p-4">
                      <div className="min-w-0 flex-1">
                        <h3 className="truncate font-semibold">{palace.title}</h3>
                        <div className="mt-1 flex flex-wrap items-center gap-2 text-xs text-muted-foreground">
                          <Badge variant="secondary" className="border-violet-200 bg-violet-50 text-violet-700 dark:border-violet-800 dark:bg-violet-950 dark:text-violet-300">
                            <Sparkles className="mr-1 size-3" />
                            {palace.topic}
                          </Badge>
                          <span className="flex items-center gap-1">
                            <Brain className="size-3" />
                            {mpCount} memories
                          </span>
                          <span>{getStrengthLabel(avgStrength)}</span>
                        </div>
                      </div>
                      <Button
                        onClick={() => onSelect(palace)}
                        className="shrink-0 bg-emerald-500 text-white hover:bg-emerald-600"
                      >
                        Start Review
                        <ChevronRight className="size-4" />
                      </Button>
                    </CardContent>
                  </Card>
                </motion.div>
              );
            })}
          </AnimatePresence>
        </div>
      )}

      <div className="mt-6">
        <Button variant="ghost" onClick={() => setView('palaces')}>
          <Home className="size-4" />
          Back to Palaces
        </Button>
      </div>
    </div>
  );
}

// ── Main Component ──

export default function ReviewSession() {
  const {
    palaces,
    review,
    setReviewPalace,
    setReviewIndex,
    toggleReviewScene,
    setReviewScore,
    incrementReviewed,
    resetReview,
    setView,
  } = useAppStore();

  const palace = review.currentPalace;
  const currentIndex = review.currentIndex;
  const isShowingScene = review.isShowingScene;
  const totalReviewed = review.totalReviewed;

  // ── Local state ──

  const [isLoadingPalaces, setIsLoadingPalaces] = useState(false);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [selectedQuality, setSelectedQuality] = useState<number | null>(null);
  const [feedback, setFeedback] = useState<{
    strength: number;
    nextReview: string;
  } | null>(null);
  const [reviewResults, setReviewResults] = useState<
    {
      memoryPointId: string;
      quality: number;
      fact: string;
      newStrength: number;
      nextReview: string;
    }[]
  >([]);

  // ── Fetch palaces on mount if no palace selected ──

  useEffect(() => {
    if (palace) return;

    let cancelled = false;
    async function fetchPalaces() {
      setIsLoadingPalaces(true);
      try {
        const response = await fetch('/api/palaces');
        if (!response.ok) throw new Error('Failed to fetch');
        const data = await response.json();
        if (!cancelled && data.palaces) {
          useAppStore.getState().setPalaces(data.palaces);
        }
      } catch {
        // Silently fail — will show empty state
      } finally {
        if (!cancelled) setIsLoadingPalaces(false);
      }
    }
    fetchPalaces();
    return () => {
      cancelled = true;
    };
  }, [palace]);

  // ── Current memory point ──

  const currentPoint: MemoryPointWithReview | undefined = palace?.memoryPoints[currentIndex];
  const totalPoints = palace?.memoryPoints.length ?? 0;
  const progressPct =
    totalPoints > 0 ? ((currentIndex) / totalPoints) * 100 : 0;
  const isComplete = currentIndex >= totalPoints;

  // ── Handle quality selection ──

  const handleQualitySelect = useCallback(
    async (quality: number) => {
      if (!currentPoint || isSubmitting) return;

      setSelectedQuality(quality);
      setIsSubmitting(true);
      setFeedback(null);

      try {
        const response = await fetch('/api/review', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            memoryPointId: currentPoint.id,
            quality,
          }),
        });

        if (!response.ok) {
          const body = await response.json().catch(() => ({}));
          throw new Error(body.error || `Review failed (${response.status})`);
        }

        const data = await response.json();

        setFeedback({
          strength: data.reviewLog.strength,
          nextReview: data.reviewLog.nextReview,
        });

        setReviewScore(quality);
        incrementReviewed();

        setReviewResults((prev) => [
          ...prev,
          {
            memoryPointId: currentPoint.id,
            quality,
            fact: currentPoint.fact,
            newStrength: data.reviewLog.strength,
            nextReview: data.reviewLog.nextReview,
          },
        ]);

        // Auto-advance after 1.5s
        setTimeout(() => {
          setSelectedQuality(null);
          setFeedback(null);
          if (currentIndex < totalPoints - 1) {
            setReviewIndex(currentIndex + 1);
            // Reset flip state via store
            if (isShowingScene) {
              toggleReviewScene();
            }
          }
        }, 1500);
      } catch (err) {
        const message =
          err instanceof Error ? err.message : 'Failed to submit review.';
        toast.error('Review error', { description: message });
        setSelectedQuality(null);
      } finally {
        setIsSubmitting(false);
      }
    },
    [
      currentPoint,
      isSubmitting,
      setReviewScore,
      incrementReviewed,
      currentIndex,
      totalPoints,
      setReviewIndex,
      isShowingScene,
      toggleReviewScene,
    ]
  );

  // ── Start review with palace ──

  const startReview = useCallback(
    (p: PalaceWithPoints) => {
      resetReview();
      setReviewPalace(p);
    },
    [resetReview, setReviewPalace]
  );

  // ── Restart review ──

  const handleRestart = useCallback(() => {
    setReviewResults([]);
    resetReview();
    if (palace) {
      // Re-select same palace
      startReview(palace);
    }
  }, [palace, resetReview, startReview]);

  // ── Back to palaces ──

  const handleBack = useCallback(() => {
    resetReview();
    setReviewResults([]);
    setView('palaces');
  }, [resetReview, setView]);

  // ── No palace selected: show selection ──

  if (!palace) {
    return (
      <PalaceSelection
        palaces={palaces}
        onSelect={startReview}
        isLoading={isLoadingPalaces}
      />
    );
  }

  // ── Session complete ──

  if (isComplete || (totalReviewed >= totalPoints && feedback)) {
    return (
      <SessionSummary
        reviewResults={reviewResults}
        onRestart={handleRestart}
        onBack={handleBack}
      />
    );
  }

  // ── Active Review Session ──

  return (
    <div className="mx-auto w-full max-w-2xl px-4 py-6 sm:py-8">
      {/* ── Header ── */}
      <div className="mb-6 flex items-center justify-between">
        <div>
          <h1 className="flex items-center gap-2 text-xl font-bold">
            <Zap className="size-5 text-emerald-500" />
            Review: {palace.title}
          </h1>
          <p className="mt-0.5 text-sm text-muted-foreground">
            Memory {currentIndex + 1} of {totalPoints}
          </p>
        </div>
        <Button
          variant="ghost"
          size="sm"
          onClick={handleBack}
          className="text-muted-foreground"
        >
          <Home className="size-4" />
          Exit
        </Button>
      </div>

      {/* ── Progress ── */}
      <div className="mb-6">
        <Progress
          value={progressPct}
          className="h-2 [&>div]:bg-gradient-to-r [&>div]:from-emerald-400 [&>div]:to-emerald-500"
        />
        <div className="mt-1 flex justify-between text-xs text-muted-foreground">
          <span>Reviewed: {totalReviewed}</span>
          <span>Remaining: {totalPoints - currentIndex - (isShowingScene || feedback ? 0 : 0)}</span>
        </div>
      </div>

      {/* ── Flashcard ── */}
      {currentPoint && (
        <AnimatePresence mode="wait">
          <motion.div
            key={currentIndex}
            initial={{ opacity: 0, y: 16, scale: 0.97 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            exit={{ opacity: 0, y: -16, scale: 0.97 }}
            transition={{ duration: 0.3 }}
            className="space-y-6"
          >
            {/* The card */}
            <Flashcard
              fact={currentPoint.fact}
              scene={currentPoint.scene}
              isFlipped={isShowingScene}
              onFlip={toggleReviewScene}
            />

            {/* Quality rating buttons (shown after flip) */}
            <AnimatePresence>
              {isShowingScene && !feedback && (
                <motion.div
                  initial={{ opacity: 0, y: 16 }}
                  animate={{ opacity: 1, y: 0 }}
                  exit={{ opacity: 0, y: -8 }}
                  transition={{ duration: 0.3, delay: 0.2 }}
                  className="space-y-3"
                >
                  <p className="text-center text-sm font-medium text-muted-foreground">
                    How well did you remember this?
                  </p>
                  <div className="grid grid-cols-2 gap-2 sm:grid-cols-3">
                    {QUALITY_OPTIONS.map((opt) => (
                      <motion.button
                        key={opt.value}
                        whileHover={{ scale: 1.03 }}
                        whileTap={{ scale: 0.97 }}
                        onClick={() => handleQualitySelect(opt.value)}
                        disabled={isSubmitting || selectedQuality !== null}
                        className={`rounded-xl border p-3 text-left transition-all duration-150 ${opt.bgColor} ${opt.hoverBg} ${opt.darkBg} ${opt.darkHover} disabled:cursor-not-allowed disabled:opacity-50 ${
                          selectedQuality === opt.value
                            ? 'ring-2 ring-offset-2 ring-foreground'
                            : ''
                        }`}
                      >
                        <div className="flex items-center justify-between">
                          <span
                            className={`text-sm font-bold ${opt.color}`}
                          >
                            {opt.label}
                          </span>
                          <span className="text-lg font-bold tabular-nums text-muted-foreground">
                            {opt.value}
                          </span>
                        </div>
                        <p className="mt-0.5 text-[11px] leading-tight text-muted-foreground">
                          {opt.description}
                        </p>
                      </motion.button>
                    ))}
                  </div>
                </motion.div>
              )}
            </AnimatePresence>

            {/* Feedback toast (shown after submission) */}
            <AnimatePresence>
              {feedback && (
                <motion.div
                  initial={{ opacity: 0, scale: 0.95, y: 8 }}
                  animate={{ opacity: 1, scale: 1, y: 0 }}
                  exit={{ opacity: 0, scale: 0.95 }}
                  className="rounded-xl border border-emerald-200 bg-emerald-50 p-4 text-center dark:border-emerald-800 dark:bg-emerald-950/50"
                >
                  <CheckCircle2 className="mx-auto mb-2 size-5 text-emerald-500" />
                  <p className="text-sm font-medium text-emerald-700 dark:text-emerald-300">
                    Memory strength: {feedback.strength}%
                  </p>
                  <p className="mt-0.5 text-xs text-muted-foreground">
                    Next review:{' '}
                    {formatDistanceToNow(new Date(feedback.nextReview), {
                      addSuffix: true,
                    })}
                  </p>
                </motion.div>
              )}
            </AnimatePresence>
          </motion.div>
        </AnimatePresence>
      )}

      {/* Manual flip button */}
      {!isShowingScene && !feedback && currentPoint && (
        <motion.div
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          transition={{ delay: 0.4 }}
          className="mt-4 flex justify-center"
        >
          <Button
            onClick={toggleReviewScene}
            className="bg-violet-500 text-white hover:bg-violet-600 shadow-lg shadow-violet-500/20"
          >
            <Eye className="size-4" />
            Reveal Scene
          </Button>
        </motion.div>
      )}
    </div>
  );
}
