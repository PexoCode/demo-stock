import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { asc, eq, sql } from "drizzle-orm";
import { PackagePlus } from "lucide-react";
import { db, schema } from "@/db";
import { requireAdmin } from "@/lib/auth";
import { receiveStock, updateProduct } from "@/actions/products";
import { Button, Card, CardHeader, Input, PageHeader, StockBadge } from "@/components/ui";
import { num, pesos } from "@/lib/money";
import { ProductForm } from "../product-form";

export const metadata: Metadata = { title: "Editar producto" };

export default async function EditarProductoPage({ params }: PageProps<"/productos/[id]">) {
  await requireAdmin();
  const id = Number((await params).id);
  if (!Number.isInteger(id)) notFound();

  const [[product], categories, [sales]] = await Promise.all([
    db.select().from(schema.products).where(eq(schema.products.id, id)),
    db.select().from(schema.categories).orderBy(asc(schema.categories.name)),
    db
      .select({
        units: sql<number>`coalesce(sum(${schema.orderItems.quantity}), 0)::int`,
        amount: sql<number>`coalesce(sum(${schema.orderItems.lineTotal}), 0)::float`,
      })
      .from(schema.orderItems)
      .innerJoin(schema.orders, eq(schema.orders.id, schema.orderItems.orderId))
      .where(
        sql`${schema.orderItems.productId} = ${id} and ${schema.orders.status} <> 'cancelado' and ${schema.orders.createdAt} > now() - interval '30 days'`,
      ),
  ]);
  if (!product) notFound();

  return (
    <div className="grid gap-6 lg:grid-cols-[1fr_300px]">
      <div>
        <PageHeader title={product.name} subtitle={<span className="font-mono">{product.sku}</span>} />
        <ProductForm action={updateProduct.bind(null, id)} categories={categories} product={product} />
      </div>
      <div className="space-y-4 lg:pt-16">
        <Card>
          <CardHeader title="Stock" action={<StockBadge stock={product.stock} min={product.minStock} />} />
          <div className="p-5">
            <div className="font-display text-4xl font-bold tabular">{product.stock}</div>
            <div className="text-sm text-gris">bultos · mínimo {product.minStock}</div>
            <form action={receiveStock.bind(null, id)} className="mt-5 space-y-2">
              <label className="text-sm font-medium" htmlFor="qty">
                Ingreso de mercadería
              </label>
              <div className="flex gap-2">
                <Input id="qty" name="qty" type="number" min="1" step="1" placeholder="Cantidad" required className="tabular" />
                <Button type="submit" variant="secondary" aria-label="Sumar al stock">
                  <PackagePlus className="size-4" /> Sumar
                </Button>
              </div>
            </form>
          </div>
        </Card>
        <Card className="p-5">
          <div className="text-sm text-gris">Vendido en los últimos 30 días</div>
          <div className="mt-1 font-display text-2xl font-bold tabular">{num(sales.units)} bultos</div>
          <div className="text-sm text-gris tabular">{pesos(sales.amount)} sin IVA</div>
        </Card>
      </div>
    </div>
  );
}
