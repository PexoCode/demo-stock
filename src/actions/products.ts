"use server";

import { eq, sql } from "drizzle-orm";
import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { db, schema } from "@/db";
import { requireAdmin } from "@/lib/auth";

export type ProductFormState = { error?: string } | undefined;

function parse(formData: FormData) {
  const get = (k: string) => String(formData.get(k) ?? "").trim();
  const price = Number(get("price").replace(/\./g, "").replace(",", "."));
  const data = {
    sku: get("sku").toUpperCase(),
    name: get("name"),
    categoryId: Number(get("categoryId")),
    unit: get("unit"),
    price,
    ivaRate: Number(get("ivaRate")) === 10 ? 10 : 22,
    stock: Math.trunc(Number(get("stock"))),
    minStock: Math.trunc(Number(get("minStock"))),
    active: formData.get("active") !== null,
  };
  if (!data.sku || !data.name || !data.unit) return { error: "Completá código, nombre y presentación." } as const;
  if (!data.categoryId) return { error: "Elegí una categoría." } as const;
  if (!Number.isFinite(price) || price <= 0) return { error: "El precio tiene que ser mayor a cero." } as const;
  if (!Number.isFinite(data.stock) || data.stock < 0) return { error: "El stock no puede ser negativo." } as const;
  if (!Number.isFinite(data.minStock) || data.minStock < 0) return { error: "El mínimo no puede ser negativo." } as const;
  return { data } as const;
}

function isUniqueError(e: unknown) {
  return typeof e === "object" && e !== null && "code" in e && (e as { code: string }).code === "23505";
}

export async function createProduct(_prev: ProductFormState, formData: FormData): Promise<ProductFormState> {
  await requireAdmin();
  const r = parse(formData);
  if ("error" in r) return { error: r.error };
  try {
    await db.insert(schema.products).values(r.data);
  } catch (e) {
    if (isUniqueError(e)) return { error: `Ya existe un producto con el código ${r.data.sku}.` };
    throw e;
  }
  revalidatePath("/", "layout");
  redirect("/productos?ok=creado");
}

export async function updateProduct(id: number, _prev: ProductFormState, formData: FormData): Promise<ProductFormState> {
  await requireAdmin();
  const r = parse(formData);
  if ("error" in r) return { error: r.error };
  try {
    await db.update(schema.products).set(r.data).where(eq(schema.products.id, id));
  } catch (e) {
    if (isUniqueError(e)) return { error: `Ya existe un producto con el código ${r.data.sku}.` };
    throw e;
  }
  revalidatePath("/", "layout");
  redirect("/productos?ok=guardado");
}

export async function receiveStock(id: number, formData: FormData) {
  await requireAdmin();
  const qty = Math.trunc(Number(formData.get("qty")));
  if (!Number.isFinite(qty) || qty <= 0) return;
  await db
    .update(schema.products)
    .set({ stock: sql`${schema.products.stock} + ${qty}` })
    .where(eq(schema.products.id, id));
  revalidatePath("/", "layout");
}
