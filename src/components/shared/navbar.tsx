'use client';

import React, { useState } from 'react';
import { motion } from 'framer-motion';
import { Brain, Menu, Home, Plus, Castle, Clock } from 'lucide-react';
import { Button } from '@/components/ui/button';
import {
  Sheet,
  SheetContent,
  SheetHeader,
  SheetTitle,
  SheetTrigger,
} from '@/components/ui/sheet';
import { useAppStore } from '@/store/use-app-store';
import type { AppView } from '@/types';

// ── Navigation items ──

interface NavItem {
  label: string;
  view: AppView;
  icon: React.ReactNode;
}

const NAV_ITEMS: NavItem[] = [
  { label: 'Home', view: 'landing', icon: <Home className="size-4" /> },
  { label: 'Create', view: 'create', icon: <Plus className="size-4" /> },
  {
    label: 'My Palaces',
    view: 'palaces',
    icon: <Castle className="size-4" />,
  },
  { label: 'Review', view: 'review', icon: <Clock className="size-4" /> },
];

// ── Animated underline for active nav item ──

function ActiveIndicator({ isActive }: { isActive: boolean }) {
  return (
    <motion.span
      className="absolute inset-x-0 -bottom-1 h-0.5 rounded-full bg-gradient-to-r from-amber-500 via-rose-500 to-violet-500"
      initial={false}
      animate={{ scaleX: isActive ? 1 : 0, opacity: isActive ? 1 : 0 }}
      transition={{ type: 'spring', stiffness: 500, damping: 30 }}
    />
  );
}

// ── Desktop Nav Item ──

function DesktopNavItem({
  item,
  isActive,
  onClick,
}: {
  item: NavItem;
  isActive: boolean;
  onClick: () => void;
}) {
  return (
    <button
      onClick={onClick}
      className="group relative px-3 py-2 text-sm font-medium transition-colors hover:text-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2"
    >
      <span
        className={
          isActive
            ? 'text-foreground'
            : 'text-muted-foreground group-hover:text-foreground/80'
        }
      >
        {item.label}
      </span>
      <ActiveIndicator isActive={isActive} />
    </button>
  );
}

// ── Mobile Nav Item ──

function MobileNavItem({
  item,
  isActive,
  onClick,
}: {
  item: NavItem;
  isActive: boolean;
  onClick: () => void;
}) {
  return (
    <button
      onClick={onClick}
      className={`flex w-full items-center gap-3 rounded-lg px-4 py-3 text-left transition-colors ${
        isActive
          ? 'bg-gradient-to-r from-amber-500/10 via-rose-500/10 to-violet-500/10 text-foreground'
          : 'text-muted-foreground hover:bg-accent hover:text-foreground'
      }`}
    >
      <span
        className={`transition-colors ${
          isActive
            ? 'text-amber-500'
            : 'text-muted-foreground group-hover:text-foreground'
        }`}
      >
        {item.icon}
      </span>
      <span className="font-medium">{item.label}</span>
      {isActive && (
        <motion.div
          className="ml-auto h-2 w-2 rounded-full bg-gradient-to-r from-amber-500 to-violet-500"
          layoutId="mobile-active-dot"
          transition={{ type: 'spring', stiffness: 500, damping: 30 }}
        />
      )}
    </button>
  );
}

// ── Navbar Component ──

export function Navbar() {
  const { currentView, setView } = useAppStore();
  const [mobileOpen, setMobileOpen] = useState(false);

  const handleNavClick = (view: AppView) => {
    setView(view);
    setMobileOpen(false);
  };

  return (
    <motion.header
      initial={{ y: -20, opacity: 0 }}
      animate={{ y: 0, opacity: 1 }}
      transition={{ duration: 0.4, ease: 'easeOut' }}
      className="sticky top-0 z-50 w-full border-b border-border/40 bg-background/80 backdrop-blur-xl supports-[backdrop-filter]:bg-background/60"
    >
      <div className="mx-auto flex h-16 max-w-7xl items-center justify-between px-4 sm:px-6 lg:px-8">
        {/* Logo */}
        <button
          onClick={() => handleNavClick('landing')}
          className="flex items-center gap-2.5 transition-opacity hover:opacity-80 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2"
        >
          <div className="flex h-9 w-9 items-center justify-center rounded-lg bg-gradient-to-br from-amber-500 via-rose-500 to-violet-500 shadow-md shadow-amber-500/20">
            <Brain className="size-5 text-white" />
          </div>
          <span className="text-lg font-bold tracking-tight">
            Memory{' '}
            <span className="bg-gradient-to-r from-amber-500 via-rose-500 to-violet-500 bg-clip-text text-transparent">
              Palace
            </span>
          </span>
        </button>

        {/* Desktop Navigation */}
        <nav className="hidden items-center gap-1 md:flex" aria-label="Main navigation">
          {NAV_ITEMS.map((item) => (
            <DesktopNavItem
              key={item.view}
              item={item}
              isActive={currentView === item.view}
              onClick={() => handleNavClick(item.view)}
            />
          ))}
        </nav>

        {/* Mobile Hamburger */}
        <Sheet open={mobileOpen} onOpenChange={setMobileOpen}>
          <SheetTrigger asChild>
            <Button
              variant="ghost"
              size="icon"
              className="md:hidden"
              aria-label="Open navigation menu"
            >
              <Menu className="size-5" />
            </Button>
          </SheetTrigger>
          <SheetContent side="right" className="w-72">
            <SheetHeader>
              <SheetTitle className="flex items-center gap-2.5">
                <div className="flex h-8 w-8 items-center justify-center rounded-lg bg-gradient-to-br from-amber-500 via-rose-500 to-violet-500">
                  <Brain className="size-4 text-white" />
                </div>
                <span className="bg-gradient-to-r from-amber-500 via-rose-500 to-violet-500 bg-clip-text text-transparent">
                  Memory Palace
                </span>
              </SheetTitle>
            </SheetHeader>
            <nav className="mt-4 flex flex-col gap-1 px-2" aria-label="Mobile navigation">
              {NAV_ITEMS.map((item, index) => (
                <motion.div
                  key={item.view}
                  initial={{ x: 40, opacity: 0 }}
                  animate={{ x: 0, opacity: 1 }}
                  transition={{ delay: index * 0.05, duration: 0.25 }}
                >
                  <MobileNavItem
                    item={item}
                    isActive={currentView === item.view}
                    onClick={() => handleNavClick(item.view)}
                  />
                </motion.div>
              ))}
            </nav>
          </SheetContent>
        </Sheet>
      </div>

      {/* Subtle gradient line at the bottom */}
      <div className="absolute inset-x-0 bottom-0 h-px bg-gradient-to-r from-transparent via-amber-500/40 to-transparent" />
    </motion.header>
  );
}
