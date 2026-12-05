import Image from "next/image";

interface SiteLoadingIndicatorProps {
  loading?: boolean;
  enlarged?: boolean;
  fillDurationMs?: number;
  transitionMs?: number;
}

export function SiteLoadingIndicator({
  loading = true,
  enlarged = false,
  fillDurationMs,
  transitionMs,
}: SiteLoadingIndicatorProps) {
  return (
    <div className="relative grid aspect-square w-full max-w-[16.5rem] place-items-center">
      <Image
        src="/brand/ayprom-logo-white.svg"
        alt="AYPROM"
        width={378}
        height={90}
        preload
        unoptimized
        className={`h-auto w-[87.27%] transition-transform ease-ui ${enlarged ? "scale-130" : ""}`}
        style={{ transitionDuration: transitionMs === undefined ? undefined : `${transitionMs}ms` }}
      />
      <div
        className={`absolute inset-0 text-primary-foreground transition-opacity ease-ui ${loading ? "opacity-100" : "opacity-0"}`}
        style={{ transitionDuration: transitionMs === undefined ? undefined : `${transitionMs}ms` }}
        role="progressbar"
        aria-label="Загрузка сайта"
        aria-hidden={!loading || undefined}
      >
        <svg aria-hidden="true" viewBox="0 0 100 100" className="size-full -rotate-90" fill="none" stroke="currentColor" strokeWidth="2.25">
          <circle cx="50" cy="50" r="47.5" opacity="0.3" />
          <circle
            cx="50"
            cy="50"
            r="47.5"
            pathLength="100"
            strokeLinecap="round"
            strokeDasharray={fillDurationMs === undefined ? "24 76" : "100 100"}
            className={fillDurationMs === undefined ? "origin-center motion-safe:animate-spin" : "motion-safe:animate-site-loading-fill"}
            style={{ animationDuration: fillDurationMs === undefined ? undefined : `${fillDurationMs}ms` }}
          />
        </svg>
      </div>
    </div>
  );
}
