import { afterEach, describe, expect, it } from "vitest";
import { buildProductStructuredData } from "@/lib/product-structured-data";
import type { Product } from "@/types/catalog";

const originalSiteUrl = process.env.NEXT_PUBLIC_SITE_URL;

afterEach(() => {
  if (originalSiteUrl === undefined) delete process.env.NEXT_PUBLIC_SITE_URL;
  else process.env.NEXT_PUBLIC_SITE_URL = originalSiteUrl;
});

const product: Product = {
  slug: "120l-gidravlicheskiy-bak-bokovoy",
  name: "120л Гидравлический бак Боковой",
  category: "tanks",
  subcategory: "side-tanks",
  compatibleBrands: [],
  vehicleTypes: [],
  images: [{ url: "/media/bak.webp" }, { url: "https://cdn.example.com/bak-2.webp" }],
  shortDescription: "Алюминиевый бак (68×65×38 см).",
  article: " BK-120 ",
  characteristics: [
    { attribute: "Длина", value: "68 см" },
    { attribute: "  ", value: "пусто" },
  ],
};
const options = { canonicalPath: "/catalog/category/tanks/subcategory/side-tanks/120l-gidravlicheskiy-bak-bokovoy" };

describe("product structured data", () => {
  it("описывает товар только тем, что видно на странице, и без цены", () => {
    process.env.NEXT_PUBLIC_SITE_URL = "https://www.ayprom-gidravlika.kg/";
    const data = buildProductStructuredData(product, options);

    expect(data).toMatchObject({
      "@type": "Product",
      url: "https://www.ayprom-gidravlika.kg/catalog/category/tanks/subcategory/side-tanks/120l-gidravlicheskiy-bak-bokovoy",
      name: "120л Гидравлический бак Боковой",
      description: "Алюминиевый бак (68×65×38 см).",
      sku: "BK-120",
      image: ["https://www.ayprom-gidravlika.kg/media/bak.webp", "https://cdn.example.com/bak-2.webp"],
      additionalProperty: [{ "@type": "PropertyValue", name: "Длина", value: "68 см" }],
    });
    expect(data).not.toHaveProperty("offers");
  });

  it("не публикует артикул, если страница его скрывает, и пропускает пустые поля", () => {
    process.env.NEXT_PUBLIC_SITE_URL = "https://www.ayprom-gidravlika.kg";
    const data = buildProductStructuredData(
      { ...product, article: undefined, images: [], characteristics: [], shortDescription: "" },
      { ...options, showArticle: false },
    );

    expect(data).not.toHaveProperty("sku");
    expect(data).not.toHaveProperty("image");
    expect(data).not.toHaveProperty("description");
    expect(data).not.toHaveProperty("additionalProperty");
    expect(buildProductStructuredData(product, { ...options, showArticle: false })).not.toHaveProperty("sku");
  });
});
