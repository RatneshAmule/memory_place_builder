'use client';

import React from 'react';
import { motion } from 'framer-motion';
import { Brain, MapPin, RefreshCw, Sparkles } from 'lucide-react';
import { Button } from '@/components/ui/button';
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from '@/components/ui/card';
import { useAppStore } from '@/store/use-app-store';

// ── Animation Variants ──

const containerVariants = {
  hidden: { opacity: 0 },
  visible: {
    opacity: 1,
    transition: {
      staggerChildren: 0.12,
      delayChildren: 0.2,
    },
  },
};

const itemVariants = {
  hidden: { opacity: 0, y: 24 },
  visible: {
    opacity: 1,
    y: 0,
    transition: { duration: 0.5, ease: [0.25, 0.46, 0.45, 0.94] },
  },
};

const cardHoverVariants = {
  rest: { y: 0, scale: 1 },
  hover: {
    y: -4,
    scale: 1.02,
    transition: { duration: 0.2, ease: 'easeOut' },
  },
};

// ── Feature data ──

interface Feature {
  icon: React.ReactNode;
  title: string;
  description: string;
  gradient: string;
  iconBg: string;
}

const FEATURES: Feature[] = [
  {
    icon: <Brain className="size-6" />,
    title: 'AI-Powered Scenes',
    description:
      'Gemini AI transforms dry facts into vivid, bizarre, multi-sensory experiences that stick in your memory forever.',
    gradient: 'from-amber-500/20 via-orange-500/10 to-amber-500/20',
    iconBg: 'bg-gradient-to-br from-amber-500 to-orange-500',
  },
  {
    icon: <MapPin className="size-6" />,
    title: 'Map Your Knowledge',
    description:
      'Place each memory along a real-world route. Walk through your knowledge like you walk through your city.',
    gradient: 'from-emerald-500/20 via-teal-500/10 to-emerald-500/20',
    iconBg: 'bg-gradient-to-br from-emerald-500 to-teal-500',
  },
  {
    icon: <RefreshCw className="size-6" />,
    title: 'Spaced Repetition',
    description:
      'Scientifically optimized review schedules ensure you never forget. SM-2 algorithm adapts to your learning pace.',
    gradient: 'from-violet-500/20 via-purple-500/10 to-violet-500/20',
    iconBg: 'bg-gradient-to-br from-violet-500 to-purple-500',
  },
];

// ── Feature Card ──

function FeatureCard({ feature, index }: { feature: Feature; index: number }) {
  return (
    <motion.div
      variants={itemVariants}
      whileHover="hover"
      initial="rest"
    >
      <motion.div variants={cardHoverVariants}>
        <Card className="group relative overflow-hidden border-border/50 bg-card/50 backdrop-blur-sm transition-shadow duration-300 hover:shadow-lg hover:shadow-amber-500/5">
          {/* Gradient background on hover */}
          <div
            className={`absolute inset-0 bg-gradient-to-br ${feature.gradient} opacity-0 transition-opacity duration-300 group-hover:opacity-100`}
          />
          <CardHeader className="relative">
            <div className="mb-1 flex h-12 w-12 items-center justify-center rounded-xl shadow-md">
              <div
                className={`flex h-12 w-12 items-center justify-center rounded-xl ${feature.iconBg} text-white shadow-lg`}
              >
                {feature.icon}
              </div>
            </div>
            <CardTitle className="text-lg">{feature.title}</CardTitle>
          </CardHeader>
          <CardContent className="relative">
            <CardDescription className="text-sm leading-relaxed">
              {feature.description}
            </CardDescription>
          </CardContent>
        </Card>
      </motion.div>
    </motion.div>
  );
}

// ── Floating Shapes (CSS background decorations) ──

function FloatingShapes() {
  return (
    <div className="pointer-events-none absolute inset-0 overflow-hidden" aria-hidden="true">
      {/* Large soft glow top-left */}
      <div className="absolute -left-32 -top-32 h-96 w-96 rounded-full bg-amber-500/10 blur-3xl" />
      {/* Medium glow top-right */}
      <div className="absolute -right-24 top-16 h-72 w-72 rounded-full bg-violet-500/10 blur-3xl" />
      {/* Small glow bottom-center */}
      <div className="absolute bottom-0 left-1/2 h-64 w-64 -translate-x-1/2 rounded-full bg-rose-500/8 blur-3xl" />

      {/* Animated floating shapes */}
      <motion.div
        className="absolute left-[10%] top-[20%] h-3 w-3 rounded-full bg-amber-400/30"
        animate={{
          y: [0, -20, 0],
          x: [0, 10, 0],
          opacity: [0.3, 0.6, 0.3],
        }}
        transition={{ duration: 6, repeat: Infinity, ease: 'easeInOut' }}
      />
      <motion.div
        className="absolute right-[15%] top-[15%] h-2 w-2 rounded-full bg-violet-400/30"
        animate={{
          y: [0, -15, 0],
          x: [0, -8, 0],
          opacity: [0.3, 0.5, 0.3],
        }}
        transition={{ duration: 5, repeat: Infinity, ease: 'easeInOut', delay: 1 }}
      />
      <motion.div
        className="absolute bottom-[30%] left-[20%] h-2.5 w-2.5 rounded-full bg-rose-400/20"
        animate={{
          y: [0, 18, 0],
          x: [0, 12, 0],
          opacity: [0.2, 0.5, 0.2],
        }}
        transition={{ duration: 7, repeat: Infinity, ease: 'easeInOut', delay: 2 }}
      />
      <motion.div
        className="absolute right-[25%] bottom-[25%] h-2 w-2 rounded-full bg-emerald-400/20"
        animate={{
          y: [0, -12, 0],
          x: [0, -6, 0],
          opacity: [0.2, 0.4, 0.2],
        }}
        transition={{ duration: 8, repeat: Infinity, ease: 'easeInOut', delay: 0.5 }}
      />
      <motion.div
        className="absolute left-[40%] top-[10%] h-1.5 w-1.5 rounded-full bg-amber-300/25"
        animate={{
          y: [0, -25, 0],
          opacity: [0.25, 0.5, 0.25],
        }}
        transition={{ duration: 9, repeat: Infinity, ease: 'easeInOut', delay: 3 }}
      />
      <motion.div
        className="absolute right-[40%] top-[35%] h-2 w-2 rounded-full bg-violet-300/20"
        animate={{
          y: [0, 14, 0],
          x: [0, -10, 0],
          opacity: [0.2, 0.45, 0.2],
        }}
        transition={{ duration: 6.5, repeat: Infinity, ease: 'easeInOut', delay: 1.5 }}
      />
    </div>
  );
}

// ── Hero Section Component ──

export function HeroSection() {
  const { setView } = useAppStore();

  const handleStartBuilding = () => {
    setView('create');
  };

  const handleViewDemo = () => {
    setView('create');
  };

  return (
    <section className="relative flex min-h-[calc(100vh-4rem)] flex-col items-center justify-center overflow-hidden px-4 py-20 sm:px-6 lg:px-8">
      {/* Background decorations */}
      <FloatingShapes />

      {/* Content */}
      <motion.div
        className="relative z-10 mx-auto max-w-5xl text-center"
        variants={containerVariants}
        initial="hidden"
        animate="visible"
      >
        {/* Badge */}
        <motion.div variants={itemVariants} className="mb-6">
          <span className="inline-flex items-center gap-1.5 rounded-full border border-amber-500/20 bg-amber-500/10 px-4 py-1.5 text-xs font-medium text-amber-700 dark:text-amber-400">
            <Sparkles className="size-3.5" />
            Powered by Gemini AI &amp; SM-2 Algorithm
          </span>
        </motion.div>

        {/* Main heading */}
        <motion.h1
          variants={itemVariants}
          className="mb-6 text-4xl font-extrabold tracking-tight sm:text-5xl md:text-6xl lg:text-7xl"
        >
          Build Your{' '}
          <span className="bg-gradient-to-r from-amber-500 via-rose-500 to-violet-500 bg-clip-text text-transparent">
            Memory Palace
          </span>
        </motion.h1>

        {/* Subheading */}
        <motion.p
          variants={itemVariants}
          className="mx-auto mb-10 max-w-2xl text-base leading-relaxed text-muted-foreground sm:text-lg md:text-xl"
        >
          Transform anything you need to memorize into unforgettable visual
          journeys using the ancient Method of Loci&nbsp;&mdash; supercharged by
          AI.
        </motion.p>

        {/* CTA Buttons */}
        <motion.div
          variants={itemVariants}
          className="flex flex-col items-center justify-center gap-4 sm:flex-row"
        >
          <Button
            size="lg"
            onClick={handleStartBuilding}
            className="group relative h-12 min-w-[180px] gap-2 rounded-xl bg-gradient-to-r from-amber-500 via-rose-500 to-violet-500 px-8 text-base font-semibold text-white shadow-lg shadow-amber-500/25 transition-all duration-300 hover:shadow-xl hover:shadow-amber-500/30"
          >
            Start Building
            <motion.span
              className="inline-block"
              animate={{ x: [0, 4, 0] }}
              transition={{ duration: 1.5, repeat: Infinity, ease: 'easeInOut' }}
            >
              &rarr;
            </motion.span>
          </Button>

          <Button
            variant="outline"
            size="lg"
            onClick={handleViewDemo}
            className="h-12 min-w-[180px] gap-2 rounded-xl border-border/60 px-8 text-base font-medium transition-all duration-300 hover:border-amber-500/40 hover:bg-amber-500/5"
          >
            View Demo
          </Button>
        </motion.div>

        {/* Feature Cards Grid */}
        <motion.div
          variants={itemVariants}
          className="mt-20 grid grid-cols-1 gap-6 sm:grid-cols-2 lg:grid-cols-3"
        >
          {FEATURES.map((feature, index) => (
            <FeatureCard key={feature.title} feature={feature} index={index} />
          ))}
        </motion.div>
      </motion.div>

      {/* Bottom gradient fade */}
      <div className="pointer-events-none absolute inset-x-0 bottom-0 h-32 bg-gradient-to-t from-background to-transparent" />
    </section>
  );
}
