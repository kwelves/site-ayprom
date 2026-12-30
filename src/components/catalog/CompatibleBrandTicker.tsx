"use client";

import { useEffect, useRef, useState, type CSSProperties } from "react";
import Link from "next/link";
import { Pause, Play } from "lucide-react";
import type { Brand } from "@/types/catalog";

function BrandLinks({
  brands,
  copy = false,
  onInteract,
  onRelease,
}: {
  brands: Brand[];
  copy?: boolean;
  onInteract: () => void;
  onRelease: () => void;
}) {
  return brands.map(({ slug, name, logo, logoScale }) => (
    <li key={slug}>
      <Link
        href={`/catalog/brand/${slug}`}
        prefetch={false}
        tabIndex={copy ? -1 : undefined}
        className="product-brand-chip inline-flex min-h-11 items-center gap-2 whitespace-nowrap rounded-xl border border-product-separator bg-product-row px-3 py-2 text-sm font-semibold text-product-ink focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-product-accent"
        onPointerEnter={onInteract}
        onPointerLeave={onRelease}
        onPointerDown={onInteract}
        onPointerUp={(event) => {
          if (event.pointerType !== "mouse") onRelease();
        }}
        onPointerCancel={onRelease}
      >
        {logo && (
          <span className="grid h-5 w-7 shrink-0 place-items-center overflow-hidden" aria-hidden="true">
            {/* eslint-disable-next-line @next/next/no-img-element -- use the original brand logos, including SVGs */}
            <img
              src={logo}
              alt=""
              width={28}
              height={20}
              loading="lazy"
              decoding="async"
              className="product-brand-chip-logo h-full w-full object-contain p-px"
              style={logoScale ? { transform: `scale(${logoScale})` } : undefined}
            />
          </span>
        )}
        {name}
      </Link>
    </li>
  ));
}

const rowClass = "flex shrink-0 items-center gap-2 px-1 py-2";
const returnDuration = 200;

export function CompatibleBrandTicker({ brands }: { brands: Brand[] }) {
  const viewportRef = useRef<HTMLDivElement>(null);
  const listRef = useRef<HTMLUListElement>(null);
  const resumeTimer = useRef<ReturnType<typeof setTimeout> | undefined>(undefined);
  const [loop, setLoop] = useState({ copies: 0, distance: 0 });
  const [stopped, setStopped] = useState(false);
  const [interacting, setInteracting] = useState(false);
  const canAnimate = loop.copies > 0;
  const controlLabel = stopped ? "Запустить бегущую строку" : "Остановить бегущую строку";

  useEffect(() => {
    const viewport = viewportRef.current;
    const list = listRef.current;
    if (!viewport || !list || brands.length < 2 || typeof ResizeObserver === "undefined") return;

    const observer = new ResizeObserver(() => {
      const distance = list.getBoundingClientRect().width;
      if (!distance) return;

      const copies = Math.ceil(viewport.clientWidth / distance);
      setLoop((previous) => previous.copies === copies && previous.distance === distance ? previous : { copies, distance });
    });
    observer.observe(viewport);
    observer.observe(list);
    return () => observer.disconnect();
  }, [brands.length]);

  useEffect(() => () => clearTimeout(resumeTimer.current), []);

  function pauseForInteraction() {
    clearTimeout(resumeTimer.current);
    setInteracting(true);
  }

  function resumeAfterInteraction() {
    clearTimeout(resumeTimer.current);
    resumeTimer.current = setTimeout(() => setInteracting(false), returnDuration);
  }

  return (
    <section className="min-w-0" aria-labelledby="product-compatible-brands-title">
      <div className="flex min-h-11 items-center gap-3">
        <h2 id="product-compatible-brands-title" className="text-lg font-semibold text-product-ink">Совместимые бренды</h2>
        {canAnimate && (
          <button
            type="button"
            className="grid size-11 shrink-0 place-items-center rounded-lg text-product-secondary hover:bg-product-row focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-product-accent motion-reduce:hidden"
            aria-label={controlLabel}
            aria-controls="product-brand-strip"
            title={controlLabel}
            onClick={() => setStopped(!stopped)}
          >
            {stopped ? <Play className="size-4" aria-hidden="true" /> : <Pause className="size-4" aria-hidden="true" />}
          </button>
        )}
      </div>
      <div
        id="product-brand-strip"
        ref={viewportRef}
        className="product-full-width product-brand-strip mt-1"
        data-animated={canAnimate && !stopped}
        data-interacting={interacting}
      >
        <div
          className="product-brand-strip-track flex w-max"
          style={{
            "--brand-strip-distance": `-${loop.distance}px`,
            "--brand-strip-duration": `${Math.max(8, loop.distance / 32)}s`,
          } as CSSProperties}
        >
          <ul ref={listRef} className={rowClass}>
            <BrandLinks brands={brands} onInteract={pauseForInteraction} onRelease={resumeAfterInteraction} />
          </ul>
          {Array.from({ length: loop.copies }, (_, index) => (
            <ul key={index} className={`product-brand-strip-copy ${rowClass}`} aria-hidden="true">
              <BrandLinks brands={brands} copy onInteract={pauseForInteraction} onRelease={resumeAfterInteraction} />
            </ul>
          ))}
        </div>
      </div>
    </section>
  );
}
