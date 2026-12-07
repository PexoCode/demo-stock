import "server-only";
import { sql } from "drizzle-orm";
import { db } from "@/db";

const TZ = "America/Montevideo";

export async function getDashboard(sellerId?: number) {
  const seller = sellerId ? sql`and o.seller_id = ${sellerId}` : sql``;
  const local = sql.raw(`(o.created_at at time zone '${TZ}')`);
  const nowLocal = sql.raw(`(now() at time zone '${TZ}')`);

  const [kpiRes, monthlyRes, topRes, sellersRes, pendingRes, alertsRes] = await Promise.all([
    db.execute<{ sales: number; orders: number; prev_sales: number; prev_orders: number }>(sql`
      select
        coalesce(sum(o.total) filter (where ${local} >= date_trunc('month', ${nowLocal})), 0)::float as sales,
        count(*) filter (where ${local} >= date_trunc('month', ${nowLocal}))::int as orders,
        coalesce(sum(o.total) filter (where ${local} >= date_trunc('month', ${nowLocal}) - interval '1 month'
          and ${local} < ${nowLocal} - interval '1 month'), 0)::float as prev_sales,
        count(*) filter (where ${local} >= date_trunc('month', ${nowLocal}) - interval '1 month'
          and ${local} < ${nowLocal} - interval '1 month')::int as prev_orders
      from orders o
      where o.status <> 'cancelado' ${seller}
    `),
    db.execute<{ month: string; sales: number; orders: number }>(sql`
      select to_char(date_trunc('month', ${local}), 'YYYY-MM') as month,
             sum(o.total)::float as sales, count(*)::int as orders
      from orders o
      where o.status <> 'cancelado' ${seller}
        and ${local} >= date_trunc('month', ${nowLocal}) - interval '5 months'
      group by 1 order by 1
    `),
    db.execute<{ id: number; name: string; units: number; amount: number }>(sql`
      select p.id, p.name, sum(oi.quantity)::int as units, sum(oi.line_total)::float as amount
      from order_items oi
      join orders o on o.id = oi.order_id
      join products p on p.id = oi.product_id
      where o.status <> 'cancelado' ${seller}
        and ${local} >= date_trunc('month', ${nowLocal})
      group by p.id, p.name order by amount desc limit 5
    `),
    db.execute<{ name: string; sales: number; orders: number }>(sql`
      select u.name, coalesce(sum(o.total), 0)::float as sales, count(o.id)::int as orders
      from users u
      left join orders o on o.seller_id = u.id and o.status <> 'cancelado'
        and ${local} >= date_trunc('month', ${nowLocal})
      group by u.id, u.name order by sales desc
    `),
    db.execute<{ id: number; status: "nuevo" | "preparando"; total: number; created_at: string; customer: string }>(sql`
      select o.id, o.status, o.total::float as total, o.created_at, c.name as customer
      from orders o join customers c on c.id = o.customer_id
      where o.status in ('nuevo', 'preparando') ${seller}
      order by o.created_at asc limit 8
    `),
    db.execute<{ id: number; name: string; sku: string; stock: number; min_stock: number }>(sql`
      select id, name, sku, stock, min_stock from products
      where active and stock < min_stock
      order by (stock::float / nullif(min_stock, 0)) asc nulls last limit 8
    `),
  ]);

  const k = kpiRes[0];
  return {
    kpi: {
      sales: k.sales,
      orders: k.orders,
      avgTicket: k.orders ? k.sales / k.orders : 0,
      prevSales: k.prev_sales,
      prevOrders: k.prev_orders,
    },
    monthly: [...monthlyRes],
    top: [...topRes],
    sellers: [...sellersRes],
    pending: [...pendingRes].map((p) => ({ ...p, created_at: new Date(p.created_at) })),
    alerts: [...alertsRes],
  };
}
