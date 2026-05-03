'use client';

import { useState, useEffect, useCallback } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { formatDistanceToNow } from 'date-fns';
import { toast } from 'sonner';
import {
  Brain,
  MapPin,
  Footprints,
  RefreshCw,
  Trash2,
  Plus,
  Castle,
  Sparkles,
  Loader2,
  AlertCircle,
  ChevronRight,
  Home,
  GraduationCap,
} from 'lucide-react';

import { useAppStore } from '@/store/use-app-store';
import type { PalaceWithPoints } from '@/types';
import {
  calculateMemoryStrength,
  getStrengthLabel,
  getStrengthColor,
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
import { Skeleton } from '@/components/ui/skeleton';
import {
  AlertDialog,
  AlertDialogTrigger,
  AlertDialogContent,
  AlertDialogHeader,
  AlertDialogFooter,
  AlertDialogTitle,
  AlertDialogDescription,
  AlertDialogAction,
  AlertDialogCancel,
} from '@/components/ui/alert-dialog';

// ── Animation Variants ──

const containerVariants = {
  hidden: { opacity: 0 },
  show: {
    opacity: 1,
    transition: {
      staggerChildren: 0.08,
      delayChildren: 0.1,
    },
  },
};

const cardVariants = {
  hidden: { opacity: 0, y: 24, scale: 0.97 },
  show: {
    opacity: 1,
    y: 0,
    scale: 1,
    transition: {
      type: 'spring',
      stiffness: 260,
      damping: 24,
    },
  },
};

const fadeInUp = {
  initial: { opacity: 0, y: 16 },
  animate: { opacity: 1, y: 0 },
  exit: { opacity: 0, y: -8 },
};

// ── Stat Card ──

function StatCard({
  icon,
  label,
  value,
  colorClass,
  delay = 0,
}: {
  icon: React.ReactNode;
  label: string;
  value: number | string;
  colorClass: string;
  delay?: number;
}) {
  return (
    <motion.div
      variants={fadeInUp}
      initial="initial"
      animate="animate"
      transition={{ delay, duration: 0.4 }}
    >
      <Card className="border-border/50 bg-gradient-to-br from-background to-muted/30">
        <CardContent className="flex items-center gap-3 p-4">
          <div
            className={`flex size-10 shrink-0 items-center justify-center rounded-xl ${colorClass}`}
          >
            {icon}
          </div>
          <div className="min-w-0">
            <p className="text-2xl font-bold tabular-nums">{value}</p>
            <p className="truncate text-xs text-muted-foreground">{label}</p>
          </div>
        </CardContent>
      </Card>
    </motion.div>
  );
}

// ── Skeleton Loading ──

function PalacesSkeleton() {
  return (
    <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
      {Array.from({ length: 4 }).map((_, i) => (
        <Card key={i} className="overflow-hidden">
          <CardHeader className="pb-3">
            <div className="flex items-start justify-between gap-2">
              <div className="space-y-2 flex-1">
                <Skeleton className="h-5 w-3/4" />
                <Skeleton className="h-4 w-20" />
              </div>
              <Skeleton className="h-5 w-16 rounded-full" />
            </div>
            <Skeleton className="mt-1 h-4 w-full" />
            <Skeleton className="h-4 w-2/3" />
          </CardHeader>
          <CardContent className="space-y-3">
            <div className="flex items-center gap-4">
              <Skeleton className="h-4 w-28" />
              <Skeleton className="h-4 w-28" />
            </div>
            <Skeleton className="h-4 w-32" />
            <Skeleton className="h-2 w-full rounded-full" />
          </CardContent>
          <CardFooter className="gap-2 border-t pt-3">
            <Skeleton className="h-9 flex-1" />
            <Skeleton className="h-9 flex-1" />
            <Skeleton className="h-9 w-9" />
          </CardFooter>
        </Card>
      ))}
    </div>
  );
}

// ── Palace Card ──

function PalaceCard({
  palace,
  index,
}: {
  palace: PalaceWithPoints;
  index: number;
}) {
  const { setWalkPalace, setReviewPalace, setView, palaces, setPalaces } =
    useAppStore();
  const [isDeleting, setIsDeleting] = useState(false);

  const totalPoints = palace.memoryPoints.length;
  const masteredCount = palace.memoryPoints.filter(
    (mp) => calculateMemoryStrength(mp) >= 90
  ).length;
  const masteredPct =
    totalPoints > 0 ? Math.round((masteredCount / totalPoints) * 100) : 0;
  const routeLabel = palace.startLocation || 'Unknown Route';

  const handleDelete = useCallback(async () => {
    setIsDeleting(true);
    try {
      const response = await fetch(`/api/palaces/${palace.id}`, {
        method: 'DELETE',
      });
      if (!response.ok) {
        const body = await response.json().catch(() => ({}));
        throw new Error(body.error || `Failed to delete (status ${response.status})`);
      }
      setPalaces(palaces.filter((p) => p.id !== palace.id));
      toast.success('Palace deleted', {
        description: `"${palace.title}" has been removed.`,
      });
    } catch (err) {
      const message =
        err instanceof Error ? err.message : 'Failed to delete palace.';
      toast.error('Delete failed', { description: message });
    } finally {
      setIsDeleting(false);
    }
  }, [palace.id, palace.title, palaces, setPalaces]);

  const avgStrength =
    totalPoints > 0
      ? Math.round(
          palace.memoryPoints.reduce(
            (sum, mp) => sum + calculateMemoryStrength(mp),
            0
          ) / totalPoints
        )
      : 0;

  const progressColor =
    masteredPct >= 80
      ? '[&>div]:bg-emerald-500'
      : masteredPct >= 50
        ? '[&>div]:bg-amber-500'
        : masteredPct >= 25
          ? '[&>div]:bg-yellow-500'
          : '[&>div]:bg-rose-400';

  return (
    <motion.div variants={cardVariants} layout className="group">
      <Card className="flex h-full flex-col overflow-hidden border-border/60 transition-shadow duration-200 hover:shadow-lg hover:shadow-amber-500/5">
        <CardHeader className="pb-3">
          <div className="flex items-start justify-between gap-2">
            <div className="min-w-0 flex-1">
              <CardTitle className="text-lg leading-tight">
                {palace.title}
              </CardTitle>
              {palace.topic && (
                <Badge
                  variant="secondary"
                  className="mt-1.5 border-violet-200 bg-violet-50 text-violet-700 dark:border-violet-800 dark:bg-violet-950 dark:text-violet-300"
                >
                  <Sparkles className="mr-1 size-3" />
                  {palace.topic}
                </Badge>
              )}
            </div>
            <Badge
              variant="outline"
              className={`shrink-0 border-border/80 ${getStrengthColor(avgStrength)} text-xs font-semibold`}
            >
              {getStrengthLabel(avgStrength)}
            </Badge>
          </div>
          {palace.description && (
            <CardDescription className="mt-2 line-clamp-2 text-sm">
              {palace.description}
            </CardDescription>
          )}
        </CardHeader>

        <CardContent className="flex-1 space-y-3">
          {/* Meta info */}
          <div className="flex flex-wrap items-center gap-x-4 gap-y-1.5 text-xs text-muted-foreground">
            <span className="flex items-center gap-1.5">
              <MapPin className="size-3.5 text-amber-500" />
              {routeLabel}
            </span>
            <span className="flex items-center gap-1.5">
              <Brain className="size-3.5 text-emerald-500" />
              {totalPoints} memor{totalPoints === 1 ? 'y' : 'ies'}
            </span>
          </div>

          {/* Created date */}
          <p className="text-xs text-muted-foreground/70">
            Created{' '}
            {formatDistanceToNow(new Date(palace.createdAt), {
              addSuffix: true,
            })}
          </p>

          {/* Progress */}
          <div className="space-y-1.5">
            <div className="flex items-center justify-between text-xs">
              <span className="text-muted-foreground">Mastered</span>
              <span className="font-medium tabular-nums">
                {masteredCount}/{totalPoints} ({masteredPct}%)
              </span>
            </div>
            <Progress
              value={masteredPct}
              className={`h-2 ${progressColor}`}
            />
          </div>
        </CardContent>

        <CardFooter className="flex gap-2 border-t border-border/50 bg-muted/20 pt-3">
          <Button
            size="sm"
            onClick={() => {
              setWalkPalace(palace);
              setView('walk');
            }}
            className="flex-1 border-amber-200 bg-amber-50 text-amber-700 hover:bg-amber-100 hover:text-amber-800 dark:border-amber-800 dark:bg-amber-950/40 dark:text-amber-300 dark:hover:bg-amber-950/70"
          >
            <Footprints className="size-3.5" />
            Walk
          </Button>
          <Button
            size="sm"
            variant="outline"
            onClick={() => {
              setReviewPalace(palace);
              setView('review-session');
            }}
            className="flex-1 border-emerald-200 text-emerald-700 hover:bg-emerald-50 hover:text-emerald-800 dark:border-emerald-800 dark:text-emerald-300 dark:hover:bg-emerald-950/40"
          >
            <RefreshCw className="size-3.5" />
            Review
          </Button>
          <AlertDialog>
            <AlertDialogTrigger asChild>
              <Button
                size="sm"
                variant="ghost"
                className="shrink-0 text-muted-foreground hover:bg-rose-50 hover:text-rose-600 dark:hover:bg-rose-950 dark:hover:text-rose-400"
                disabled={isDeleting}
                aria-label={`Delete ${palace.title}`}
              >
                {isDeleting ? (
                  <Loader2 className="size-3.5 animate-spin" />
                ) : (
                  <Trash2 className="size-3.5" />
                )}
              </Button>
            </AlertDialogTrigger>
            <AlertDialogContent>
              <AlertDialogHeader>
                <AlertDialogTitle>Delete &quot;{palace.title}&quot;?</AlertDialogTitle>
                <AlertDialogDescription>
                  This will permanently delete this memory palace and all its{' '}
                  {totalPoints} memor{totalPoints === 1 ? 'y' : 'ies'}. This
                  action cannot be undone.
                </AlertDialogDescription>
              </AlertDialogHeader>
              <AlertDialogFooter>
                <AlertDialogCancel>Cancel</AlertDialogCancel>
                <AlertDialogAction
                  onClick={handleDelete}
                  className="bg-rose-600 text-white hover:bg-rose-700"
                >
                  Delete
                </AlertDialogAction>
              </AlertDialogFooter>
            </AlertDialogContent>
          </AlertDialog>
        </CardFooter>
      </Card>
    </motion.div>
  );
}

// ── Empty State ──

function EmptyState() {
  const { setView } = useAppStore();

  return (
    <motion.div
      initial={{ opacity: 0, scale: 0.95 }}
      animate={{ opacity: 1, scale: 1 }}
      transition={{ duration: 0.5, ease: 'easeOut' }}
      className="flex flex-col items-center justify-center px-4 py-20 text-center"
    >
      <motion.div
        animate={{
          y: [0, -8, 0],
        }}
        transition={{ repeat: Infinity, duration: 3, ease: 'easeInOut' }}
        className="mb-6 flex size-20 items-center justify-center rounded-full bg-gradient-to-br from-amber-100 to-amber-200 dark:from-amber-900 dark:to-amber-950"
      >
        <Brain className="size-10 text-amber-600 dark:text-amber-400" />
      </motion.div>
      <h2 className="mb-2 text-xl font-bold text-foreground">
        No palaces yet
      </h2>
      <p className="mb-6 max-w-md text-sm text-muted-foreground">
        Your memory palace collection is empty. Start by creating your first
        palace and transform the way you memorize.
      </p>
      <Button
        onClick={() => setView('create')}
        className="bg-amber-500 text-white shadow-lg shadow-amber-500/25 hover:bg-amber-600"
        size="lg"
      >
        <Plus className="size-4" />
        Create Your First Palace
      </Button>
    </motion.div>
  );
}

// ── Main Component ──

export default function MyPalaces() {
  const {
    palaces,
    setPalaces,
    isLoadingPalaces,
    setIsLoadingPalaces,
    setView,
  } = useAppStore();
  const [fetchError, setFetchError] = useState<string | null>(null);

  // ── Fetch palaces on mount ──
  useEffect(() => {
    let cancelled = false;

    async function fetchPalaces() {
      setIsLoadingPalaces(true);
      setFetchError(null);
      try {
        const response = await fetch('/api/palaces');
        if (!response.ok) {
          throw new Error(`Server responded with ${response.status}`);
        }
        const data = await response.json();
        if (!cancelled && data.palaces) {
          setPalaces(data.palaces);
        }
      } catch (err) {
        if (!cancelled) {
          const message =
            err instanceof Error ? err.message : 'Failed to load palaces.';
          setFetchError(message);
          toast.error('Could not load palaces', { description: message });
        }
      } finally {
        if (!cancelled) {
          setIsLoadingPalaces(false);
        }
      }
    }

    fetchPalaces();
    return () => {
      cancelled = true;
    };
  }, [setPalaces, setIsLoadingPalaces]);

  // ── Compute stats ──
  const totalPalaces = palaces.length;
  const totalMemories = palaces.reduce(
    (sum, p) => sum + p.memoryPoints.length,
    0
  );
  const masteredCount = palaces.reduce(
    (sum, p) =>
      sum +
      p.memoryPoints.filter(
        (mp) => calculateMemoryStrength(mp) >= 90
      ).length,
    0
  );

  return (
    <div className="mx-auto w-full max-w-5xl px-4 py-6 sm:px-6 lg:px-8">
      {/* ── Header ── */}
      <motion.div
        initial={{ opacity: 0, y: -12 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.4 }}
        className="mb-6 flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between"
      >
        <div className="flex items-center gap-3">
          <div className="flex size-10 items-center justify-center rounded-xl bg-gradient-to-br from-amber-400 to-amber-600 shadow-lg shadow-amber-500/25">
            <Castle className="size-5 text-white" />
          </div>
          <div>
            <h1 className="text-2xl font-bold tracking-tight">
              My Memory Palaces
            </h1>
            <p className="text-sm text-muted-foreground">
              {totalPalaces} palace{totalPalaces !== 1 ? 's' : ''} in your
              collection
            </p>
          </div>
        </div>
        <Button
          onClick={() => setView('create')}
          className="bg-amber-500 text-white shadow-lg shadow-amber-500/25 hover:bg-amber-600"
        >
          <Plus className="size-4" />
          Create New
        </Button>
      </motion.div>

      {/* ── Stats Summary ── */}
      {!isLoadingPalaces && palaces.length > 0 && (
        <div className="mb-6 grid grid-cols-1 gap-3 sm:grid-cols-3">
          <StatCard
            icon={<Castle className="size-5 text-amber-600" />}
            label="Total Palaces"
            value={totalPalaces}
            colorClass="bg-amber-100 dark:bg-amber-950"
            delay={0}
          />
          <StatCard
            icon={<Brain className="size-5 text-violet-600" />}
            label="Total Memories"
            value={totalMemories}
            colorClass="bg-violet-100 dark:bg-violet-950"
            delay={0.08}
          />
          <StatCard
            icon={<GraduationCap className="size-5 text-emerald-600" />}
            label="Mastered"
            value={masteredCount}
            colorClass="bg-emerald-100 dark:bg-emerald-950"
            delay={0.16}
          />
        </div>
      )}

      {/* ── Error State ── */}
      <AnimatePresence>
        {fetchError && !isLoadingPalaces && (
          <motion.div
            initial={{ opacity: 0, y: 8 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0 }}
            className="mb-6 flex flex-col items-center gap-3 rounded-xl border border-rose-200 bg-rose-50 p-6 text-center dark:border-rose-800 dark:bg-rose-950/50"
          >
            <AlertCircle className="size-8 text-rose-500" />
            <p className="text-sm text-rose-700 dark:text-rose-300">
              {fetchError}
            </p>
            <Button
              variant="outline"
              size="sm"
              onClick={() => window.location.reload()}
              className="border-rose-200 text-rose-600 hover:bg-rose-100 dark:border-rose-700 dark:text-rose-400"
            >
              Try Again
            </Button>
          </motion.div>
        )}
      </AnimatePresence>

      {/* ── Loading State ── */}
      {isLoadingPalaces && <PalacesSkeleton />}

      {/* ── Empty State ── */}
      {!isLoadingPalaces && !fetchError && palaces.length === 0 && (
        <EmptyState />
      )}

      {/* ── Palace Grid ── */}
      {!isLoadingPalaces && palaces.length > 0 && (
        <motion.div
          variants={containerVariants}
          initial="hidden"
          animate="show"
          className="grid grid-cols-1 gap-4 md:grid-cols-2"
        >
          <AnimatePresence mode="popLayout">
            {palaces.map((palace, index) => (
              <PalaceCard
                key={palace.id}
                palace={palace}
                index={index}
              />
            ))}
          </AnimatePresence>
        </motion.div>
      )}
    </div>
  );
}
