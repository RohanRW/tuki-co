'use client';

import React, { Suspense, useEffect, useRef, useState } from 'react';
import { usePathname, useSearchParams } from 'next/navigation';
import { Loader2 } from 'lucide-react';
import { AnimatePresence, motion } from 'motion/react';

function NavigationProgressInner() {
  const pathname = usePathname();
  const searchParams = useSearchParams();
  const routeKey = `${pathname}?${searchParams.toString()}`;

  const [loading, setLoading] = useState(false);
  const [showPill, setShowPill] = useState(false);
  const pillTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  const safetyTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);

  useEffect(() => {
    setLoading(false);
    setShowPill(false);
    if (pillTimerRef.current) clearTimeout(pillTimerRef.current);
    if (safetyTimerRef.current) clearTimeout(safetyTimerRef.current);
  }, [routeKey]);

  useEffect(() => {
    const handleClick = (e: MouseEvent) => {
      if (e.defaultPrevented || e.button !== 0 || e.metaKey || e.ctrlKey || e.shiftKey || e.altKey) {
        return;
      }
      const anchor = (e.target as HTMLElement | null)?.closest?.('a');
      if (!anchor) return;
      const href = anchor.getAttribute('href');
      if (!href || href.startsWith('#') || href.startsWith('mailto:') || href.startsWith('tel:')) {
        return;
      }
      if (anchor.target && anchor.target !== '_self') return;

      try {
        const nextUrl = new URL(href, window.location.origin);
        if (nextUrl.origin !== window.location.origin) return;
        const currentKey = `${window.location.pathname}${window.location.search}`;
        const targetKey = `${nextUrl.pathname}${nextUrl.search}`;
        if (currentKey === targetKey) return;

        setLoading(true);
        if (pillTimerRef.current) clearTimeout(pillTimerRef.current);
        pillTimerRef.current = setTimeout(() => setShowPill(true), 90);

        if (safetyTimerRef.current) clearTimeout(safetyTimerRef.current);
        safetyTimerRef.current = setTimeout(() => {
          setLoading(false);
          setShowPill(false);
        }, 6000);
      } catch {
        // Ignore malformed hrefs
      }
    };

    document.addEventListener('click', handleClick, true);
    return () => {
      document.removeEventListener('click', handleClick, true);
      if (pillTimerRef.current) clearTimeout(pillTimerRef.current);
      if (safetyTimerRef.current) clearTimeout(safetyTimerRef.current);
    };
  }, []);

  return (
    <>
      <AnimatePresence>
        {loading && (
          <motion.div
            key="top-progress"
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            transition={{ duration: 0.18 }}
            className="pointer-events-none fixed inset-x-0 top-0 z-[70] h-[2.5px] overflow-hidden bg-terracotta/15"
            role="progressbar"
            aria-label="Loading page"
          >
            <motion.div
              initial={{ x: '-100%', width: '45%' }}
              animate={{ x: ['-60%', '140%'] }}
              transition={{ duration: 1.05, repeat: Infinity, ease: 'easeInOut' }}
              className="h-full rounded-full bg-gradient-to-r from-transparent via-terracotta to-terracotta-hover"
            />
          </motion.div>
        )}
      </AnimatePresence>

      <AnimatePresence>
        {showPill && (
          <motion.div
            key="loading-pill"
            initial={{ opacity: 0, y: 10, scale: 0.96 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            exit={{ opacity: 0, y: 6, scale: 0.96 }}
            transition={{ duration: 0.18, ease: 'easeOut' }}
            className="pointer-events-none fixed bottom-5 right-5 z-[65] inline-flex items-center gap-2 rounded-full border border-hairline bg-white px-3.5 py-2 text-xs font-medium text-ink shadow-[0_8px_28px_rgba(38,35,32,0.12)]"
          >
            <Loader2 className="h-3.5 w-3.5 animate-spin text-terracotta" />
            <span>Loading…</span>
          </motion.div>
        )}
      </AnimatePresence>
    </>
  );
}

export function NavigationProgress() {
  return (
    <Suspense fallback={null}>
      <NavigationProgressInner />
    </Suspense>
  );
}
