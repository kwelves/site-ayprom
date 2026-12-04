"use client";

import { useActionState, useState } from "react";
import { updateProductDetailVisibility } from "@/lib/admin/actions";
import {
  defaultProductDetailVisibility,
  productDetailVisibilityFields,
  type ProductDetailVisibility,
} from "@/lib/product-detail-visibility";

export function ProductVisibilityForm({
  productId,
  initialVisibility = defaultProductDetailVisibility,
}: {
  productId: string;
  initialVisibility?: ProductDetailVisibility;
}) {
  const [visibility, setVisibility] = useState(initialVisibility);
  const [saved, setSaved] = useState(false);
  const [result, save, pending] = useActionState(
    async (previous: Awaited<ReturnType<typeof updateProductDetailVisibility>>, data: FormData) => {
      const response = await updateProductDetailVisibility(productId, previous, data);
      setSaved(!response);
      return response;
    },
    null
  );

  return (
    <form action={save} className="mb-6 rounded-xl border border-border bg-card p-4 sm:p-5">
      <fieldset disabled={pending}>
        <legend className="font-semibold text-card-foreground">Видимость на странице товара</legend>
        <p className="mt-1 text-sm text-muted-foreground">Тумблер «Бренд» управляет строкой «Совместимые бренды».</p>
        <div className="mt-3 grid gap-2 sm:grid-cols-3">
          {productDetailVisibilityFields.map(({ name, label }) => (
            <label key={name} className="relative flex min-h-11 cursor-pointer items-center justify-between gap-3 rounded-lg border border-border px-3 text-sm">
              {label}
              <input
                type="checkbox"
                role="switch"
                name={name}
                checked={visibility[name]}
                onChange={(event) => {
                  setVisibility({ ...visibility, [name]: event.target.checked });
                  setSaved(false);
                }}
                className="peer absolute inset-0 z-10 size-full cursor-pointer opacity-0"
              />
              <span aria-hidden="true" className="flex h-6 w-11 shrink-0 items-center rounded-full bg-muted-foreground p-0.5 before:size-5 before:rounded-full before:bg-white before:content-[''] peer-checked:justify-end peer-checked:bg-primary peer-focus-visible:ring-2 peer-focus-visible:ring-primary peer-focus-visible:ring-offset-2" />
            </label>
          ))}
        </div>
      </fieldset>
      <div className="mt-3 flex flex-wrap items-center gap-x-3 gap-y-2">
        <button type="submit" disabled={pending} className="min-h-10 rounded-lg bg-primary px-3 text-sm font-semibold text-primary-foreground hover:bg-primary-hover disabled:opacity-60">
          {pending ? "Сохраняем…" : "Сохранить видимость"}
        </button>
        {result?.error && <span role="alert" className="text-sm text-danger">{result.error}</span>}
        {saved && <span role="status" className="text-sm text-success">Видимость сохранена</span>}
      </div>
    </form>
  );
}
