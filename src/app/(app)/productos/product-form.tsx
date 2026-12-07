"use client";

import { useActionState } from "react";
import Link from "next/link";
import type { ProductFormState } from "@/actions/products";
import { Button, Card, Field, Input, Select, buttonClass } from "@/components/ui";

type Product = {
  sku: string;
  name: string;
  categoryId: number;
  unit: string;
  price: number;
  ivaRate: number;
  stock: number;
  minStock: number;
  active: boolean;
};

export function ProductForm({
  action,
  categories,
  product,
}: {
  action: (prev: ProductFormState, fd: FormData) => Promise<ProductFormState>;
  categories: { id: number; name: string }[];
  product?: Product;
}) {
  const [state, formAction, pending] = useActionState(action, undefined);
  return (
    <Card className="p-5 sm:p-6">
      <form action={formAction} className="grid gap-5 sm:grid-cols-2">
        <Field label="Código (SKU)">
          <Input name="sku" defaultValue={product?.sku} placeholder="ALM-014" required className="font-mono uppercase" />
        </Field>
        <Field label="Categoría">
          <Select name="categoryId" defaultValue={product?.categoryId ?? ""} required>
            <option value="" disabled>
              Elegí una
            </option>
            {categories.map((c) => (
              <option key={c.id} value={c.id}>
                {c.name}
              </option>
            ))}
          </Select>
        </Field>
        <div className="sm:col-span-2">
          <Field label="Nombre">
            <Input name="name" defaultValue={product?.name} placeholder="Yerba mate 500 g" required />
          </Field>
        </div>
        <Field label="Presentación" hint="Cómo se vende: caja, fardo, pack.">
          <Input name="unit" defaultValue={product?.unit} placeholder="Caja x 12" required />
        </Field>
        <div className="grid grid-cols-2 gap-3">
          <Field label="Precio sin IVA ($)">
            <Input name="price" type="number" step="0.01" min="0" defaultValue={product?.price} required className="tabular" />
          </Field>
          <Field label="IVA">
            <Select name="ivaRate" defaultValue={product?.ivaRate ?? 22}>
              <option value={22}>22% básica</option>
              <option value={10}>10% mínima</option>
            </Select>
          </Field>
        </div>
        <Field label="Stock actual (bultos)">
          <Input name="stock" type="number" min="0" step="1" defaultValue={product?.stock ?? 0} required className="tabular" />
        </Field>
        <Field label="Stock mínimo" hint="Por debajo de este número aparece la alerta de faltante.">
          <Input name="minStock" type="number" min="0" step="1" defaultValue={product?.minStock ?? 10} required className="tabular" />
        </Field>
        <label className="flex items-center gap-2 text-sm sm:col-span-2">
          <input type="checkbox" name="active" defaultChecked={product?.active ?? true} className="accent-senal" />
          Activo (se puede vender)
        </label>
        {state?.error && (
          <p className="rounded-lg bg-red-50 px-3 py-2 text-sm text-red-700 sm:col-span-2">{state.error}</p>
        )}
        <div className="flex gap-2 sm:col-span-2">
          <Button type="submit" disabled={pending}>
            {pending ? "Guardando…" : product ? "Guardar cambios" : "Crear producto"}
          </Button>
          <Link href="/productos" className={buttonClass("ghost")}>
            Cancelar
          </Link>
        </div>
      </form>
    </Card>
  );
}
