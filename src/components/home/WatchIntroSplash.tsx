'use client';

import React, { useCallback, useEffect, useRef, useState } from 'react';
import { ChevronUp } from 'lucide-react';
import { LazyDoomsdayWatch } from '@/components/artwork/LazyDoomsdayWatch';
import { setWatchSoundEnabled } from '@/lib/watch-sound';

let introPlayedThisLoad = false;
const HOLD_BEFORE_DROP_MS = 29000;
const FADE_AFTER_DROP_MS = 450;
const UNMOUNT_AFTER_DROP_MS = 1000;
const SCROLL_EXIT_UNMOUNT_MS = 750;
const FALLBACK_MAX_WAIT_MS = 4000;

export function WatchIntroSplash() {
  const [mounted, setMounted] = useState(true);
  const [exiting, setExiting] = useState(false);
  const [fading, setFading] = useState(false);
  const [scrollingUp, setScrollingUp] = useState(false);
  const sequenceStartedRef = useRef(false);
  const dismissedRef = useRef(false);
  const touchStartYRef = useRef<number | null>(null);
  const timersRef = useRef<number[]>([]);

  const clearAllTimers = useCallback(() => {
    for (const id of timersRef.current) {
      window.clearTimeout(id);
    }
    timersRef.current = [];
  }, []);

  const enterMainSite = useCallback(() => {
    if (dismissedRef.current) return;
    dismissedRef.current = true;
    clearAllTimers();
    setScrollingUp(true);
    setFading(true);
    window.scrollTo({ top: 0, behavior: 'auto' });

    const hideTimer = window.setTimeout(() => {
      introPlayedThisLoad = true;
      setMounted(false);
    }, SCROLL_EXIT_UNMOUNT_MS);

    timersRef.current.push(hideTimer);
  }, [clearAllTimers]);

  const startThirtySecondExitSequence = useCallback(() => {
    if (sequenceStartedRef.current || dismissedRef.current) return;
    sequenceStartedRef.current = true;
    clearAllTimers();

    const dropOutTimer = window.setTimeout(() => {
      setExiting(true);
    }, HOLD_BEFORE_DROP_MS);

    const fadeTimer = window.setTimeout(() => {
      setFading(true);
    }, HOLD_BEFORE_DROP_MS + FADE_AFTER_DROP_MS);

    const hideTimer = window.setTimeout(() => {
      introPlayedThisLoad = true;
      setMounted(false);
    }, HOLD_BEFORE_DROP_MS + UNMOUNT_AFTER_DROP_MS);

    timersRef.current.push(dropOutTimer, fadeTimer, hideTimer);
  }, [clearAllTimers]);

  useEffect(() => {
    if (window.location.hash || introPlayedThisLoad) {
      setMounted(false);
      return;
    }

    // Sound starts mandatory on site load while watch drops from top & swings
    setWatchSoundEnabled(true);

    // Allow visitors to scroll or swipe up immediately to lift the intro curtain
    const onWheel = (e: WheelEvent) => {
      if (Math.abs(e.deltaY) > 18) {
        enterMainSite();
      }
    };
    const onTouchStart = (e: TouchEvent) => {
      touchStartYRef.current = e.touches[0]?.clientY ?? null;
    };
    const onTouchMove = (e: TouchEvent) => {
      if (touchStartYRef.current === null) return;
      const currentY = e.touches[0]?.clientY ?? touchStartYRef.current;
      if (touchStartYRef.current - currentY > 36) {
        enterMainSite();
      }
    };
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'ArrowUp' || e.key === 'ArrowDown' || e.key === 'PageDown' || e.key === ' ' || e.key === 'Escape') {
        enterMainSite();
      }
    };

    window.addEventListener('wheel', onWheel, { passive: true });
    window.addEventListener('touchstart', onTouchStart, { passive: true });
    window.addEventListener('touchmove', onTouchMove, { passive: true });
    window.addEventListener('keydown', onKeyDown);

    // Fallback in case the dynamic WebGL chunk stalls briefly on slow connections
    const fallbackTimer = window.setTimeout(() => {
      startThirtySecondExitSequence();
    }, FALLBACK_MAX_WAIT_MS);
    timersRef.current.push(fallbackTimer);

    return () => {
      clearAllTimers();
      window.removeEventListener('wheel', onWheel);
      window.removeEventListener('touchstart', onTouchStart);
      window.removeEventListener('touchmove', onTouchMove);
      window.removeEventListener('keydown', onKeyDown);
    };
  }, [clearAllTimers, enterMainSite, startThirtySecondExitSequence]);

  if (!mounted) return null;

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-label="Ayaschya 27 Countdown Intro"
      className={`fixed inset-0 z-50 flex flex-col items-center justify-center overflow-hidden border-b border-[#22F08C]/45 px-2 py-4 shadow-[0_20px_60px_rgba(0,0,0,0.85)] transition-transform duration-700 ease-[cubic-bezier(0.22,1,0.36,1)] will-change-transform ${
        scrollingUp
          ? 'pointer-events-none -translate-y-full'
          : fading
            ? 'pointer-events-none opacity-0 transition-opacity duration-500'
            : 'translate-y-0 opacity-100'
      }`}
      style={{
        backgroundColor: '#050a08',
        backgroundImage:
          "radial-gradient(ellipse at center, rgba(5, 10, 8, 0.25) 0%, rgba(5, 10, 8, 0.88) 100%), linear-gradient(to bottom, rgba(5, 10, 8, 0.45), rgba(5, 10, 8, 0.78)), url('/asset/storm-bg.jpg')",
        backgroundSize: 'cover',
        backgroundPosition: 'center',
        backgroundRepeat: 'no-repeat',
      }}
    >
      <div className="relative z-10 flex w-full max-w-3xl flex-col items-center">
        <p className="mb-1 font-mono text-[10px] uppercase tracking-[0.24em] text-[#22F08C]/90 sm:text-xs">
          GCETTS // TEXAVISION 2K27
        </p>
        <LazyDoomsdayWatch
          compact
          showSoundToggle={false}
          introDropPhysics
          exiting={exiting}
          onReady={startThirtySecondExitSequence}
        />
      </div>

      <button
        type="button"
        onClick={enterMainSite}
        aria-label="Scroll up to enter main website"
        className="group relative z-10 mt-3 flex flex-col items-center gap-1 rounded-full border border-[#22F08C]/40 bg-[#050a08]/75 px-5 py-2 font-mono text-[10px] uppercase tracking-[0.2em] text-[#e8f5ee] backdrop-blur-sm transition-colors hover:border-[#22F08C] hover:text-[#22F08C] sm:mt-4 sm:text-[11px]"
      >
        <ChevronUp className="h-4 w-4 animate-bounce text-[#22F08C]" aria-hidden="true" />
        <span>Scroll up to enter</span>
      </button>
    </div>
  );
}
