import { SiteLoadingIndicator } from "@/components/site/SiteLoadingIndicator";

export default function PublicLoading() {
  return (
    // loading.tsx replaces the route content while the shared footer stays
    // mounted. Reserve one viewport in normal flow so the footer starts below
    // the visible area and cannot jump when a long catalog page streams in.
    <div className="min-h-[calc(100svh-4rem)]">
      <div className="fixed inset-0 z-[100] flex min-h-dvh items-center justify-center bg-brand px-6" role="status">
        <SiteLoadingIndicator />
        <span className="sr-only">Загрузка сайта</span>
      </div>
    </div>
  );
}
