import type { NextRequest } from "next/server";
import { and, desc, eq, ilike, or, sql, type SQL } from "drizzle-orm";
import { db, schema } from "@/db";
import type { OrderStatus } from "@/db/schema";
import { getUser } from "@/lib/auth";
import { PESOS_FMT, buildWorkbook, xlsxResponse } from "@/lib/excel";
import { orderNumber } from "@/lib/format";
import { STATUS_LABEL } from "@/components/ui";

export async function GET(request: NextRequest) {
  const user = await getUser();
  if (!user) return new Response("No autorizado", { status: 401 });
  const sp = request.nextUrl.searchParams;
  const estado = sp.get("estado") as OrderStatus | null;
  const q = sp.get("q")?.trim();
  const where: SQL[] = [];
  if (estado && estado in STATUS_LABEL) where.push(eq(schema.orders.status, estado));
  if (q) {
    const n = Number(q.replace(/\D/g, ""));
    where.push(or(ilike(schema.customers.name, `%${q}%`), n ? eq(schema.orders.id, n) : sql`false`)!);
  }
  if (sp.get("mios") === "1") where.push(eq(schema.orders.sellerId, user.id));

  const rows = await db
    .select({
      id: schema.orders.id,
      createdAt: schema.orders.createdAt,
      customer: schema.customers.name,
      rut: schema.customers.rut,
      zone: schema.customers.zone,
      seller: schema.users.name,
      status: schema.orders.status,
      subtotal: schema.orders.subtotal,
      iva: schema.orders.iva,
      total: schema.orders.total,
    })
    .from(schema.orders)
    .innerJoin(schema.customers, eq(schema.customers.id, schema.orders.customerId))
    .innerJoin(schema.users, eq(schema.users.id, schema.orders.sellerId))
    .where(where.length ? and(...where) : undefined)
    .orderBy(desc(schema.orders.createdAt))
    .limit(5000);

  const buf = await buildWorkbook(
    "Pedidos",
    "Listado de pedidos",
    [
      { header: "Pedido", key: "number", width: 10 },
      { header: "Fecha", key: "date", width: 18, numFmt: "dd/mm/yyyy hh:mm" },
      { header: "Cliente", key: "customer", width: 30 },
      { header: "RUT", key: "rut", width: 16 },
      { header: "Barrio", key: "zone", width: 16 },
      { header: "Vendedor", key: "seller", width: 18 },
      { header: "Estado", key: "status", width: 12 },
      { header: "Subtotal", key: "subtotal", width: 14, numFmt: PESOS_FMT },
      { header: "IVA", key: "iva", width: 13, numFmt: PESOS_FMT },
      { header: "Total", key: "total", width: 14, numFmt: PESOS_FMT },
    ],
    rows.map((r) => ({
      ...r,
      number: orderNumber(r.id),
      // Excel no maneja zonas horarias: se exporta en hora de Montevideo
      date: new Date(r.createdAt.getTime() - 3 * 3600000),
      status: STATUS_LABEL[r.status],
    })),
  );
  return xlsxResponse(buf, `pedidos-${new Date().toISOString().slice(0, 10)}.xlsx`);
}
