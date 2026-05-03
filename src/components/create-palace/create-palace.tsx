'use client';

import {
  useState,
  useCallback,
  useEffect,
  useRef,
  createContext,
  useContext,
} from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { toast } from 'sonner';
import {
  Brain,
  ChevronLeft,
  ChevronRight,
  MapPin,
  Plus,
  X,
  Sparkles,
  RotateCcw,
  Save,
  Lightbulb,
  Route,
  Loader2,
  ImageIcon,
  CheckCircle2,
  AlertCircle,
  Home,
  Waypoints,
} from 'lucide-react';

import { useAppStore } from '@/store/use-app-store';
import type { CreatePalaceState } from '@/store/use-app-store';
import { PREDEFINED_ROUTES, distributePointsAlongRoute } from '@/lib/map-utils';

import { Button } from '@/components/ui/button';
import {
  Card,
  CardHeader,
  CardTitle,
  CardDescription,
  CardContent,
  CardFooter,
} from '@/components/ui/card';
import { Input } from '@/components/ui/input';
import { Textarea } from '@/components/ui/textarea';
import { Label } from '@/components/ui/label';
import { Progress } from '@/components/ui/progress';
import {
  Collapsible,
  CollapsibleTrigger,
  CollapsibleContent,
} from '@/components/ui/collapsible';
import { ScrollArea } from '@/components/ui/scroll-area';

// ── Constants ──

const STEP_CONFIG = [
  { key: 'input', label: 'Enter Topic & Facts', number: 1 },
  { key: 'route', label: 'Choose Route', number: 2 },
  { key: 'generate', label: 'Generate Scenes', number: 3 },
  { key: 'review', label: 'Review & Save', number: 4 },
] as const;

const ROUTE_ICONS: Record<string, React.ReactNode> = {
  campus: <Waypoints className="size-5 text-amber-600" />,
  park: <MapPin className="size-5 text-emerald-600" />,
  market: <Route className="size-5 text-rose-600" />,
  riverside: <MapPin className="size-5 text-violet-600" />,
  heritage: <Route className="size-5 text-amber-600" />,
  techpark: <Waypoints className="size-5 text-emerald-600" />,
};

// ── Animation Variants ──

const slideVariants = {
  enter: (direction: number) => ({
    x: direction > 0 ? 80 : -80,
    opacity: 0,
  }),
  center: {
    x: 0,
    opacity: 1,
  },
  exit: (direction: number) => ({
    x: direction > 0 ? -80 : 80,
    opacity: 0,
  }),
};

const fadeInUp = {
  initial: { opacity: 0, y: 20 },
  animate: { opacity: 1, y: 0 },
  exit: { opacity: 0, y: -20 },
};

// ── Sub-components ──

function StepIndicator({
  currentStep,
}: {
  currentStep: 'input' | 'route' | 'generate' | 'review';
}) {
  const currentIndex = STEP_CONFIG.findIndex((s) => s.key === currentStep);
  const progressPercent = ((currentIndex + 1) / STEP_CONFIG.length) * 100;

  return (
    <div className="mb-8">
      <div className="mb-3 flex items-center justify-between">
        {STEP_CONFIG.map((step, idx) => {
          const isActive = idx === currentIndex;
          const isCompleted = idx < currentIndex;
          return (
            <div key={step.key} className="flex items-center gap-2">
              <motion.div
                className={`flex size-8 items-center justify-center rounded-full text-xs font-bold transition-colors ${
                  isCompleted
                    ? 'bg-emerald-500 text-white'
                    : isActive
                      ? 'bg-amber-500 text-white shadow-lg shadow-amber-500/30'
                      : 'bg-muted text-muted-foreground'
                }`}
                animate={
                  isActive
                    ? { scale: [1, 1.1, 1] }
                    : isCompleted
                      ? { scale: 1 }
                      : { scale: 1 }
                }
                transition={
                  isActive
                    ? { repeat: Infinity, duration: 2, ease: 'easeInOut' }
                    : { duration: 0.3 }
                }
              >
                {isCompleted ? (
                  <CheckCircle2 className="size-4" />
                ) : (
                  step.number
                )}
              </motion.div>
              <span
                className={`hidden text-sm font-medium sm:block ${
                  isActive
                    ? 'text-amber-600'
                    : isCompleted
                      ? 'text-emerald-600'
                      : 'text-muted-foreground'
                }`}
              >
                {step.label}
              </span>
              {idx < STEP_CONFIG.length - 1 && (
                <div
                  className={`mx-1 hidden h-0.5 w-8 sm:block ${
                    idx < currentIndex ? 'bg-emerald-400' : 'bg-muted'
                  }`}
                />
              )}
            </div>
          );
        })}
      </div>
      <motion.div
        className="h-1.5 overflow-hidden rounded-full bg-muted"
        initial={false}
      >
        <motion.div
          className="h-full rounded-full bg-gradient-to-r from-amber-400 to-amber-500"
          initial={{ width: 0 }}
          animate={{ width: `${progressPercent}%` }}
          transition={{ duration: 0.5, ease: 'easeInOut' }}
        />
      </motion.div>
    </div>
  );
}

function PulsingDots() {
  return (
    <div className="flex items-center justify-center gap-1.5">
      {[0, 1, 2].map((i) => (
        <motion.span
          key={i}
          className="inline-block size-2 rounded-full bg-amber-400"
          animate={{ scale: [1, 1.4, 1], opacity: [0.5, 1, 0.5] }}
          transition={{
            repeat: Infinity,
            duration: 1,
            delay: i * 0.2,
            ease: 'easeInOut',
          }}
        />
      ))}
    </div>
  );
}

// ── Step 1: Input ──

function StepInput() {
  const { create, setCreateField, resetCreate, setView } = useAppStore();
  const { navigateToStep } = useNavigation();

  const nonEmptyFacts = create.facts.filter((f) => f.trim()).length;
  const [validationError, setValidationError] = useState('');

  const addFact = useCallback(() => {
    setCreateField('facts', [...create.facts, '']);
  }, [create.facts, setCreateField]);

  const removeFact = useCallback(
    (index: number) => {
      if (create.facts.length <= 1) return;
      const updated = create.facts.filter((_, i) => i !== index);
      setCreateField('facts', updated);
    },
    [create.facts, setCreateField]
  );

  const updateFact = useCallback(
    (index: number, value: string) => {
      const updated = [...create.facts];
      updated[index] = value;
      setCreateField('facts', updated);
    },
    [create.facts, setCreateField]
  );

  const validateAndNext = useCallback(() => {
    setValidationError('');
    if (!create.title.trim()) {
      setValidationError('Please enter a title for your memory palace.');
      toast.error('Title is required');
      return;
    }
    if (!create.topic.trim()) {
      setValidationError('Please enter a topic.');
      toast.error('Topic is required');
      return;
    }
    if (nonEmptyFacts < 1) {
      setValidationError('Please add at least one fact.');
      toast.error('At least one fact is required');
      return;
    }
    navigateToStep('route');
  }, [create.title, create.topic, nonEmptyFacts, navigateToStep]);

  return (
    <motion.div
      variants={fadeInUp}
      initial="initial"
      animate="animate"
      exit="exit"
      transition={{ duration: 0.4 }}
    >
      <Card>
        <CardHeader>
          <CardTitle className="flex items-center gap-2 text-xl">
            <Lightbulb className="size-5 text-amber-500" />
            Enter Topic &amp; Facts
          </CardTitle>
          <CardDescription>
            What do you want to memorize? Add each fact as a separate item.
          </CardDescription>
        </CardHeader>

        <CardContent className="space-y-5">
          {/* Title */}
          <div className="space-y-2">
            <Label htmlFor="palace-title">
              Palace Title <span className="text-rose-500">*</span>
            </Label>
            <Input
              id="palace-title"
              placeholder="e.g. Biology Final Exam"
              value={create.title}
              onChange={(e) => setCreateField('title', e.target.value)}
              className="border-amber-200 focus-visible:border-amber-400 focus-visible:ring-amber-400/30"
            />
          </div>

          {/* Description */}
          <div className="space-y-2">
            <Label htmlFor="palace-description">
              Description <span className="text-muted-foreground text-xs">(optional)</span>
            </Label>
            <Textarea
              id="palace-description"
              placeholder="A brief description of this memory palace..."
              value={create.description}
              onChange={(e) => setCreateField('description', e.target.value)}
              className="min-h-16 resize-none border-amber-200 focus-visible:border-amber-400 focus-visible:ring-amber-400/30"
              rows={2}
            />
          </div>

          {/* Topic */}
          <div className="space-y-2">
            <Label htmlFor="palace-topic">
              Topic <span className="text-rose-500">*</span>
            </Label>
            <Input
              id="palace-topic"
              placeholder="e.g. Biology Exam Chapter 5"
              value={create.topic}
              onChange={(e) => setCreateField('topic', e.target.value)}
              className="border-amber-200 focus-visible:border-amber-400 focus-visible:ring-amber-400/30"
            />
          </div>

          {/* Facts */}
          <div className="space-y-3">
            <div className="flex items-center justify-between">
              <Label>Facts</Label>
              <span className="text-sm text-muted-foreground">
                {nonEmptyFacts} fact{nonEmptyFacts !== 1 ? 's' : ''} added
              </span>
            </div>

            <AnimatePresence mode="popLayout">
              {create.facts.map((fact, index) => (
                <motion.div
                  key={index}
                  layout
                  initial={{ opacity: 0, y: -10 }}
                  animate={{ opacity: 1, y: 0 }}
                  exit={{ opacity: 0, x: -20, height: 0 }}
                  transition={{ duration: 0.25 }}
                  className="flex gap-2"
                >
                  <div className="flex size-8 shrink-0 items-center justify-center rounded-full bg-violet-100 text-xs font-bold text-violet-600 dark:bg-violet-950 dark:text-violet-400">
                    {index + 1}
                  </div>
                  <Textarea
                    placeholder={`Fact ${index + 1}...`}
                    value={fact}
                    onChange={(e) => updateFact(index, e.target.value)}
                    className="flex-1 resize-none border-violet-200 focus-visible:border-violet-400 focus-visible:ring-violet-400/30"
                    rows={2}
                  />
                  <motion.div whileTap={{ scale: 0.9 }}>
                    <Button
                      variant="ghost"
                      size="icon"
                      onClick={() => removeFact(index)}
                      disabled={create.facts.length <= 1}
                      className="mt-1 shrink-0 text-muted-foreground hover:text-rose-500 hover:bg-rose-50 dark:hover:bg-rose-950"
                      aria-label={`Remove fact ${index + 1}`}
                    >
                      <X className="size-4" />
                    </Button>
                  </motion.div>
                </motion.div>
              ))}
            </AnimatePresence>

            <Button
              variant="outline"
              onClick={addFact}
              className="w-full border-dashed border-amber-300 text-amber-600 hover:bg-amber-50 hover:text-amber-700 dark:border-amber-700 dark:text-amber-400 dark:hover:bg-amber-950"
            >
              <Plus className="size-4" />
              Add Fact
            </Button>
          </div>

          {/* Validation Error */}
          <AnimatePresence>
            {validationError && (
              <motion.div
                initial={{ opacity: 0, height: 0 }}
                animate={{ opacity: 1, height: 'auto' }}
                exit={{ opacity: 0, height: 0 }}
                className="flex items-center gap-2 rounded-lg bg-rose-50 p-3 text-sm text-rose-600 dark:bg-rose-950 dark:text-rose-400"
              >
                <AlertCircle className="size-4 shrink-0" />
                {validationError}
              </motion.div>
            )}
          </AnimatePresence>
        </CardContent>

        <CardFooter className="flex flex-col gap-3 sm:flex-row sm:justify-between">
          <Button
            variant="ghost"
            onClick={() => {
              resetCreate();
              setView('landing');
            }}
            className="text-muted-foreground"
          >
            <Home className="size-4" />
            Back to Home
          </Button>
          <Button
            onClick={validateAndNext}
            className="bg-amber-500 text-white hover:bg-amber-600 shadow-lg shadow-amber-500/20"
          >
            Next: Choose Route
            <ChevronRight className="size-4" />
          </Button>
        </CardFooter>
      </Card>
    </motion.div>
  );
}

// ── Step 2: Route Selection ──

function StepRoute() {
  const { create, setCreateField } = useAppStore();
  const { navigateToStep } = useNavigation();
  const routeKeys = Object.keys(PREDEFINED_ROUTES);

  return (
    <motion.div
      variants={fadeInUp}
      initial="initial"
      animate="animate"
      exit="exit"
      transition={{ duration: 0.4 }}
    >
      <Card>
        <CardHeader>
          <CardTitle className="flex items-center gap-2 text-xl">
            <MapPin className="size-5 text-amber-500" />
            Choose Your Route
          </CardTitle>
          <CardDescription>
            Select a memorable walking route. Each waypoint will anchor one of your
            facts.
          </CardDescription>
        </CardHeader>

        <CardContent className="space-y-5">
          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3">
            <AnimatePresence mode="popLayout">
              {routeKeys.map((key, idx) => {
                const route = PREDEFINED_ROUTES[key];
                const isSelected = create.routeKey === key;
                return (
                  <motion.button
                    key={key}
                    type="button"
                    initial={{ opacity: 0, y: 20 }}
                    animate={{ opacity: 1, y: 0 }}
                    transition={{ delay: idx * 0.05, duration: 0.3 }}
                    onClick={() => setCreateField('routeKey', key)}
                    className={`group relative rounded-xl border-2 p-4 text-left transition-all duration-200 ${
                      isSelected
                        ? 'border-amber-400 bg-amber-50 shadow-lg shadow-amber-500/15 dark:border-amber-600 dark:bg-amber-950/40'
                        : 'border-border bg-card hover:border-amber-200 hover:bg-amber-50/50 dark:hover:border-amber-800 dark:hover:bg-amber-950/20'
                    }`}
                  >
                    {isSelected && (
                      <motion.div
                        layoutId="route-glow"
                        className="pointer-events-none absolute inset-0 rounded-xl ring-2 ring-amber-400/50"
                        transition={{ type: 'spring', bounce: 0.25, duration: 0.5 }}
                      />
                    )}
                    <div className="relative flex items-start gap-3">
                      <div
                        className={`flex size-10 shrink-0 items-center justify-center rounded-lg ${
                          isSelected
                            ? 'bg-amber-100 dark:bg-amber-900'
                            : 'bg-muted dark:bg-muted'
                        }`}
                      >
                        {ROUTE_ICONS[key] || <Route className="size-5 text-muted-foreground" />}
                      </div>
                      <div className="min-w-0 flex-1">
                        <h3
                          className={`font-semibold leading-tight ${
                            isSelected ? 'text-amber-700 dark:text-amber-300' : ''
                          }`}
                        >
                          {route.name}
                        </h3>
                        <p className="mt-0.5 text-xs text-muted-foreground">
                          📍 {route.city}
                        </p>
                        <p className="mt-1.5 text-xs leading-relaxed text-muted-foreground line-clamp-2">
                          {route.description}
                        </p>
                      </div>
                    </div>
                    {isSelected && (
                      <motion.div
                        initial={{ scale: 0 }}
                        animate={{ scale: 1 }}
                        className="absolute right-3 top-3"
                      >
                        <CheckCircle2 className="size-5 text-amber-500" />
                      </motion.div>
                    )}
                  </motion.button>
                );
              })}
            </AnimatePresence>
          </div>
        </CardContent>

        <CardFooter className="flex flex-col gap-3 sm:flex-row sm:justify-between">
          <Button
            variant="outline"
            onClick={() => navigateToStep('input')}
          >
            <ChevronLeft className="size-4" />
            Back
          </Button>
          <Button
            onClick={() => {
              if (!create.routeKey) {
                toast.error('Please select a route');
                return;
              }
              navigateToStep('generate');
            }}
            disabled={!create.routeKey}
            className="bg-amber-500 text-white hover:bg-amber-600 shadow-lg shadow-amber-500/20"
          >
            Next: Generate Scenes
            <ChevronRight className="size-4" />
          </Button>
        </CardFooter>
      </Card>
    </motion.div>
  );
}

// ── Step 3: Generate ──

function StepGenerate() {
  const { create, setCreateField } = useAppStore();
  const { navigateToStep } = useNavigation();
  const [error, setError] = useState<string | null>(null);
  const [currentFactIndex, setCurrentFactIndex] = useState(0);
  const hasCalledRef = useRef(false);
  const nonEmptyFacts = create.facts.filter((f) => f.trim());

  const generateScenes = useCallback(async () => {
    setError(null);
    setCreateField('isGenerating', true);

    try {
      const response = await fetch('/api/generate-scenes', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          facts: nonEmptyFacts,
          topic: create.topic,
          routeName: PREDEFINED_ROUTES[create.routeKey]?.name || 'Custom Route',
        }),
      });

      if (!response.ok) {
        const errorBody = await response.text();
        throw new Error(errorBody || `Server error: ${response.status}`);
      }

      const data = await response.json();

      if (data.scenes && Array.isArray(data.scenes)) {
        setCreateField('generatedScenes', data.scenes);
        setCreateField('isGenerating', false);
        navigateToStep('review');
      } else {
        throw new Error('Invalid response: no scenes generated');
      }
    } catch (err) {
      setCreateField('isGenerating', false);
      const message =
        err instanceof Error ? err.message : 'An unexpected error occurred';
      setError(message);
      toast.error('Failed to generate scenes', {
        description: message,
      });
    }
  }, [create.facts, create.topic, create.routeKey, setCreateField, nonEmptyFacts]);

  useEffect(() => {
    if (!hasCalledRef.current) {
      hasCalledRef.current = true;
      generateScenes();
    }
  }, [generateScenes]);

  // Animate through facts for visual progress
  useEffect(() => {
    if (error) return;
    const interval = setInterval(() => {
      setCurrentFactIndex((prev) => {
        const next = prev + 1;
        return next >= nonEmptyFacts.length ? 0 : next;
      });
    }, 2500);
    return () => clearInterval(interval);
  }, [nonEmptyFacts.length, error]);

  return (
    <motion.div
      variants={fadeInUp}
      initial="initial"
      animate="animate"
      exit="exit"
      transition={{ duration: 0.4 }}
    >
      <Card className="overflow-hidden">
        <div className="relative flex flex-col items-center justify-center px-6 py-16 text-center">
          {/* Background glow */}
          <div className="pointer-events-none absolute inset-0 flex items-center justify-center">
            <div className="size-64 rounded-full bg-amber-400/10 blur-3xl" />
          </div>

          <div className="relative z-10 flex flex-col items-center gap-6">
            {/* Spinning brain */}
            <motion.div
              animate={{ rotate: 360 }}
              transition={{ repeat: Infinity, duration: 3, ease: 'linear' }}
              className="flex size-20 items-center justify-center rounded-full bg-gradient-to-br from-amber-400 to-amber-600 shadow-2xl shadow-amber-500/30"
            >
              <Brain className="size-10 text-white" />
            </motion.div>

            <div className="space-y-2">
              <h2 className="text-xl font-bold text-foreground">
                Creating Your Memory Palace
              </h2>
              <p className="text-sm text-muted-foreground">
                Transforming your facts into vivid scenes...
              </p>
            </div>

            <PulsingDots />

            {/* Fact progress */}
            <div className="w-full max-w-xs space-y-2">
              <div className="flex items-center justify-between text-xs text-muted-foreground">
                <span>Processing facts</span>
                <span>
                  {Math.min(currentFactIndex + 1, nonEmptyFacts.length)}/
                  {nonEmptyFacts.length}
                </span>
              </div>
              <Progress
                value={
                  nonEmptyFacts.length > 0
                    ? ((currentFactIndex + 1) / nonEmptyFacts.length) * 100
                    : 0
                }
                className="h-2 [&>div]:bg-gradient-to-r [&>div]:from-amber-400 [&>div]:to-amber-500"
              />
              <AnimatePresence mode="wait">
                <motion.p
                  key={currentFactIndex}
                  initial={{ opacity: 0, y: 5 }}
                  animate={{ opacity: 1, y: 0 }}
                  exit={{ opacity: 0, y: -5 }}
                  transition={{ duration: 0.2 }}
                  className="truncate text-xs text-muted-foreground"
                >
                  &quot;{nonEmptyFacts[currentFactIndex]?.trim() || ''}&quot;
                </motion.p>
              </AnimatePresence>
            </div>

            {/* Error state */}
            <AnimatePresence>
              {error && (
                <motion.div
                  initial={{ opacity: 0, scale: 0.95 }}
                  animate={{ opacity: 1, scale: 1 }}
                  exit={{ opacity: 0, scale: 0.95 }}
                  className="w-full max-w-sm space-y-3 rounded-xl border border-rose-200 bg-rose-50 p-4 text-left dark:border-rose-800 dark:bg-rose-950"
                >
                  <div className="flex items-start gap-2">
                    <AlertCircle className="mt-0.5 size-4 shrink-0 text-rose-500" />
                    <div>
                      <p className="text-sm font-medium text-rose-700 dark:text-rose-300">
                        Generation Failed
                      </p>
                      <p className="mt-1 text-xs text-rose-600 dark:text-rose-400">
                        {error}
                      </p>
                    </div>
                  </div>
                  <Button
                    onClick={() => {
                      hasCalledRef.current = false;
                      generateScenes();
                    }}
                    variant="outline"
                    size="sm"
                    className="w-full border-rose-200 text-rose-600 hover:bg-rose-100 dark:border-rose-700 dark:text-rose-400 dark:hover:bg-rose-900"
                  >
                    <RotateCcw className="size-3.5" />
                    Retry
                  </Button>
                </motion.div>
              )}
            </AnimatePresence>
          </div>
        </div>
      </Card>
    </motion.div>
  );
}

// ── Step 4: Review ──

function StepReview() {
  const { create, setCreateField, resetCreate, setView } = useAppStore();
  const { navigateToStep } = useNavigation();
  const [isSaving, setIsSaving] = useState(false);
  const [imageCollapsed, setImageCollapsed] = useState<Record<number, boolean>>(
    {}
  );

  const updateSceneField = useCallback(
    (index: number, field: 'scene' | 'sceneImage' | 'fact', value: string) => {
      const updated = create.generatedScenes.map((s, i) =>
        i === index ? { ...s, [field]: value } : s
      );
      setCreateField('generatedScenes', updated);
    },
    [create.generatedScenes, setCreateField]
  );

  const toggleImageCollapsed = useCallback((index: number) => {
    setImageCollapsed((prev) => ({
      ...prev,
      [index]: prev[index] ? false : true,
    }));
  }, []);

  const handleSave = useCallback(async () => {
    setIsSaving(true);
    try {
      const route = PREDEFINED_ROUTES[create.routeKey];
      const waypoints =
        route?.waypoints || [
          { lat: 0, lng: 0 },
          { lat: 0.01, lng: 0.01 },
        ];
      const distributedWaypoints = distributePointsAlongRoute(
        create.generatedScenes.length,
        waypoints
      );

      const response = await fetch('/api/palaces', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          title: create.title,
          description: create.description,
          topic: create.topic,
          startLocation: route?.name || 'Custom',
          endLocation: route?.name || 'Custom',
          waypoints: route?.waypoints || [],
          memoryPoints: create.generatedScenes.map((scene, i) => ({
            order: i,
            fact: scene.fact,
            scene: scene.scene,
            sceneImage: scene.sceneImage,
            waypoint:
              distributedWaypoints[i] ||
              waypoints[waypoints.length - 1] || { lat: 0, lng: 0 },
          })),
        }),
      });

      if (!response.ok) {
        const errorBody = await response.text();
        throw new Error(errorBody || `Server error: ${response.status}`);
      }

      const data = await response.json();

      toast.success('Memory Palace saved!', {
        description: `"${create.title}" is ready for review.`,
      });

      resetCreate();
      setView('palaces');
    } catch (err) {
      const message =
        err instanceof Error ? err.message : 'Failed to save memory palace';
      toast.error('Save failed', { description: message });
    } finally {
      setIsSaving(false);
    }
  }, [create, resetCreate, setView]);

  return (
    <motion.div
      variants={fadeInUp}
      initial="initial"
      animate="animate"
      exit="exit"
      transition={{ duration: 0.4 }}
    >
      <Card>
        <CardHeader>
          <div className="flex items-center justify-between gap-3">
            <div>
              <CardTitle className="flex items-center gap-2 text-xl">
                <Sparkles className="size-5 text-amber-500" />
                Review &amp; Save
              </CardTitle>
              <CardDescription className="mt-1">
                Review the generated scenes. You can edit any scene before saving.
              </CardDescription>
            </div>
            <Button
              variant="outline"
              size="sm"
              onClick={() => {
                navigateToStep('generate');
              }}
              className="shrink-0 text-amber-600 border-amber-200 hover:bg-amber-50 dark:border-amber-700 dark:text-amber-400 dark:hover:bg-amber-950"
            >
              <RotateCcw className="size-3.5" />
              Regenerate All
            </Button>
          </div>
        </CardHeader>

        <CardContent className="space-y-4">
          <ScrollArea className="max-h-[500px] pr-3">
            <div className="space-y-4">
              <AnimatePresence>
                {create.generatedScenes.map((scene, index) => (
                  <motion.div
                    key={index}
                    initial={{ opacity: 0, y: 10 }}
                    animate={{ opacity: 1, y: 0 }}
                    transition={{ delay: index * 0.05 }}
                    className="rounded-xl border border-border bg-background p-4 shadow-sm"
                  >
                    {/* Scene header */}
                    <div className="mb-3 flex items-start justify-between gap-2">
                      <div className="flex items-center gap-2">
                        <span className="flex size-7 shrink-0 items-center justify-center rounded-full bg-emerald-100 text-xs font-bold text-emerald-700 dark:bg-emerald-950 dark:text-emerald-400">
                          {index + 1}
                        </span>
                        <span className="text-sm font-semibold text-foreground">
                          Scene {index + 1}
                        </span>
                      </div>
                    </div>

                    {/* Fact */}
                    <div className="mb-3 space-y-1.5">
                      <Label className="flex items-center gap-1.5 text-xs text-violet-600 dark:text-violet-400">
                        <Lightbulb className="size-3" />
                        Fact
                      </Label>
                      <Textarea
                        value={scene.fact}
                        onChange={(e) =>
                          updateSceneField(index, 'fact', e.target.value)
                        }
                        className="resize-none border-violet-200 focus-visible:border-violet-400 focus-visible:ring-violet-400/30"
                        rows={2}
                      />
                    </div>

                    {/* AI Scene */}
                    <div className="mb-3 space-y-1.5">
                      <Label className="flex items-center gap-1.5 text-xs text-amber-600 dark:text-amber-400">
                        <Sparkles className="size-3" />
                        Memory Scene
                      </Label>
                      <Textarea
                        value={scene.scene}
                        onChange={(e) =>
                          updateSceneField(index, 'scene', e.target.value)
                        }
                        className="resize-none border-amber-200 focus-visible:border-amber-400 focus-visible:ring-amber-400/30"
                        rows={3}
                      />
                    </div>

                    {/* Scene Image (collapsible) */}
                    <Collapsible
                      open={!imageCollapsed[index]}
                      onOpenChange={() => toggleImageCollapsed(index)}
                    >
                      <CollapsibleTrigger asChild>
                        <button className="flex w-full items-center gap-1.5 rounded-md px-1 py-1 text-xs font-medium text-muted-foreground transition-colors hover:text-foreground">
                          <ImageIcon className="size-3" />
                          Scene Image Description
                          <motion.span
                            animate={{
                              rotate: imageCollapsed[index] ? 0 : 180,
                            }}
                            transition={{ duration: 0.2 }}
                          >
                            <ChevronRight className="size-3" />
                          </motion.span>
                        </button>
                      </CollapsibleTrigger>
                      <CollapsibleContent className="mt-1.5">
                        <Textarea
                          value={scene.sceneImage}
                          onChange={(e) =>
                            updateSceneField(
                              index,
                              'sceneImage',
                              e.target.value
                            )
                          }
                          className="resize-none border-rose-200 focus-visible:border-rose-400 focus-visible:ring-rose-400/30"
                          rows={2}
                          placeholder="Visual description for image generation..."
                        />
                      </CollapsibleContent>
                    </Collapsible>
                  </motion.div>
                ))}
              </AnimatePresence>
            </div>
          </ScrollArea>
        </CardContent>

        <CardFooter className="flex flex-col gap-3 sm:flex-row sm:justify-between">
          <Button
            variant="outline"
            onClick={() => navigateToStep('route')}
          >
            <ChevronLeft className="size-4" />
            Back
          </Button>
          <Button
            onClick={handleSave}
            disabled={isSaving}
            className="bg-emerald-500 text-white hover:bg-emerald-600 shadow-lg shadow-emerald-500/20"
          >
            {isSaving ? (
              <>
                <Loader2 className="size-4 animate-spin" />
                Saving...
              </>
            ) : (
              <>
                <Save className="size-4" />
                Save Palace
              </>
            )}
          </Button>
        </CardFooter>
      </Card>
    </motion.div>
  );
}

// ── Navigation Context ──

interface NavigationContextType {
  navigateToStep: (step: CreatePalaceState['currentStep']) => void;
}

const NavigationCtx = createContext<NavigationContextType | null>(null);

function useNavigation() {
  const ctx = useContext(NavigationCtx);
  if (!ctx) {
    // Graceful fallback: return a no-op navigator
    return { navigateToStep: (_step: CreatePalaceState['currentStep']) => {} };
  }
  return ctx;
}

// ── Main Component ──

function CreatePalaceInner() {
  const { create, setCreateField } = useAppStore();
  const [direction, setDirection] = useState(1);

  const currentStepIndex = STEP_CONFIG.findIndex(
    (s) => s.key === create.currentStep
  );

  const navigateToStep = useCallback(
    (step: CreatePalaceState['currentStep']) => {
      const nextIdx = STEP_CONFIG.findIndex((s) => s.key === step);
      setDirection(nextIdx > currentStepIndex ? 1 : -1);
      setCreateField('currentStep', step);
    },
    [currentStepIndex, setCreateField]
  );

  return (
    <NavigationCtx.Provider value={{ navigateToStep }}>
      <div className="mx-auto w-full max-w-3xl px-4 py-8 sm:px-6 lg:px-8">
        <StepIndicator currentStep={create.currentStep} />

        <AnimatePresence mode="wait" custom={direction}>
          <motion.div
            key={create.currentStep}
            custom={direction}
            variants={slideVariants}
            initial="enter"
            animate="center"
            exit="exit"
            transition={{
              x: { type: 'spring', stiffness: 300, damping: 30 },
              opacity: { duration: 0.2 },
            }}
          >
            {create.currentStep === 'input' && <StepInput />}
            {create.currentStep === 'route' && <StepRoute />}
            {create.currentStep === 'generate' && <StepGenerate />}
            {create.currentStep === 'review' && <StepReview />}
          </motion.div>
        </AnimatePresence>

        {/* Mobile back button when not on step 1 */}
        <AnimatePresence>
          {currentStepIndex > 0 &&
            create.currentStep !== 'generate' && (
              <motion.div
                initial={{ opacity: 0 }}
                animate={{ opacity: 1 }}
                exit={{ opacity: 0 }}
                className="mt-4 flex justify-start sm:hidden"
              >
                <Button
                  variant="ghost"
                  size="sm"
                  onClick={() => {
                    if (currentStepIndex > 0) {
                      navigateToStep(
                        STEP_CONFIG[currentStepIndex - 1].key as CreatePalaceState['currentStep']
                      );
                    }
                  }}
                  className="text-muted-foreground"
                >
                  <ChevronLeft className="size-4" />
                  Back
                </Button>
              </motion.div>
            )}
        </AnimatePresence>
      </div>
    </NavigationCtx.Provider>
  );
}

export default function CreatePalace() {
  return <CreatePalaceInner />;
}

// Re-export useNavigation for child components
export { useNavigation };
