"use client";

import { createContext, useCallback, useContext, useLayoutEffect, useMemo, useRef, useState } from "react";
import { usePathname } from "next/navigation";
import { SiteLoadingIndicator } from "@/components/site/SiteLoadingIndicator";
import { usePrefersReducedMotion } from "@/lib/use-prefers-reduced-motion";
import { cn } from "@/lib/utils";

type HomeEntryPhase = "loading" | "ring-exit" | "video-entry" | "dimmed" | "clearing" | "video" | "content";
type OverlayPhase = Exclude<HomeEntryPhase, "video" | "content">;

const RING_FILL_MS = 1_500;
const INTRO_TRANSITION_MS = 300;
const DIMMED_VIDEO_MS = 700;
const VIDEO_ONLY_MS = 800;

interface HomeEntrySequenceValue {
  reportVideoPlaying: () => void;
  reportVideoError: () => void;
  /** Hydration-safe route state for server-rendered children of this provider. */
  isHomeRoute: boolean;
  headerVisible: boolean;
  contentVisible: boolean;
}

const HomeEntrySequenceContext = createContext<HomeEntrySequenceValue>({
  reportVideoPlaying: () => undefined,
  reportVideoError: () => undefined,
  isHomeRoute: false,
  headerVisible: true,
  contentVisible: true,
});

/**
 * Coordinates the home page's first-view hierarchy without changing the
 * positioning of its layers. Other routes remain
 * visible immediately. The video confirms playback before the blue screen exits.
 */
export function HomeEntrySequence({ children }: { children: React.ReactNode }) {
  const pathname = usePathname();
  const isHome = pathname === "/";
  const prefersReducedMotion = usePrefersReducedMotion();
  // Server Components passed into this Client Component are rendered as
  // slots, so on the server their context consumers see the defaults above.
  // Keep the provider's first client render on those same values, then arm
  // route-specific state before paint while the opaque boot overlay is up.
  const [sequenceArmed, setSequenceArmed] = useState(false);
  const [phase, setPhase] = useState<HomeEntryPhase>("loading");
  const videoPlaying = useRef(false);
  // The shared layout stays mounted between routes. Replay only on a fresh visit to home.
  const bootContentLocked = sequenceArmed && isHome && phase !== "content";

  useLayoutEffect(() => {
    if (!bootContentLocked) return;

    const root = document.documentElement;
    const previousOverflow = root.style.overflow;
    root.style.overflow = "hidden";

    return () => {
      root.style.overflow = previousOverflow;
    };
  }, [bootContentLocked]);

  useLayoutEffect(() => {
    let cancelled = false;
    queueMicrotask(() => {
      if (!cancelled) setSequenceArmed(true);
    });
    return () => {
      cancelled = true;
    };
  }, []);

  useLayoutEffect(() => {
    // Mark the lifecycle guard before the next paint after leaving home. A
    // microtask keeps the update out of the effect's synchronous body while
    // still completing before a new user navigation can render `/` again.
    if (!pathname || isHome) return;

    let cancelled = false;
    queueMicrotask(() => {
      if (!cancelled) setPhase("content");
    });
    return () => {
      cancelled = true;
    };
  }, [isHome, pathname]);

  const reportVideoPlaying = useCallback(() => {
    videoPlaying.current = true;
  }, []);

  const reportVideoError = useCallback(() => {
    videoPlaying.current = false;
    setPhase((current) => (current === "loading" || current === "ring-exit" ? current : "content"));
  }, []);

  useLayoutEffect(() => {
    if (!bootContentLocked) return;
    if (prefersReducedMotion) {
      const timer = window.setTimeout(() => setPhase("content"), 0);
      return () => window.clearTimeout(timer);
    }
    const stages = {
      loading: [RING_FILL_MS, "ring-exit"],
      "ring-exit": [INTRO_TRANSITION_MS, "video-entry"],
      "video-entry": [INTRO_TRANSITION_MS, "dimmed"],
      dimmed: [DIMMED_VIDEO_MS, "clearing"],
      clearing: [INTRO_TRANSITION_MS, "video"],
      video: [VIDEO_ONLY_MS, "content"],
    } as const;
    const [duration, nextPhase] = stages[phase];
    const timer = window.setTimeout(() => {
      // If playback is unavailable, open the page after the ring finishes.
      setPhase(nextPhase === "video-entry" && !videoPlaying.current ? "content" : nextPhase);
    }, duration);
    return () => window.clearTimeout(timer);
  }, [bootContentLocked, phase, prefersReducedMotion]);

  const value = useMemo<HomeEntrySequenceValue>(
    () => ({
      reportVideoPlaying,
      reportVideoError,
      isHomeRoute: sequenceArmed && isHome,
      headerVisible: !bootContentLocked,
      contentVisible: !bootContentLocked,
    }),
    [reportVideoPlaying, reportVideoError, sequenceArmed, isHome, bootContentLocked],
  );

  return (
    <HomeEntrySequenceContext.Provider value={value}>
      <a
        href="#main-content"
        aria-hidden={bootContentLocked || undefined}
        inert={bootContentLocked}
        className="fixed left-3 top-3 z-[100] -translate-y-24 rounded-md bg-primary px-4 py-2 text-sm font-semibold text-primary-foreground shadow-lg transition-transform focus-visible:translate-y-0"
      >
        Перейти к содержимому
      </a>
      <div
        data-home-entry-content
        aria-hidden={bootContentLocked || undefined}
        inert={bootContentLocked}
        className="contents"
      >
        {children}
      </div>
      {bootContentLocked && phase !== "video" && <HomeBootOverlay phase={phase} />}
    </HomeEntrySequenceContext.Provider>
  );
}

function HomeBootOverlay({ phase }: { phase: OverlayPhase }) {
  const loading = phase === "loading";
  const blueVisible = loading || phase === "ring-exit";
  return (
    <div
      data-home-intro-phase={phase}
      className={cn(
        "fixed inset-0 z-[100] flex items-center justify-center px-6 transition-opacity ease-ui",
        phase === "clearing" && "opacity-0",
      )}
      style={{ transitionDuration: `${INTRO_TRANSITION_MS}ms` }}
      role={loading ? "status" : undefined}
      aria-hidden={!loading || undefined}
    >
      <div className="absolute inset-0 bg-inverse/85" />
      <div
        className={cn("absolute inset-0 bg-brand transition-opacity ease-ui", !blueVisible && "opacity-0")}
        style={{ transitionDuration: `${INTRO_TRANSITION_MS}ms` }}
      />
      <SiteLoadingIndicator
        loading={loading}
        enlarged={!blueVisible}
        fillDurationMs={RING_FILL_MS}
        transitionMs={INTRO_TRANSITION_MS}
      />
    </div>
  );
}

export function useHomeEntrySequence() {
  return useContext(HomeEntrySequenceContext);
}

/** Keeps below-the-fold home content mounted while the intro runs. */
export function HomeEntryContent({ children, className }: { children: React.ReactNode; className?: string }) {
  const { contentVisible } = useHomeEntrySequence();

  return (
    <div
      aria-hidden={!contentVisible}
      inert={!contentVisible}
      className={cn(
        "transition-[opacity,translate] duration-reveal ease-ui",
        contentVisible ? "translate-y-0 opacity-100" : "pointer-events-none translate-y-2 opacity-0",
        className,
      )}
    >
      {children}
    </div>
  );
}
