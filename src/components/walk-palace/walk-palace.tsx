'use client';

import { useState, useEffect, useCallback, useRef, useMemo } from 'react';
import dynamic from 'next/dynamic';
import { motion, AnimatePresence } from 'framer-motion';
import {
  Brain,
  ChevronLeft,
  ChevronRight,
  Volume2,
  Play,
  Pause,
  Eye,
  EyeOff,
  Home,
  MapPin,
  Compass,
  Loader2,
} from 'lucide-react';

import { useAppStore } from '@/store/use-app-store';
import type { Coordinates } from '@/types';
import {
  calculateMemoryStrength,
  getStrengthLabel,
  getStrengthColor,
} from '@/lib/spaced-repetition';
import { getBoundingBox } from '@/lib/map-utils';

import { Button } from '@/components/ui/button';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { Progress } from '@/components/ui/progress';
import { ScrollArea } from '@/components/ui/scroll-area';

// ── Dynamic Leaflet imports (SSR disabled) ──

const MapContainer = dynamic(
  () => import('react-leaflet').then((mod) => mod.MapContainer),
  { ssr: false, loading: () => <MapLoadingSkeleton /> }
);
const TileLayer = dynamic(
  () => import('react-leaflet').then((mod) => mod.TileLayer),
  { ssr: false }
);
const Polyline = dynamic(
  () => import('react-leaflet').then((mod) => mod.Polyline),
  { ssr: false }
);
const Marker = dynamic(
  () => import('react-leaflet').then((mod) => mod.Marker),
  { ssr: false }
);
const Popup = dynamic(
  () => import('react-leaflet').then((mod) => mod.Popup),
  { ssr: false }
);

// ── Leaflet CSS injection ──

function useLeafletCSS() {
  useEffect(() => {
    const id = 'leaflet-dynamic-css';
    if (document.getElementById(id)) return;

    const link = document.createElement('link');
    link.id = id;
    link.rel = 'stylesheet';
    link.href = 'https://unpkg.com/leaflet@1.9.4/dist/leaflet.css';
    document.head.appendChild(link);

    return () => {
      const existing = document.getElementById(id);
      if (existing) {
        document.head.removeChild(existing);
      }
    };
  }, []);
}

// ── Custom marker icon (amber circle) ──

function createNumberedIcon(num: number, isActive: boolean) {
  if (typeof window === 'undefined') return null;

  const size = isActive ? 36 : 28;
  const fontSize = isActive ? 14 : 11;
  const color = isActive ? '#f59e0b' : '#fbbf24';
  const bgColor = isActive ? '#fffbeb' : '#ffffff';
  const border = isActive ? '3px solid #d97706' : '2px solid #fbbf24';

  const svg = `
    <svg width="${size}" height="${size}" viewBox="0 0 ${size} ${size}" xmlns="http://www.w3.org/2000/svg">
      <circle cx="${size / 2}" cy="${size / 2}" r="${size / 2 - 1}" fill="${bgColor}" stroke="${border}" />
      <text x="${size / 2}" y="${size / 2}" text-anchor="middle" dominant-baseline="central" 
            font-size="${fontSize}" font-weight="bold" fill="${color}" font-family="system-ui, sans-serif">
        ${num}
      </text>
    </svg>
  `;

  return (window as unknown as { L: { icon: (opts: { html: string; className?: string; iconSize: [number, number]; iconAnchor: [number, number]; popupAnchor: [number, number] }) => unknown } }).L.icon({
    html: svg,
    className: isActive ? 'custom-marker active-marker' : 'custom-marker',
    iconSize: [size, size],
    iconAnchor: [size / 2, size / 2],
    popupAnchor: [0, -(size / 2)],
  });
}

// ── Speech Synthesis ──

function speak(text: string) {
  if ('speechSynthesis' in window) {
    window.speechSynthesis.cancel();
    const utterance = new SpeechSynthesisUtterance(text);
    utterance.rate = 0.9;
    utterance.pitch = 1;
    window.speechSynthesis.speak(utterance);
  }
}

// ── Map Loading Skeleton ──

function MapLoadingSkeleton() {
  return (
    <div className="flex h-full w-full items-center justify-center bg-muted/50">
      <div className="flex flex-col items-center gap-3">
        <Loader2 className="size-8 animate-spin text-amber-500" />
        <p className="text-sm text-muted-foreground">Loading map...</p>
      </div>
    </div>
  );
}

// ── Strength Progress Bar ──

function StrengthBar({ strength }: { strength: number }) {
  const barColor =
    strength >= 90
      ? 'bg-emerald-500'
      : strength >= 70
        ? 'bg-emerald-400'
        : strength >= 50
          ? 'bg-yellow-400'
          : strength >= 25
            ? 'bg-orange-400'
            : 'bg-rose-400';

  return (
    <div className="flex items-center gap-2">
      <div className="h-2 flex-1 overflow-hidden rounded-full bg-muted">
        <motion.div
          className={`h-full rounded-full ${barColor}`}
          initial={{ width: 0 }}
          animate={{ width: `${strength}%` }}
          transition={{ duration: 0.6, ease: 'easeOut' }}
        />
      </div>
      <span className={`text-xs font-semibold tabular-nums ${getStrengthColor(strength)}`}>
        {strength}%
      </span>
    </div>
  );
}

// ── Main Component ──

export default function WalkPalace() {
  const {
    walk,
    setWalkIndex,
    toggleWalkReveal,
    setWalkPlaying,
    resetWalk,
    setView,
  } = useAppStore();

  const palace = walk.currentPalace;
  const steps = walk.steps;
  const currentIndex = walk.currentIndex;
  const isRevealed = walk.isRevealed;
  const isPlaying = walk.isPlaying;

  const autoWalkRef = useRef<ReturnType<typeof setInterval> | null>(null);
  const leafletMapRef = useRef<unknown>(null);

  useLeafletCSS();

  const currentStep = steps[currentIndex];
  const totalSteps = steps.length;
  const progressPct = totalSteps > 0 ? ((currentIndex + 1) / totalSteps) * 100 : 0;

  // ── Compute map coordinates ──

  const routeCoords = useMemo(
    () =>
      palace?.memoryPoints.map((mp) => [mp.waypoint.lat, mp.waypoint.lng] as [number, number]) ?? [],
    [palace]
  );

  const bounds = useMemo(() => {
    if (!palace || routeCoords.length === 0) return null;
    const box = getBoundingBox(
      palace.memoryPoints.map((mp) => mp.waypoint)
    );
    return [[box.south, box.west], [box.north, box.east]] as [[number, number], [number, number]];
  }, [palace, routeCoords]);

  // ── Navigation ──

  const goNext = useCallback(() => {
    if (currentIndex < totalSteps - 1) {
      setWalkIndex(currentIndex + 1);
    } else if (isPlaying) {
      setWalkPlaying(false);
    }
  }, [currentIndex, totalSteps, isPlaying, setWalkIndex, setWalkPlaying]);

  const goPrev = useCallback(() => {
    if (currentIndex > 0) {
      setWalkIndex(currentIndex - 1);
    }
  }, [currentIndex, setWalkIndex]);

  // ── Auto-walk ──

  useEffect(() => {
    if (isPlaying && !autoWalkRef.current) {
      autoWalkRef.current = setInterval(() => {
        goNext();
      }, 5000);
    }

    if (!isPlaying && autoWalkRef.current) {
      clearInterval(autoWalkRef.current);
      autoWalkRef.current = null;
    }

    return () => {
      if (autoWalkRef.current) {
        clearInterval(autoWalkRef.current);
        autoWalkRef.current = null;
      }
    };
  }, [isPlaying, goNext]);

  // ── Cleanup speech on unmount ──

  useEffect(() => {
    return () => {
      if ('speechSynthesis' in window) {
        window.speechSynthesis.cancel();
      }
    };
  }, []);

  // ── Back handler ──

  const handleBack = useCallback(() => {
    if ('speechSynthesis' in window) {
      window.speechSynthesis.cancel();
    }
    setWalkPlaying(false);
    resetWalk();
    setView('palaces');
  }, [setWalkPlaying, resetWalk, setView]);

  // ── No palace guard ──

  if (!palace || steps.length === 0) {
    return (
      <div className="flex min-h-[60vh] items-center justify-center">
        <div className="text-center">
          <Compass className="mx-auto mb-4 size-12 text-muted-foreground" />
          <p className="text-lg font-medium text-muted-foreground">
            No palace selected for walking.
          </p>
          <Button variant="outline" onClick={handleBack} className="mt-4">
            <Home className="size-4" />
            Back to Palaces
          </Button>
        </div>
      </div>
    );
  }

  // ── Strength for current point ──

  const currentMp = palace.memoryPoints[currentIndex];
  const strength = currentMp
    ? calculateMemoryStrength({
        easeFactor: currentMp.easeFactor,
        interval: currentMp.interval,
        repetitions: currentMp.repetitions,
      })
    : 0;

  return (
    <div className="flex h-[calc(100vh-4rem)] flex-col md:flex-row">
      {/* ═══════ Map Section (top on mobile, left on desktop) ═══════ */}
      <div className="relative h-[45vh] w-full flex-shrink-0 md:h-auto md:flex-1">
        {/* Map overlay gradient (mobile) */}
        <div className="pointer-events-none absolute inset-x-0 bottom-0 z-[1000] h-16 bg-gradient-to-t from-neutral-900 to-transparent md:hidden" />

        {bounds && (
          <MapContainer
            bounds={bounds}
            ref={leafletMapRef}
            className="h-full w-full"
            zoomControl={false}
            attributionControl={false}
            style={{ background: '#f5f0e8' }}
          >
            <TileLayer
              url="https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png"
              attribution='&copy; <a href="https://www.openstreetmap.org/copyright">OSM</a>'
            />

            {/* Route polyline */}
            {routeCoords.length > 1 && (
              <Polyline
                positions={routeCoords}
                pathOptions={{
                  color: '#d97706',
                  weight: 4,
                  opacity: 0.8,
                  dashArray: '8, 8',
                  lineCap: 'round',
                  lineJoin: 'round',
                }}
              />
            )}

            {/* Waypoint markers */}
            {palace.memoryPoints.map((mp, idx) => {
              const icon = createNumberedIcon(idx + 1, idx === currentIndex);
              if (!icon) return null;

              return (
                <Marker
                  key={mp.id}
                  position={[mp.waypoint.lat, mp.waypoint.lng]}
                  icon={icon}
                >
                  <Popup>
                    <div className="text-center text-xs">
                      <span className="font-bold text-amber-700">
                        Point {idx + 1}
                      </span>
                      {idx === currentIndex && (
                        <span className="ml-1 inline-block rounded bg-amber-100 px-1 text-amber-800">
                          Current
                        </span>
                      )}
                      <br />
                      <span className="text-muted-foreground">
                        Click to navigate
                      </span>
                    </div>
                  </Popup>
                </Marker>
              );
            })}
          </MapContainer>
        )}
      </div>

      {/* ═══════ Info Panel (bottom on mobile, right on desktop) ═══════ */}
      <div className="flex w-full flex-1 flex-col bg-neutral-900 text-neutral-50 md:max-w-md lg:max-w-lg">
        {/* Panel header */}
        <div className="flex items-center justify-between border-b border-neutral-800 px-4 py-3">
          <div className="flex items-center gap-2">
            <Compass className="size-4 text-amber-400" />
            <span className="text-sm font-medium text-neutral-300">
              Walking: {palace.title}
            </span>
          </div>
          <Button
            variant="ghost"
            size="sm"
            onClick={handleBack}
            className="h-8 text-neutral-400 hover:bg-neutral-800 hover:text-neutral-200"
          >
            <Home className="size-3.5" />
            <span className="ml-1 text-xs">Exit</span>
          </Button>
        </div>

        {/* Progress */}
        <div className="border-b border-neutral-800 px-4 py-2.5">
          <div className="mb-1.5 flex items-center justify-between text-xs">
            <span className="text-neutral-400">
              Memory {currentIndex + 1} of {totalSteps}
            </span>
            <span className="font-medium tabular-nums text-amber-400">
              {Math.round(progressPct)}%
            </span>
          </div>
          <Progress
            value={progressPct}
            className="h-1.5 bg-neutral-800 [&>div]:bg-amber-500"
          />
        </div>

        {/* Main content area */}
        <ScrollArea className="flex-1">
          <AnimatePresence mode="wait">
            <motion.div
              key={currentIndex}
              initial={{ opacity: 0, x: 20 }}
              animate={{ opacity: 1, x: 0 }}
              exit={{ opacity: 0, x: -20 }}
              transition={{ duration: 0.3 }}
              className="space-y-4 px-4 py-4"
            >
              {/* Fact (always visible) */}
              <div>
                <div className="mb-1.5 flex items-center gap-1.5 text-xs font-medium uppercase tracking-wider text-violet-400">
                  <Brain className="size-3" />
                  Fact
                </div>
                <p className="text-base font-semibold leading-relaxed text-neutral-100">
                  {currentStep?.fact ?? '—'}
                </p>
              </div>

              {/* Scene (hidden until revealed) */}
              <AnimatePresence>
                {isRevealed && currentStep?.scene && (
                  <motion.div
                    initial={{ opacity: 0, height: 0, y: 8 }}
                    animate={{ opacity: 1, height: 'auto', y: 0 }}
                    exit={{ opacity: 0, height: 0, y: -8 }}
                    transition={{ duration: 0.35 }}
                  >
                    <div className="mb-1.5 flex items-center gap-1.5 text-xs font-medium uppercase tracking-wider text-emerald-400">
                      <MapPin className="size-3" />
                      Scene
                    </div>
                    <div className="rounded-xl border border-neutral-800 bg-neutral-800/60 p-4">
                      <p className="text-sm leading-relaxed text-neutral-200">
                        {currentStep.scene}
                      </p>
                    </div>
                  </motion.div>
                )}
              </AnimatePresence>

              {/* Scene Image (hidden until revealed) */}
              <AnimatePresence>
                {isRevealed && currentStep?.sceneImage && (
                  <motion.div
                    initial={{ opacity: 0, height: 0, y: 8 }}
                    animate={{ opacity: 1, height: 'auto', y: 0 }}
                    exit={{ opacity: 0, height: 0, y: -8 }}
                    transition={{ duration: 0.35, delay: 0.1 }}
                  >
                    <div className="mb-1.5 flex items-center gap-1.5 text-xs font-medium uppercase tracking-wider text-rose-400">
                      <Eye className="size-3" />
                      Visualization
                    </div>
                    <div className="rounded-xl border border-neutral-800 bg-neutral-800/40 p-3">
                      <p className="text-xs leading-relaxed text-neutral-400 italic">
                        {currentStep.sceneImage}
                      </p>
                    </div>
                  </motion.div>
                )}
              </AnimatePresence>

              {/* Memory Strength */}
              <div className="pt-2">
                <div className="mb-2 flex items-center justify-between">
                  <span className="text-xs font-medium uppercase tracking-wider text-neutral-500">
                    Memory Strength
                  </span>
                  <Badge
                    variant="outline"
                    className={`border-neutral-700 text-xs ${getStrengthColor(strength)}`}
                  >
                    {getStrengthLabel(strength)}
                  </Badge>
                </div>
                <StrengthBar strength={strength} />
              </div>
            </motion.div>
          </AnimatePresence>
        </ScrollArea>

        {/* ── Action Buttons ── */}
        <div className="border-t border-neutral-800 px-4 py-3 space-y-3">
          {/* Reveal toggle + Speak */}
          <div className="flex gap-2">
            <Button
              onClick={toggleWalkReveal}
              variant={isRevealed ? 'outline' : 'default'}
              className={`flex-1 ${!isRevealed ? 'bg-amber-600 hover:bg-amber-700 text-white' : 'border-neutral-700 text-neutral-300 hover:bg-neutral-800'}`}
            >
              {isRevealed ? (
                <>
                  <EyeOff className="size-4" />
                  Hide Scene
                </>
              ) : (
                <>
                  <Eye className="size-4" />
                  Reveal Scene
                </>
              )}
            </Button>
            <Button
              onClick={() => {
                if (currentStep?.scene) {
                  speak(currentStep.scene);
                } else if (currentStep?.fact) {
                  speak(currentStep.fact);
                }
              }}
              variant="outline"
              className="border-neutral-700 text-neutral-300 hover:bg-neutral-800 hover:text-neutral-100"
              aria-label="Read scene aloud"
            >
              <Volume2 className="size-4" />
            </Button>
          </div>

          {/* Navigation row */}
          <div className="flex items-center gap-2">
            <Button
              onClick={goPrev}
              disabled={currentIndex === 0}
              variant="outline"
              className="flex-1 border-neutral-700 text-neutral-300 hover:bg-neutral-800 hover:text-neutral-100 disabled:opacity-30"
            >
              <ChevronLeft className="size-4" />
              Previous
            </Button>

            {/* Auto Walk toggle */}
            <Button
              onClick={() => setWalkPlaying(!isPlaying)}
              variant={isPlaying ? 'default' : 'outline'}
              size="icon"
              className={`h-10 w-10 shrink-0 rounded-full ${isPlaying ? 'bg-emerald-600 hover:bg-emerald-700 text-white' : 'border-neutral-700 text-neutral-300 hover:bg-neutral-800 hover:text-neutral-100'}`}
              aria-label={isPlaying ? 'Pause auto walk' : 'Start auto walk'}
            >
              {isPlaying ? (
                <Pause className="size-4" />
              ) : (
                <Play className="size-4" />
              )}
            </Button>

            <Button
              onClick={goNext}
              disabled={currentIndex >= totalSteps - 1}
              variant="outline"
              className="flex-1 border-neutral-700 text-neutral-300 hover:bg-neutral-800 hover:text-neutral-100 disabled:opacity-30"
            >
              Next
              <ChevronRight className="size-4" />
            </Button>
          </div>

          {/* Auto-walk indicator */}
          <AnimatePresence>
            {isPlaying && (
              <motion.div
                initial={{ opacity: 0, y: 4 }}
                animate={{ opacity: 1, y: 0 }}
                exit={{ opacity: 0, y: 4 }}
                className="flex items-center justify-center gap-1.5 text-xs text-emerald-400"
              >
                <motion.span
                  animate={{ opacity: [0.4, 1, 0.4] }}
                  transition={{ repeat: Infinity, duration: 1.5 }}
                  className="inline-block size-1.5 rounded-full bg-emerald-400"
                />
                Auto-walking every 5 seconds...
              </motion.div>
            )}
          </AnimatePresence>
        </div>
      </div>
    </div>
  );
}
