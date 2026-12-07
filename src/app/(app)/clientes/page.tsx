import type { Metadata } from "next";
import { sql } from "drizzle-orm";
import { db } from "@/db";
import { requireUser } from "@/lib/auth";
import { pesos } from "@/lib/money";
import { fecha } from "@/lib/format";
import { Badge, Card, PageHeader, Table, cn, td, th } from "@/components/ui";

export const metadata: Metadata = { title: "Clientes" };

export default async function ClientesPage() {
  await requireUser();
  const rows = await db.execute<{
    id: number;
    name: string;
    kind: string;
    zone: string;
    phone: string;
    rut: string;
    orders: number;
    sales30: number;
    last: string | null;
  }>(sql`
    select c.id, c.name, c.kind, c.zone, c.phone, c.rut,
      count(o.id)::int as orders,
      coalesce(sum(o.total) filter (where o.created_at > now() - interval '30 days'), 0)::float as "sales30",
      max(o.created_at) as last
    from customers c
    left join orders o on o.customer_id = c.id and o.status <> 'cancelado'
    group by c.id order by "sales30" desc
  `);

  return (
    <>
      <PageHeader title="Clientes" subtitle={`${rows.length} clientes · ordenados por compras de los últimos 30 días`} />
      <Card>
        <Table>
          <thead>
            <tr>
              <th className={th}>Cliente</th>
              <th className={cn(th, "hidden md:table-cell")}>RUT</th>
              <th className={cn(th, "hidden sm:table-cell")}>Teléfono</th>
              <th className={cn(th, "text-right")}>Últimos 30 días</th>
              <th className={cn(th, "text-right hidden sm:table-cell")}>Último pedido</th>
            </tr>
          </thead>
          <tbody>
            {rows.map((c) => (
              <tr key={c.id} className="hover:bg-papel/60">
                <td className={td}>
                  <div className="font-medium">{c.name}</div>
                  <div className="mt-0.5 flex items-center gap-2 text-xs text-gris">
                    <Badge className="bg-bruma text-tinta">{c.kind}</Badge> {c.zone}
                  </div>
                </td>
                <td className={cn(td, "hidden font-mono text-xs text-gris md:table-cell")}>{c.rut}</td>
                <td className={cn(td, "hidden whitespace-nowrap text-gris sm:table-cell")}>{c.phone}</td>
                <td className={cn(td, "tabular text-right font-medium")}>
                  {pesos(c.sales30)}
                  <div className="text-xs font-normal text-gris">{c.orders} pedidos en total</div>
                </td>
                <td className={cn(td, "tabular hidden text-right text-gris sm:table-cell")}>
                  {c.last ? fecha(new Date(c.last)) : "—"}
                </td>
              </tr>
            ))}
          </tbody>
        </Table>
      </Card>
    </>
  );
}
