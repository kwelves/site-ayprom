export const productDetailVisibilityFields = [
  { name: "show_availability", label: "Наличие" },
  { name: "show_article", label: "Артикул" },
  { name: "show_brands", label: "Бренд" },
] as const;

export type ProductDetailVisibility = Record<(typeof productDetailVisibilityFields)[number]["name"], boolean>;

export const defaultProductDetailVisibility: ProductDetailVisibility = {
  show_availability: true,
  show_article: true,
  show_brands: true,
};
