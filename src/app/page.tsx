'use client';

import { AnimatePresence, motion } from 'framer-motion';
import { useAppStore } from '@/store/use-app-store';
import { Navbar } from '@/components/shared/navbar';
import { HeroSection } from '@/components/landing/hero-section';
import CreatePalace from '@/components/create-palace/create-palace';
import MyPalaces from '@/components/my-palaces/my-palaces';
import WalkPalace from '@/components/walk-palace/walk-palace';
import ReviewSession from '@/components/review/review-session';

const pageVariants = {
  initial: { opacity: 0, y: 12 },
  animate: { opacity: 1, y: 0, transition: { duration: 0.35, ease: 'easeOut' } },
  exit: { opacity: 0, y: -8, transition: { duration: 0.2, ease: 'easeIn' } },
};

export default function Home() {
  const currentView = useAppStore((s) => s.currentView);

  return (
    <div className="min-h-screen flex flex-col">
      <Navbar />

      <main className="flex-1">
        <AnimatePresence mode="wait">
          <motion.div
            key={currentView}
            variants={pageVariants}
            initial="initial"
            animate="animate"
            exit="exit"
          >
            {currentView === 'landing' && <HeroSection />}
            {currentView === 'create' && <CreatePalace />}
            {currentView === 'palaces' && <MyPalaces />}
            {currentView === 'walk' && <WalkPalace />}
            {(currentView === 'review' || currentView === 'review-session') && (
              <ReviewSession />
            )}
          </motion.div>
        </AnimatePresence>
      </main>
    </div>
  );
}
