import "server-only";
import { and, count, eq, inArray, lt } from "drizzle-orm";
import { db, schema } from "@/db";

export async function getNavCounts() {
  const [[a], [o]] = await Promise.all([
    db
      .select({ n: count() })
      .from(schema.products)
      .where(and(eq(schema.products.active, true), lt(schema.products.stock, schema.products.minStock))),
    db
      .select({ n: count() })
      .from(schema.orders)
      .where(inArray(schema.orders.status, ["nuevo", "preparando"])),
  ]);
  return { alertCount: a.n, openOrders: o.n };
}

