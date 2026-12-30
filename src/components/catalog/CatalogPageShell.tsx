import type { ReactNode } from "react";
import { BackButton } from "@/components/ui/BackButton";
import { Breadcrumb, type BreadcrumbItem } from "@/components/ui/Breadcrumb";
import { Container } from "@/components/ui/Container";
import { StructuredData } from "@/components/seo/StructuredData";
import { buildBreadcrumbStructuredData } from "@/lib/breadcrumb-structured-data";

interface CatalogPageShellProps {
  items?: BreadcrumbItem[];
  canonicalPath?: string;
  children: ReactNode;
  appearance?: "default" | "product";
}

/**
 * Shared catalog framing. It deliberately belongs to each leaf page instead
 * of a parent App Router layout: parent layouts are cached during navigation
 * and cannot reliably see changing child segments such as brand or product.
 */
export function CatalogPageShell({ items = [], canonicalPath, children, appearance = "default" }: CatalogPageShellProps) {
  const isProduct = appearance === "product";
  const breadcrumbs = isProduct && items.length ? [{ label: "Каталог", href: "/catalog" }, ...items] : items;
  const content = (
    <Container className="pt-6 pb-16 sm:pt-8 sm:pb-20 lg:pt-10 lg:pb-24">
      {breadcrumbs.length > 0 ? (
        <div className="flex flex-wrap items-center gap-x-4 gap-y-2">
          {!isProduct && <><BackButton /><span className="h-4 w-px bg-border" aria-hidden="true" /></>}
          <Breadcrumb items={breadcrumbs} appearance={isProduct ? "compact" : "default"} />
        </div>
      ) : (
        <BackButton fallbackHref="/" />
      )}
      <div className={isProduct ? "mt-5 sm:mt-7" : "mt-8 sm:mt-14"}>{children}</div>
    </Container>
  );

  return (
    <>
      {canonicalPath && breadcrumbs.length > 0 ? (
        <StructuredData data={buildBreadcrumbStructuredData(breadcrumbs, canonicalPath)} />
      ) : null}
      {isProduct ? (
        <div className="@container bg-product-surface text-product-ink">{content}</div>
      ) : content}
    </>
  );
}
