"use client";

import { createContext, useCallback, useContext, useEffect, useLayoutEffect, useMemo, useState } from "react";
import { usePathname } from "next/navigation";
import { SiteLoadingIndicator } from "@/components/site/SiteLoadingIndicator";
import { usePrefersReducedMotion } from "@/lib/use-prefers-reduced-motion";
import { cn } from "@/lib/utils";

type HomeEntryPhase = "loading" | "dimmed" | "clearing" | "video" | "content";

// Bound the wait for playback separately from the successful intro.
const VIDEO_START_DEADLINE_MS = 1_500;
const BLUE_FADE_MS = 320;
const DARK_FADE_MS = 360;
const VIDEO_ONLY_MS = 1_500;

interface HomeEntrySequenceValue {
  /** Start the intro after the hero video visibly starts playing. */
  revealVideo: () => void;
  skipIntro: () => void;
  /** Hydration-safe route state for server-rendered children of this provider. */
  isHomeRoute: boolean;
  headerVisible: boolean;
  contentVisible: boolean;
}

const HomeEntrySequenceContext = createContext<HomeEntrySequenceValue>({
  revealVideo: () => undefined,
  skipIntro: () => undefined,
  isHomeRoute: false,
  headerVisible: true,
  contentVisible: true,
});

/**
 * Coordinates the home page's first-view hierarchy without changing the
 * positioning of its layers. Other routes remain
 * visible immediately. The video itself owns the signal so a decoded frame,
 * rather than an arbitrary timeout, starts the sequence.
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
  // The shared layout stays mounted between routes. Replay only on a fresh visit to home.
  const [initialBootComplete, setInitialBootComplete] = useState(false);
  const isInitialHomeBoot = isHome && !initialBootComplete;
  const bootContentLocked = sequenceArmed && isInitialHomeBoot;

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
    if (!pathname || isHome || initialBootComplete) return;

    let cancelled = false;
    queueMicrotask(() => {
      if (!cancelled) setInitialBootComplete(true);
    });
    return () => {
      cancelled = true;
    };
  }, [initialBootComplete, isHome, pathname]);

  const skipIntro = useCallback(() => {
    setPhase("content");
    setInitialBootComplete(true);
  }, []);

  const revealVideo = useCallback(() => {
    if (!isInitialHomeBoot) return;
    if (prefersReducedMotion) {
      skipIntro();
      return;
    }
    setPhase((current) => (current === "loading" ? "dimmed" : current));
  }, [isInitialHomeBoot, prefersReducedMotion, skipIntro]);

  useEffect(() => {
    if (!isInitialHomeBoot || !sequenceArmed) return;
    if (prefersReducedMotion) {
      const timer = window.setTimeout(skipIntro, 0);
      return () => window.clearTimeout(timer);
    }
    const stages = {
      loading: [VIDEO_START_DEADLINE_MS, skipIntro],
      dimmed: [BLUE_FADE_MS, () => setPhase("clearing")],
      clearing: [DARK_FADE_MS, () => setPhase("video")],
      video: [VIDEO_ONLY_MS, skipIntro],
    } as const;
    if (phase === "content") return;
    const [duration, advance] = stages[phase];
    const timer = window.setTimeout(advance, duration);
    return () => window.clearTimeout(timer);
  }, [isInitialHomeBoot, sequenceArmed, phase, prefersReducedMotion, skipIntro]);

  const value = useMemo<HomeEntrySequenceValue>(
    () => ({
      revealVideo,
      skipIntro,
      isHomeRoute: sequenceArmed && isHome,
      headerVisible: !bootContentLocked,
      contentVisible: !bootContentLocked,
    }),
    [revealVideo, skipIntro, sequenceArmed, isHome, bootContentLocked],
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
      {bootContentLocked && phase !== "video" && phase !== "content" && <HomeBootOverlay phase={phase} />}
    </HomeEntrySequenceContext.Provider>
  );
}

function HomeBootOverlay({ phase }: { phase: "loading" | "dimmed" | "clearing" }) {
  const loading = phase === "loading";
  return (
    <div
      data-home-intro-phase={phase}
      className={cn(
        "fixed inset-0 z-[100] flex items-center justify-center px-6 transition-opacity ease-ui",
        phase === "clearing" && "opacity-0",
      )}
      style={{ transitionDuration: `${DARK_FADE_MS}ms` }}
      role={loading ? "status" : undefined}
      aria-hidden={!loading || undefined}
    >
      <div className="absolute inset-0 bg-inverse/85" />
      <div
        className={cn("absolute inset-0 bg-brand transition-opacity ease-ui", !loading && "opacity-0")}
        style={{ transitionDuration: `${BLUE_FADE_MS}ms` }}
      />
      <SiteLoadingIndicator loading={loading} />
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
