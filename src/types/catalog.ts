import type { ComponentType, SVGProps } from "react";

export type IconComponent = ComponentType<SVGProps<SVGSVGElement>>;

export type CategoryIcon = "hydraulic-pump" | "pto" | "pto-shaft" | "tank";

export interface Category {
  slug: string;
  name: string;
  description: string;
  icon: CategoryIcon;
  image: string;
  /** Short (2-3 sentence) explainer of what this product type is — shown on
   * the category's brand-selection page (categories that split by brand,
   * e.g. pto/pto-shafts) since that explanation doesn't vary by brand.
   * Categories that split by subcategory instead carry this on
   * Subcategory.intro, since the explanation there does vary. Optional. */
  intro?: string;
  /** Whether this category's products are browsed by subcategory
   * (hydraulic-pumps/tanks), by brand (pto/pto-shafts), or shown directly as
   * a flat product grid with no grouping (`null`) — an explicit,
   * database-enforced column, replacing the old convention of inferring
   * it from which lookup table had an entry for the category's slug. */
  type: "subcategory" | "brand" | null;
}

export interface Subcategory {
  slug: string;
  name: string;
  image: string;
  /** Short (2-3 sentence) explainer shown at the top of the subcategory's
   * product-grid page — what this specific product type is and when it's
   * used, not marketing copy. Optional so a new subcategory can ship without
   * it and just omit the paragraph. */
  intro?: string;
}

export interface Brand {
  slug: string;
  name: string;
  country: string;
  logo: string;
  /** Visual scale correction for logos whose source SVG has extra baked-in
   * padding (or very little), so all cards read as equally "full". Default 1. */
  logoScale?: number;
}

export interface ProductCharacteristic {
  attribute: string;
  value: string;
}

/** Which kind of specialized machinery a product fits — dump truck, tractor
 * unit, crane-manipulator, etc. Separate from Brand (a product can fit one
 * vehicle type across many brands, or one brand across many vehicle types). */
export interface VehicleType {
  slug: string;
  name: string;
}

export interface ProductListItem {
  slug: string;
  name: string;
  /** Category slug. */
  category: string;
  /** Subcategory slug when the product is assigned to one. A subcategory-type
   * category may also contain direct products where this is absent. */
  subcategory?: string;
  /** Brand slugs this product fits. Present on every product regardless of
   * category type; can be empty — a product with no brands yet just doesn't
   * show up on any brand page, which is a normal "not filled in" state. */
  compatibleBrands: string[];
  /** Can be empty: the catalog officially supports products without photos
   * and renders ImageFallback until an image is added. `scale` mirrors
   * Brand.logoScale — a per-photo visual correction for images with
   * more/less baked-in padding than the rest. `fallbackUrl` is set only in
   * every context where `url` may be a generated variant. Card contexts use
   * thumbnail_url and gallery/zoom use gallery_url, while the durable master
   * is retained as fallbackUrl in both cases. */
  images: { url: string; fallbackUrl?: string; thumbnailUrl?: string; scale?: number }[];
  /** Required so the product card never renders without any text. */
  shortDescription: string;
  article?: string;
}

export interface Product extends ProductListItem {
  availability?: import("@/lib/admin/product-availability").ProductAvailability;
  detailVisibility?: import("@/lib/product-detail-visibility").ProductDetailVisibility;
  /** Vehicle type slugs this product fits (dump truck, tractor unit,
   * crane-manipulator...). Same "can be empty" convention as compatibleBrands. */
  vehicleTypes: string[];
  /** Optional — the product page simply omits this block when absent. */
  description?: string;
  /** Ordered, free-text attribute/value pairs — no fixed per-category vocabulary. */
  characteristics?: ProductCharacteristic[];
  /** SEO-заголовок из админки. Переопределяет `name` в <title>, если заполнен. */
  metaTitle?: string;
  /** SEO-описание из админки. Имеет приоритет над description/shortDescription. */
  metaDescription?: string;
}
