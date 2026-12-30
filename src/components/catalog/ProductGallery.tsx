"use client";

import { useCallback, useEffect, useRef, useState, useSyncExternalStore } from "react";
import { MotionConfig, motion, type PanInfo } from "framer-motion";
import { ChevronLeft, ChevronRight } from "lucide-react";
import { ImageFallback } from "@/components/ui/ImageFallback";
import { cn } from "@/lib/utils";
import { useIsTouchDevice } from "@/lib/use-is-touch-device";
import { ImageLightbox } from "@/components/catalog/ImageLightbox";
import {
  GalleryNeighborWarmup,
  getPreparedImageKey,
  PreparedImageLayers,
  usePreparedImageCarousel,
} from "@/components/ui/PreparedImageCarousel";

interface ProductGalleryProps {
  images: { url: string; fallbackUrl?: string; thumbnailUrl?: string; scale?: number }[];
  alt: string;
  appearance?: "default" | "product";
}

const GALLERY_IMAGE_SIZES = "(max-width: 1023px) 100vw, 50vw";

const SWIPE_THRESHOLD = 50;

interface GalleryNetworkInformation {
  effectiveType?: string;
  saveData?: boolean;
  addEventListener?: (type: "change", listener: () => void) => void;
  removeEventListener?: (type: "change", listener: () => void) => void;
}

function getNetworkInformation(): GalleryNetworkInformation | undefined {
  if (typeof navigator === "undefined") return undefined;
  return (navigator as Navigator & { connection?: GalleryNetworkInformation }).connection;
}

function subscribeToNetworkChanges(onStoreChange: () => void) {
  const connection = getNetworkInformation();
  if (
    !connection ||
    typeof connection.addEventListener !== "function" ||
    typeof connection.removeEventListener !== "function"
  ) {
    return () => undefined;
  }

  connection.addEventListener("change", onStoreChange);
  return () => connection.removeEventListener?.("change", onStoreChange);
}

// Background warmup starts after the first image decodes. Data Saver and 2G
// stay excluded; other connections keep switching between photos instant.
function allowsBackgroundImageWarmup() {
  const connection = getNetworkInformation();
  if (connection?.saveData === true) return false;
  return connection?.effectiveType !== "slow-2g" && connection?.effectiveType !== "2g";
}

function useBackgroundImageWarmupAllowed() {
  return useSyncExternalStore(subscribeToNetworkChanges, allowsBackgroundImageWarmup, () => false);
}

// A single photo needs none of this — no arrows, no dots, just the plain
// static image. The carousel only earns its keep once there's something to
// switch between.
export function ProductGallery({ images, alt, appearance = "default" }: ProductGalleryProps) {
  const carousel = usePreparedImageCarousel(images);
  const [readyFirstImageKey, setReadyFirstImageKey] = useState<string | null>(null);
  const firstImageKey = getPreparedImageKey(images[0], 0);
  const warmupAllowed = useBackgroundImageWarmupAllowed();
  const index = carousel.selectedIndex;
  const hasMultiple = images.length > 1;
  const isTouchDevice = useIsTouchDevice();
  const indicatorScrollRef = useRef<HTMLDivElement>(null);
  const activeIndicatorRef = useRef<HTMLButtonElement>(null);
  const didMountIndicatorsRef = useRef(false);
  const handleImageReady = useCallback((imageIndex: number, imageKey: string) => {
    if (imageIndex === 0) setReadyFirstImageKey(imageKey);
  }, []);
  const [zoomedIndex, setZoomedIndex] = useState<number | null>(null);
  const swipedAtRef = useRef(0);
  const closeZoom = (lastIndex: number) => {
    setZoomedIndex(null);
    if (lastIndex !== index) carousel.select(lastIndex);
  };

  useEffect(() => {
    if (!didMountIndicatorsRef.current) {
      didMountIndicatorsRef.current = true;
      return;
    }
    const container = indicatorScrollRef.current;
    const activeIndicator = activeIndicatorRef.current;
    if (!container || !activeIndicator) return;

    const visibleLeft = container.scrollLeft;
    const visibleRight = visibleLeft + container.clientWidth;
    const indicatorLeft = activeIndicator.offsetLeft;
    const indicatorRight = indicatorLeft + activeIndicator.offsetWidth;
    let nextLeft = visibleLeft;

    if (indicatorLeft < visibleLeft) nextLeft = indicatorLeft;
    else if (indicatorRight > visibleRight) nextLeft = indicatorRight - container.clientWidth;

    if (nextLeft !== visibleLeft) {
      container.scrollTo({ left: nextLeft, behavior: "smooth" });
    }
  }, [index]);

  // drag="x" is used purely for gesture detection, not visual movement:
  // dragConstraints + dragElastic={0} keep the element rigidly in place (no
  // finger-following wobble) — it behaves like pressing the arrow button,
  // just triggered by a swipe instead of a click. Framer Motion still locks
  // onto whichever axis the gesture actually moves in, so a mostly-vertical
  // touch is left alone for the browser's normal page scroll (reinforced by
  // touch-pan-y at the CSS level).
  const handleDragEnd = (_event: MouseEvent | TouchEvent | PointerEvent, info: PanInfo) => {
    if (Math.abs(info.offset.x) > 8) swipedAtRef.current = Date.now();
    if (info.offset.x < -SWIPE_THRESHOLD) {
      carousel.step(1);
    } else if (info.offset.x > SWIPE_THRESHOLD) {
      carousel.step(-1);
    }
  };

  const indicators = hasMultiple && (
    <div
      ref={indicatorScrollRef}
      data-testid="product-gallery-indicator-scroll"
      className={cn(
        "max-w-full overflow-x-auto overscroll-x-contain [scrollbar-width:none]",
        appearance === "product" ? "mt-2 w-full p-1" : "mt-3 w-full"
      )}
    >
      <div className={cn("relative flex w-max items-center", appearance === "product" ? "gap-2" : "mx-auto")}>
        {images.map((image, i) => (
          // The button keeps a real 44px target while the visual dot
          // remains compact. The surrounding w-max row scrolls locally.
          <button
            key={`${image.url}-${i}`}
            ref={i === index ? activeIndicatorRef : undefined}
            type="button"
            onClick={() => carousel.select(i)}
            aria-label={`Показать фото ${i + 1}`}
            aria-current={i === index}
            className={cn(
              "transition-transform duration-fast ease-ui active:scale-90",
              appearance === "product"
                ? cn("relative aspect-4/3 w-18 overflow-hidden rounded-xl border bg-product-surface sm:w-22 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-product-accent", i === index ? "border-product-accent ring-1 ring-product-accent" : "border-product-separator hover:border-product-accent")
                : "grid h-11 w-11 place-items-center"
            )}
          >
            {appearance === "product" ? (
              <ImageFallback src={image.thumbnailUrl || image.url} fallbackSrc={image.fallbackUrl || image.url} alt="" sizes="88px" loading="lazy" unoptimized />
            ) : (
              <span className={cn(
                "block h-2 w-6 rounded-full transition-[scale,background-color] duration-fast ease-ui",
                i === index ? "scale-x-100 bg-primary" : "scale-x-[0.333] bg-border hover:bg-primary-soft"
              )} />
            )}
          </button>
        ))}
      </div>
    </div>
  );

  return (
    <div>
      {/* Локальная замена снятой глобальной MotionPreferences: reduced-motion
          поддерживается там, где framer-motion действительно используется, без
          обёртки на весь публичный layout. MotionConfig не добавляет DOM. */}
      <MotionConfig reducedMotion="user">
        <div className={cn("relative", appearance === "product" && "ml-[22px] mr-3 sm:mr-0")}>
          <motion.div
            className={cn(
              "relative aspect-4/3 w-full touch-pan-y overflow-hidden",
              appearance === "product" ? "rounded-2xl border border-product-separator bg-product-surface" : "rounded-xl border border-border bg-muted/40"
            )}
            drag={hasMultiple && isTouchDevice ? "x" : false}
            dragConstraints={{ left: 0, right: 0 }}
            dragElastic={0}
            onDragEnd={handleDragEnd}
          >
            <PreparedImageLayers
              images={images}
              alt={alt}
              sizes={GALLERY_IMAGE_SIZES}
              unoptimized
              layerClassName="absolute inset-0"
              imageClassName={appearance === "product" ? "p-0" : "p-6"}
              loading="lazy"
              initialImageLoading="eager"
              initialImageFetchPriority="high"
              onImageReady={handleImageReady}
              carousel={carousel}
            />

            <button
              type="button"
              onClick={() => {
                if (Date.now() - swipedAtRef.current < 400) return;
                setZoomedIndex(index);
              }}
              aria-label="Увеличить фото"
              className="absolute inset-0 z-[5] cursor-zoom-in focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary focus-visible:ring-inset"
            />

            {hasMultiple && readyFirstImageKey === firstImageKey && warmupAllowed
              && images.slice(1).map((image, offset) => image.url && (
                <GalleryNeighborWarmup
                  key={`${image.url}-${offset + 1}`}
                  url={image.url}
                  sizes={GALLERY_IMAGE_SIZES}
                  unoptimized
                />
              ))}
          </motion.div>

          {hasMultiple && (
            <>
              <button
                type="button"
                onClick={() => carousel.step(-1)}
                aria-label="Предыдущее фото"
                className={cn(
                  "absolute top-1/2 z-10 flex h-11 w-11 -translate-y-1/2 items-center justify-center rounded-full text-primary-foreground shadow-sm transition-[background-color,scale] duration-fast ease-ui hover:bg-primary-hover active:scale-90 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary focus-visible:ring-offset-2",
                  appearance === "product" ? "left-1.5 bg-product-accent sm:-left-[22px]" : "left-3 bg-primary"
                )}
              >
                <ChevronLeft aria-hidden="true" className="h-5 w-5" />
              </button>
              <button
                type="button"
                onClick={() => carousel.step(1)}
                aria-label="Следующее фото"
                className={cn(
                  "absolute top-1/2 z-10 flex h-11 w-11 -translate-y-1/2 items-center justify-center rounded-full text-primary-foreground shadow-sm transition-[background-color,scale] duration-fast ease-ui hover:bg-primary-hover active:scale-90 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary focus-visible:ring-offset-2",
                  appearance === "product" ? "right-1.5 bg-product-accent sm:-right-[22px]" : "right-3 bg-primary"
                )}
              >
                <ChevronRight aria-hidden="true" className="h-5 w-5" />
              </button>
            </>
          )}

        </div>
      </MotionConfig>

      {indicators}
      {zoomedIndex !== null && <ImageLightbox images={images} startIndex={zoomedIndex} alt={alt} onClose={closeZoom} />}
    </div>
  );
}
