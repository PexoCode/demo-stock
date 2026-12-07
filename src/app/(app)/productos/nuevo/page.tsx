import type { Metadata } from "next";
import { asc } from "drizzle-orm";
import { db, schema } from "@/db";
import { requireAdmin } from "@/lib/auth";
import { createProduct } from "@/actions/products";
import { PageHeader } from "@/components/ui";
import { ProductForm } from "../product-form";

export const metadata: Metadata = { title: "Nuevo producto" };

export default async function NuevoProductoPage() {
  await requireAdmin();
  const categories = await db.select().from(schema.categories).orderBy(asc(schema.categories.name));
  return (
    <div className="max-w-2xl">
      <PageHeader title="Nuevo producto" />
      <ProductForm action={createProduct} categories={categories} />
    </div>
  );
}
