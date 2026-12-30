import { getSiteUrl } from "@/lib/site-url";
import type { Product } from "@/types/catalog";

interface ProductStructuredDataOptions {
  canonicalPath: string;
  /** Артикул уходит в разметку только если он показан на странице. */
  showArticle?: boolean;
}

function absolute(path: string): string {
  return new URL(path, `${getSiteUrl()}/`).href;
}

function clean(text: string | undefined): string | undefined {
  const value = text?.replace(/\s+/g, " ").trim();
  return value || undefined;
}

/**
 * Разметка schema.org/Product для карточки товара.
 *
 * Блока `offers` нет намеренно: на сайте нет цен и онлайн-заказа (фиксированное
 * ограничение проекта), а Google требует у предложения цену. Выдуманная цена
 * или «0» хуже, чем отсутствие предложения. Всё, что есть в разметке, видно
 * и на самой странице: название, описание, артикул, фото и характеристики.
 */
export function buildProductStructuredData(
  product: Product,
  { canonicalPath, showArticle = true }: ProductStructuredDataOptions,
): Record<string, unknown> {
  const description = clean(product.metaDescription) ?? clean(product.description) ?? clean(product.shortDescription);
  const article = showArticle ? clean(product.article) : undefined;
  const images = product.images.map(({ url }) => absolute(url));
  const properties = (product.characteristics ?? [])
    .map(({ attribute, value }) => ({ name: clean(attribute), value: clean(value) }))
    .filter((item): item is { name: string; value: string } => Boolean(item.name && item.value))
    .map(({ name, value }) => ({ "@type": "PropertyValue", name, value }));

  return {
    "@context": "https://schema.org",
    "@type": "Product",
    "@id": `${absolute(canonicalPath)}#product`,
    url: absolute(canonicalPath),
    name: product.name,
    ...(description ? { description } : {}),
    ...(article ? { sku: article, mpn: article } : {}),
    ...(images.length ? { image: images } : {}),
    ...(properties.length ? { additionalProperty: properties } : {}),
  };
}
