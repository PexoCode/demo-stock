import type { Metadata } from "next";
import { asc, eq } from "drizzle-orm";
import { db, schema } from "@/db";
import { requireUser } from "@/lib/auth";
import { PageHeader } from "@/components/ui";
import { OrderForm } from "./order-form";

export const metadata: Metadata = { title: "Nuevo pedido" };

export default async function NuevoPedidoPage() {
  await requireUser();
  const [customers, products] = await Promise.all([
    db
      .select({ id: schema.customers.id, name: schema.customers.name, zone: schema.customers.zone })
      .from(schema.customers)
      .orderBy(asc(schema.customers.name)),
    db
      .select({
        id: schema.products.id,
        sku: schema.products.sku,
        name: schema.products.name,
        unit: schema.products.unit,
        price: schema.products.price,
        ivaRate: schema.products.ivaRate,
        stock: schema.products.stock,
      })
      .from(schema.products)
      .where(eq(schema.products.active, true))
      .orderBy(asc(schema.products.name)),
  ]);
  return (
    <>
      <PageHeader title="Nuevo pedido" subtitle="El stock se descuenta al confirmar el pedido." />
      <OrderForm customers={customers} products={products} />
    </>
  );
}
