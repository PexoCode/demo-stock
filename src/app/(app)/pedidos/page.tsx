import type { Metadata } from "next";
import Link from "next/link";
import { and, count, desc, eq, ilike, or, sql, type SQL } from "drizzle-orm";
import { Download, Plus, Search } from "lucide-react";
import { db, schema } from "@/db";
import type { OrderStatus } from "@/db/schema";
import { requireUser } from "@/lib/auth";
import { pesos } from "@/lib/money";
import { fechaHora, orderNumber } from "@/lib/format";
import { Card, Input, LinkButton, PageHeader, StatusBadge, Table, buttonClass, cn, td, th } from "@/components/ui";

export const metadata: Metadata = { title: "Pedidos" };

const PAGE_SIZE = 40;
const TABS: { key: "" | OrderStatus; label: string }[] = [
  { key: "", label: "Todos" },
  { key: "nuevo", label: "Nuevos" },
  { key: "preparando", label: "Preparando" },
  { key: "entregado", label: "Entregados" },
  { key: "cancelado", label: "Cancelados" },
];

export default async function PedidosPage({ searchParams }: PageProps<"/pedidos">) {
  const user = await requireUser();
  const sp = await searchParams;
  const estado = (typeof sp.estado === "string" ? sp.estado : "") as "" | OrderStatus;
  const q = typeof sp.q === "string" ? sp.q.trim() : "";
  const mios = sp.mios === "1";
  const page = Math.max(1, Number(sp.pagina) || 1);

  const base: SQL[] = [];
  if (q) {
    const n = Number(q.replace(/\D/g, ""));
    base.push(or(ilike(schema.customers.name, `%${q}%`), n ? eq(schema.orders.id, n) : sql`false`)!);
  }
  if (mios) base.push(eq(schema.orders.sellerId, user.id));
  const where = [...base];
  if (estado) where.push(eq(schema.orders.status, estado));

  const [rows, [{ total }], statusCounts] = await Promise.all([
    db
      .select({
        id: schema.orders.id,
        status: schema.orders.status,
        total: schema.orders.total,
        createdAt: schema.orders.createdAt,
        customer: schema.customers.name,
        zone: schema.customers.zone,
        seller: schema.users.name,
        items: sql<number>`(select count(*)::int from order_items oi where oi.order_id = ${schema.orders.id})`,
      })
      .from(schema.orders)
      .innerJoin(schema.customers, eq(schema.customers.id, schema.orders.customerId))
      .innerJoin(schema.users, eq(schema.users.id, schema.orders.sellerId))
      .where(where.length ? and(...where) : undefined)
      .orderBy(desc(schema.orders.createdAt))
      .limit(PAGE_SIZE)
      .offset((page - 1) * PAGE_SIZE),
    db
      .select({ total: count() })
      .from(schema.orders)
      .innerJoin(schema.customers, eq(schema.customers.id, schema.orders.customerId))
      .where(where.length ? and(...where) : undefined),
    db
      .select({ status: schema.orders.status, n: count() })
      .from(schema.orders)
      .innerJoin(schema.customers, eq(schema.customers.id, schema.orders.customerId))
      .where(base.length ? and(...base) : undefined)
      .groupBy(schema.orders.status),
  ]);

  const countFor = (k: "" | OrderStatus) =>
    k === "" ? statusCounts.reduce((a, b) => a + b.n, 0) : (statusCounts.find((s) => s.status === k)?.n ?? 0);
  const pages = Math.max(1, Math.ceil(total / PAGE_SIZE));
  const qs = (extra: Record<string, string>) => {
    const p = new URLSearchParams({ ...(estado && { estado }), ...(q && { q }), ...(mios && { mios: "1" }), ...extra });
    for (const [k, v] of [...p]) if (!v) p.delete(k);
    return `?${p}`;
  };

  return (
    <>
      <PageHeader
        title="Pedidos"
        subtitle={`${total} pedidos${estado ? ` en estado “${TABS.find((t) => t.key === estado)?.label.toLowerCase()}”` : ""}`}
        actions={
          <>
            <a href={`/api/export/pedidos${qs({ pagina: "" })}`} className={buttonClass("secondary")}>
              <Download className="size-4" /> Exportar a Excel
            </a>
            <LinkButton href="/pedidos/nuevo">
              <Plus className="size-4" /> Nuevo pedido
            </LinkButton>
          </>
        }
      />

      <div className="mb-4 flex gap-1 overflow-x-auto">
        {TABS.map((t) => (
          <Link
            key={t.key}
            href={qs({ estado: t.key, pagina: "" })}
            className={cn(
              "flex shrink-0 items-center gap-2 rounded-lg px-3 py-1.5 text-sm font-medium",
              estado === t.key ? "bg-tinta text-white" : "text-gris hover:bg-white hover:text-tinta",
            )}
          >
            {t.label}
            <span className={cn("tabular text-xs", estado === t.key ? "text-white/60" : "text-gris/70")}>{countFor(t.key)}</span>
          </Link>
        ))}
      </div>

      <Card>
        <form className="flex flex-wrap items-center gap-2 border-b border-linea p-4">
          {estado && <input type="hidden" name="estado" value={estado} />}
          <div className="relative min-w-52 flex-1">
            <Search className="pointer-events-none absolute top-1/2 left-3 size-4 -translate-y-1/2 text-gris" />
            <Input name="q" defaultValue={q} placeholder="Buscar por cliente o número" className="pl-9" />
          </div>
          <label className="flex h-10 items-center gap-2 rounded-lg border border-linea bg-white px-3 text-sm">
            <input type="checkbox" name="mios" value="1" defaultChecked={mios} className="accent-senal" />
            Solo mis pedidos
          </label>
          <button className={buttonClass("primary")}>Buscar</button>
        </form>
        <Table>
          <thead>
            <tr>
              <th className={th}>Pedido</th>
              <th className={th}>Cliente</th>
              <th className={cn(th, "hidden md:table-cell")}>Vendedor</th>
              <th className={cn(th, "hidden sm:table-cell")}>Fecha</th>
              <th className={cn(th, "text-right")}>Total</th>
              <th className={th}>Estado</th>
            </tr>
          </thead>
          <tbody>
            {rows.map((o) => (
              <tr key={o.id} className="hover:bg-papel/60">
                <td className={td}>
                  <Link href={`/pedidos/${o.id}`} className="font-mono text-xs font-medium text-senal hover:underline">
                    {orderNumber(o.id)}
                  </Link>
                </td>
                <td className={td}>
                  <Link href={`/pedidos/${o.id}`} className="font-medium hover:text-senal">
                    {o.customer}
                  </Link>
                  <div className="text-xs text-gris">
                    {o.zone} · {o.items} {o.items === 1 ? "producto" : "productos"}
                  </div>
                </td>
                <td className={cn(td, "hidden text-gris md:table-cell")}>{o.seller}</td>
                <td className={cn(td, "tabular hidden whitespace-nowrap text-gris sm:table-cell")}>{fechaHora(o.createdAt)}</td>
                <td className={cn(td, "tabular text-right font-medium whitespace-nowrap")}>{pesos(o.total)}</td>
                <td className={td}>
                  <StatusBadge status={o.status} />
                </td>
              </tr>
            ))}
            {rows.length === 0 && (
              <tr>
                <td colSpan={6} className={cn(td, "py-12 text-center text-gris")}>
                  No hay pedidos con esos filtros.
                </td>
              </tr>
            )}
          </tbody>
        </Table>
        {pages > 1 && (
          <div className="flex items-center justify-between border-t border-linea px-4 py-3 text-sm">
            <span className="text-gris">
              Página {page} de {pages}
            </span>
            <div className="flex gap-2">
              {page > 1 && (
                <Link href={qs({ pagina: String(page - 1) })} className={buttonClass("secondary", "sm")}>
                  ← Anterior
                </Link>
              )}
              {page < pages && (
                <Link href={qs({ pagina: String(page + 1) })} className={buttonClass("secondary", "sm")}>
                  Siguiente →
                </Link>
              )}
            </div>
          </div>
        )}
      </Card>
    </>
  );
}
