import { notFound } from "next/navigation";
import type { Metadata } from "next";
import { getAdminProduct } from "@/lib/admin/queries";
import { getCategories } from "@/lib/queries/categories";
import { getAllSubcategories } from "@/lib/queries/subcategories";
import { getBrands } from "@/lib/queries/brands";
import { getVehicleTypes } from "@/lib/queries/vehicle-types";
import { ProductForm } from "@/components/admin/ProductForm";
import { ProductVisibilityForm } from "@/components/admin/product-form/ProductVisibilityForm";

export const revalidate = 0;

// uploadProductImage на этом маршруте теперь генерирует два WebP-варианта
// из master. При пакетном выборе браузер отправляет до MAX_PRODUCT_IMAGES
// отдельных Server Actions параллельно; каждому нужен запас на два
// sharp-прохода и три операции Storage.
export const maxDuration = 60;

interface EditProductPageProps {
  params: Promise<{ slug: string }>;
}

export async function generateMetadata({ params }: EditProductPageProps): Promise<Metadata> {
  const { slug } = await params;
  // The record's own name, not its address: the admin keeps fetched data in memory, so the page reuses this read.
  const product = await getAdminProduct(slug);
  return { title: `${product?.name ?? slug} — Админка AYPROM` };
}

export default async function EditProductPage({ params }: EditProductPageProps) {
  const { slug } = await params;
  const [product, categories, subcategories, brands, vehicleTypes] = await Promise.all([
    getAdminProduct(slug),
    getCategories(),
    getAllSubcategories(),
    getBrands(),
    getVehicleTypes(),
  ]);

  if (!product) {
    notFound();
  }

  return (
    <>
      <ProductVisibilityForm productId={product.id} initialVisibility={product.detailVisibility} />
      <ProductForm
        mode="edit"
        product={product}
        categories={categories}
        subcategories={subcategories}
        brands={brands}
        vehicleTypes={vehicleTypes}
      />
    </>
  );
}
