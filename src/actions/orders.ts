"use server";

import { and, eq, inArray, sql } from "drizzle-orm";
import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { db, schema } from "@/db";
import type { OrderStatus } from "@/db/schema";
import { requireAdmin, requireUser } from "@/lib/auth";
import { calcTotals, round2 } from "@/lib/money";

export type NewOrderInput = {
  customerId: number;
  notes: string;
  items: { productId: number; quantity: number }[];
};

export async function createOrder(input: NewOrderInput): Promise<{ error: string } | undefined> {
  const user = await requireUser();
  const items = input.items.filter((i) => Number.isInteger(i.quantity) && i.quantity > 0);
  if (!input.customerId) return { error: "Elegí un cliente." };
  if (items.length === 0) return { error: "Agregá al menos un producto." };

  let orderId = 0;
  try {
    orderId = await db.transaction(async (tx) => {
      const ids = items.map((i) => i.productId);
      const prods = await tx
        .select()
        .from(schema.products)
        .where(inArray(schema.products.id, ids))
        .for("update");
      const byId = new Map(prods.map((p) => [p.id, p]));

      const lines = items.map((i) => {
        const p = byId.get(i.productId);
        if (!p || !p.active) throw new UserError("Uno de los productos ya no está disponible.");
        if (p.stock < i.quantity)
          throw new UserError(`No hay stock suficiente de ${p.name}: quedan ${p.stock} bultos.`);
        return { p, qty: i.quantity };
      });

      const totals = calcTotals(lines.map(({ p, qty }) => ({ price: p.price, qty, ivaRate: p.ivaRate })));
      const [order] = await tx
        .insert(schema.orders)
        .values({
          customerId: input.customerId,
          sellerId: user.id,
          notes: input.notes.slice(0, 500),
          subtotal: totals.subtotal,
          iva: totals.iva,
          total: totals.total,
        })
        .returning({ id: schema.orders.id });

      await tx.insert(schema.orderItems).values(
        lines.map(({ p, qty }) => ({
          orderId: order.id,
          productId: p.id,
          quantity: qty,
          unitPrice: p.price,
          ivaRate: p.ivaRate,
          lineTotal: round2(p.price * qty),
        })),
      );
      for (const { p, qty } of lines) {
        await tx
          .update(schema.products)
          .set({ stock: sql`${schema.products.stock} - ${qty}` })
          .where(eq(schema.products.id, p.id));
      }
      return order.id;
    });
  } catch (e) {
    if (e instanceof UserError) return { error: e.message };
    throw e;
  }

  revalidatePath("/", "layout");
  redirect(`/pedidos/${orderId}?ok=pedido`);
}

class UserError extends Error {}

const NEXT: Partial<Record<OrderStatus, OrderStatus>> = { nuevo: "preparando", preparando: "entregado" };

export async function advanceOrder(id: number) {
  await requireUser();
  const [order] = await db.select().from(schema.orders).where(eq(schema.orders.id, id));
  const next = order && NEXT[order.status];
  if (!next) return;
  await db
    .update(schema.orders)
    .set({ status: next, updatedAt: new Date() })
    .where(and(eq(schema.orders.id, id), eq(schema.orders.status, order.status)));
  revalidatePath("/", "layout");
}

export async function cancelOrder(id: number) {
  await requireAdmin();
  await db.transaction(async (tx) => {
    const [order] = await tx
      .update(schema.orders)
      .set({ status: "cancelado", updatedAt: new Date() })
      .where(and(eq(schema.orders.id, id), inArray(schema.orders.status, ["nuevo", "preparando"])))
      .returning({ id: schema.orders.id });
    if (!order) return;
    // Devuelve la mercadería al stock
    const items = await tx.select().from(schema.orderItems).where(eq(schema.orderItems.orderId, id));
    for (const it of items) {
      await tx
        .update(schema.products)
        .set({ stock: sql`${schema.products.stock} + ${it.quantity}` })
        .where(eq(schema.products.id, it.productId));
    }
  });
  revalidatePath("/", "layout");
}
