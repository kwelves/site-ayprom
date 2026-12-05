import Image from "next/image";

export function SiteLoadingIndicator({ loading = true }: { loading?: boolean }) {
  return (
    <div className="relative grid aspect-square w-full max-w-[16.5rem] place-items-center">
      <Image
        src="/brand/ayprom-logo-white.svg"
        alt="AYPROM"
        width={378}
        height={90}
        preload
        unoptimized
        className="h-auto w-[87.27%]"
      />
      <div
        className={`absolute inset-0 transition-opacity duration-fast ease-ui ${loading ? "opacity-100" : "opacity-0"}`}
        role="progressbar"
        aria-label="Загрузка сайта"
        aria-hidden={!loading || undefined}
      >
        <div className="absolute inset-0 rounded-full border-2 border-primary-foreground/30" />
        <div className="absolute inset-0 animate-spin rounded-full border-2 border-transparent border-t-primary-foreground motion-reduce:animate-none" />
      </div>
    </div>
  );
}
