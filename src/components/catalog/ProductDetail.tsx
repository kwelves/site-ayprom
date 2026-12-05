import Link from "next/link";
import { HoverBorderGrid } from "@/components/motion/HoverBorderGrid";
import { ProductGallery } from "@/components/catalog/ProductGallery";
import { ProductCard } from "@/components/catalog/ProductCard";
import { PtoNameplateGuide } from "@/components/catalog/PtoNameplateGuide";
import { CARD_GRID_GAP_CLASSNAME } from "@/lib/card-system";
import { cn } from "@/lib/utils";
import { getProducts } from "@/lib/queries/products";
import { getCategoryBrandSlugs } from "@/lib/queries/category-brands";
import { getDirectProductCategorySlugs } from "@/lib/queries/categories";
import { getVehicleTypes } from "@/lib/queries/vehicle-types";
import { getBrands } from "@/lib/queries/brands";
import { getProductHref } from "@/lib/product-href";
import { preloadGalleryImages } from "@/lib/preload-gallery-images";
import { getSiteUrl } from "@/lib/site-url";
import { WHATSAPP_HREF } from "@/lib/whatsapp";
import { defaultProductDetailVisibility } from "@/lib/product-detail-visibility";
import type { ProductAvailability } from "@/lib/admin/product-availability";
import type { Brand, Product, VehicleType } from "@/types/catalog";

const availabilityDetails = {
  in_stock: { label: "В наличии", tone: "bg-success-surface text-success" },
  out_of_stock: { label: "Нет в наличии", tone: "bg-danger-surface text-danger" },
  unclear: { label: "Наличие уточняйте", tone: "bg-warning-surface text-warning" },
} satisfies Record<ProductAvailability, { label: string; tone: string }>;

function VehicleTypesSection({ vehicleTypes }: { vehicleTypes: VehicleType[] }) {
  if (!vehicleTypes.length) return null;

  return (
    <section className="vehicle-showcase-surface rounded-2xl p-4 sm:p-5" aria-labelledby="product-vehicle-types-title">
      <h2 id="product-vehicle-types-title" className="text-lg font-semibold text-inverse-foreground">Тип спецтехники</h2>
      <ul className="mt-3 flex flex-wrap gap-2">
        {vehicleTypes.map(({ slug, name }) => (
          <li key={slug} className="max-w-full">
            <Link
              href={`/catalog/vehicle-type/${slug}`}
              className="inline-flex min-h-10 items-center rounded-full border border-inverse-foreground/20 bg-inverse-foreground/10 px-3 py-1.5 text-sm font-semibold text-inverse-foreground hover:bg-inverse-foreground/20 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-inverse-foreground [overflow-wrap:anywhere]"
            >
              {name}
            </Link>
          </li>
        ))}
      </ul>
    </section>
  );
}

function CompatibleBrandsSection({ brands }: { brands: Brand[] }) {
  if (!brands.length) return null;

  return (
    <section className="px-4 sm:px-5" aria-labelledby="product-compatible-brands-title">
      <h2 id="product-compatible-brands-title" className="text-lg font-semibold text-product-ink">Совместимые бренды</h2>
      <ul className="mt-3 flex flex-wrap gap-2">
        {brands.map(({ slug, name, logo, logoScale }) => (
          <li key={slug} className="max-w-full">
            <Link
              href={`/catalog/brand/${slug}`}
              className="inline-flex min-h-11 max-w-full items-center gap-2 rounded-xl border border-product-separator bg-product-row px-3 py-2 text-sm font-semibold text-product-ink hover:border-product-accent/40 hover:bg-surface-strong focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-product-accent"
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
                    className="h-full w-full object-contain p-px"
                    style={logoScale ? { transform: `scale(${logoScale})` } : undefined}
                  />
                </span>
              )}
              <span className="[overflow-wrap:anywhere]">{name}</span>
            </Link>
          </li>
        ))}
      </ul>
    </section>
  );
}

export async function ProductDetail({ product, canonicalPath }: { product: Product; canonicalPath: string }) {
  const visibility = product.detailVisibility ?? defaultProductDetailVisibility;
  const relatedFilter = product.subcategory
    ? { categorySlug: product.category, subcategorySlug: product.subcategory }
    : { categorySlug: product.category, brandSlug: product.compatibleBrands[0] };
  const [relatedPage, categoryBrandSlugs, directProductCategorySlugs, allVehicleTypes, allBrands] = await Promise.all([
    getProducts({ ...relatedFilter, pageSize: 5 }),
    getCategoryBrandSlugs(),
    getDirectProductCategorySlugs(),
    product.vehicleTypes.length ? getVehicleTypes() : [],
    visibility.show_brands && product.compatibleBrands.length ? getBrands() : [],
  ]);
  const vehicleTypes = allVehicleTypes.filter(({ slug }) => product.vehicleTypes.includes(slug));
  const brands = allBrands.filter(({ slug }) => product.compatibleBrands.includes(slug));
  const relatedProducts = relatedPage.items.filter((item) => item.slug !== product.slug).slice(0, 4);
  preloadGalleryImages(product.images);
  const characteristics = product.characteristics?.filter(({ attribute, value }) => attribute.trim() && value.trim()) ?? [];
  const article = visibility.show_article ? product.article?.trim() : undefined;
  const status = visibility.show_availability ? availabilityDetails[product.availability ?? "unclear"] : undefined;
  const shortDescription = product.shortDescription.trim();
  const description = product.description?.trim();
  const productUrl = new URL(canonicalPath, getSiteUrl()).href;
  const orderMessage = `Здравствуйте! Интересует ${product.name} (${productUrl})`;
  const helpMessage = `Здравствуйте! Помогите подобрать гидравлику под мою технику. Смотрю: ${product.name}`;
  const buttonClass = "inline-flex min-h-11 items-center justify-center rounded-xl border border-product-accent px-4 py-2 text-center text-sm font-semibold focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-product-accent";

  return (
    <>
      <div className="grid items-start gap-6 lg:grid-cols-2 lg:gap-10 xl:gap-12">
        <ProductGallery images={product.images} alt={product.name} appearance="product" />
        <div className="min-w-0">
          <h1 className="max-w-[24ch] text-balance text-3xl font-bold tracking-tight text-product-ink sm:text-4xl xl:text-5xl">{product.name}</h1>
          {(status || article) && (
            <div className="mt-4 flex flex-wrap items-center gap-x-3 gap-y-2 text-sm">
              {status && (
                <span className={cn("inline-flex items-center gap-2 rounded-full px-2.5 py-1 font-semibold", status.tone)}>
                  <span className="size-1.5 rounded-full bg-current" aria-hidden="true" />
                  {status.label}
                </span>
              )}
              {status && article && <span className="h-3 w-px bg-product-separator" aria-hidden="true" />}
              {article && <span className="text-product-secondary">Арт: {article}</span>}
            </div>
          )}
          {shortDescription && <p className="mt-4 text-product-secondary">{shortDescription}</p>}
          <div className="mt-5">
            <div className="grid gap-2 sm:flex sm:flex-wrap">
              <a className={cn(buttonClass, "bg-product-accent text-inverse-foreground hover:bg-product-accent/90")} href={WHATSAPP_HREF + "?text=" + encodeURIComponent(orderMessage)} target="_blank" rel="noopener noreferrer">
                {product.availability === "out_of_stock" ? "Уточнить сроки поставки" : "Узнать цену / Заказать"}
              </a>
              <a className={cn(buttonClass, "text-product-accent hover:bg-product-accent/5")} href={WHATSAPP_HREF + "?text=" + encodeURIComponent(helpMessage)} target="_blank" rel="noopener noreferrer">
                Подобрать под мою технику
              </a>
            </div>
            <p className="mt-2 text-xs text-product-secondary sm:text-sm">Отправка по Кыргызстану, Казахстану, СНГ и всему миру</p>
          </div>
          {characteristics.length > 0 && (
            <section className="mt-6" aria-labelledby="product-specs-title">
              <h2 id="product-specs-title" className="mb-2 text-lg font-semibold text-product-ink">Основные характеристики</h2>
              <div className="overflow-hidden rounded-xl border border-product-separator">
                <table className="w-full text-left text-sm leading-snug" aria-labelledby="product-specs-title">
                  <tbody>
                    {characteristics.map(({ attribute, value }, index) => (
                      <tr key={attribute + "-" + index} className="odd:bg-product-row/60">
                        <th scope="row" className="w-3/5 px-3 py-2.5 font-medium text-product-secondary">{attribute}</th>
                        <td className="px-3 py-2.5 font-semibold break-words text-product-ink tabular-nums">{value}</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </section>
          )}
        </div>
      </div>

      {(vehicleTypes.length > 0 || brands.length > 0) && (
        <div className="mt-8 space-y-6">
          <VehicleTypesSection vehicleTypes={vehicleTypes} />
          <CompatibleBrandsSection brands={brands} />
        </div>
      )}

      {description && (
        <section className="mt-7 rounded-2xl border border-product-separator p-4 sm:p-5" aria-labelledby="product-description-title">
          <h2 id="product-description-title" className="text-xl font-semibold text-product-ink">Описание</h2>
          <p className="mt-3 whitespace-pre-wrap text-product-secondary [overflow-wrap:anywhere]">{description}</p>
        </section>
      )}

      {product.category === "pto" && <PtoNameplateGuide />}

      {relatedProducts.length > 0 && (
        <section className="mt-10 sm:mt-12" aria-labelledby="related-products-title">
          <h2 id="related-products-title" className="text-xl font-semibold text-product-ink">Похожие товары</h2>
          <HoverBorderGrid className="mt-6">
            <div className={cn("grid grid-cols-2 md:grid-cols-3 lg:grid-cols-4", CARD_GRID_GAP_CLASSNAME)}>
              {relatedProducts.map((relatedProduct) => (
                <ProductCard
                  key={relatedProduct.slug}
                  product={relatedProduct}
                  href={getProductHref(relatedProduct, categoryBrandSlugs, directProductCategorySlugs)}
                  variant="product-detail"
                  deferImageLoading
                />
              ))}
            </div>
          </HoverBorderGrid>
        </section>
      )}
    </>
  );
}
