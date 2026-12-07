import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { eq } from "drizzle-orm";
import { ArrowLeft, CheckCircle2, PackageCheck, Truck, XCircle } from "lucide-react";
import { db, schema } from "@/db";
import { requireUser } from "@/lib/auth";
import { advanceOrder, cancelOrder } from "@/actions/orders";
import { pesos2 } from "@/lib/money";
import { fecha, fechaHora, orderNumber } from "@/lib/format";
import { Button, Card, CardHeader, StatusBadge, Table, cn, td, th } from "@/components/ui";
import { Flash } from "@/components/flash";
import { PrintButton } from "./print-button";

export const metadata: Metadata = { title: "Pedido" };

const STEPS = ["nuevo", "preparando", "entregado"] as const;

export default async function PedidoPage({ params, searchParams }: PageProps<"/pedidos/[id]">) {
  const user = await requireUser();
  const id = Number((await params).id);
  const sp = await searchParams;
  if (!Number.isInteger(id)) notFound();

  const [row] = await db
    .select({ order: schema.orders, customer: schema.customers, seller: schema.users.name })
    .from(schema.orders)
    .innerJoin(schema.customers, eq(schema.customers.id, schema.orders.customerId))
    .innerJoin(schema.users, eq(schema.users.id, schema.orders.sellerId))
    .where(eq(schema.orders.id, id));
  if (!row) notFound();
  const { order, customer } = row;

  const items = await db
    .select({ item: schema.orderItems, name: schema.products.name, sku: schema.products.sku, unit: schema.products.unit })
    .from(schema.orderItems)
    .innerJoin(schema.products, eq(schema.products.id, schema.orderItems.productId))
    .where(eq(schema.orderItems.orderId, id))
    .orderBy(schema.products.name);

  const iva10 = items.filter((i) => i.item.ivaRate === 10).reduce((a, i) => a + i.item.lineTotal * 0.1, 0);
  const iva22 = items.filter((i) => i.item.ivaRate === 22).reduce((a, i) => a + i.item.lineTotal * 0.22, 0);
  const stepIndex = STEPS.indexOf(order.status as (typeof STEPS)[number]);
  const canCancel = user.role === "admin" && (order.status === "nuevo" || order.status === "preparando");

  return (
    <>
      <Link href="/pedidos" className="no-print mb-4 inline-flex items-center gap-1.5 text-sm text-gris hover:text-tinta">
        <ArrowLeft className="size-4" /> Pedidos
      </Link>
      <Flash ok={sp.ok} />
      <div className="mb-6 flex flex-wrap items-end justify-between gap-4">
        <div>
          <div className="flex items-center gap-3">
            <h1 className="font-display text-2xl font-bold sm:text-3xl">Pedido {orderNumber(order.id)}</h1>
            <StatusBadge status={order.status} />
          </div>
          <p className="mt-1 text-sm text-gris">
            Tomado el {fechaHora(order.createdAt)} por {row.seller}
          </p>
        </div>
        <div className="no-print flex flex-wrap gap-2">
          <PrintButton />
          {canCancel && (
            <form action={cancelOrder.bind(null, order.id)}>
              <Button variant="danger">
                <XCircle className="size-4" /> Cancelar pedido
              </Button>
            </form>
          )}
          {order.status === "nuevo" && (
            <form action={advanceOrder.bind(null, order.id)}>
              <Button>
                <PackageCheck className="size-4" /> Empezar a preparar
              </Button>
            </form>
          )}
          {order.status === "preparando" && (
            <form action={advanceOrder.bind(null, order.id)}>
              <Button>
                <Truck className="size-4" /> Marcar entregado
              </Button>
            </form>
          )}
        </div>
      </div>

      {order.status !== "cancelado" ? (
        <ol className="no-print mb-6 grid grid-cols-3 gap-2">
          {STEPS.map((s, i) => (
            <li
              key={s}
              className={cn(
                "flex items-center gap-2 rounded-lg border px-3 py-2 text-sm",
                i <= stepIndex ? "border-senal/30 bg-bruma/50 text-tinta" : "border-linea text-gris",
              )}
            >
              {i <= stepIndex ? <CheckCircle2 className="size-4 text-senal" /> : <span className="size-4 rounded-full border border-linea" />}
              {s === "nuevo" ? "Recibido" : s === "preparando" ? "En preparación" : "Entregado"}
            </li>
          ))}
        </ol>
      ) : (
        <p className="mb-6 rounded-lg border border-linea bg-white px-4 py-3 text-sm text-gris">
          Pedido cancelado el {fechaHora(order.updatedAt)}. La mercadería volvió al stock.
        </p>
      )}

      <div className="grid gap-6 lg:grid-cols-[1fr_320px]">
        <Card>
          <CardHeader title="Detalle" />
          <Table>
            <thead>
              <tr>
                <th className={th}>Producto</th>
                <th className={cn(th, "text-right")}>Cant.</th>
                <th className={cn(th, "text-right hidden sm:table-cell")}>Precio</th>
                <th className={cn(th, "text-right hidden sm:table-cell")}>IVA</th>
                <th className={cn(th, "text-right")}>Importe</th>
              </tr>
            </thead>
            <tbody>
              {items.map(({ item, name, sku, unit }) => (
                <tr key={item.id}>
                  <td className={td}>
                    <div className="font-medium">{name}</div>
                    <div className="text-xs text-gris">
                      <span className="font-mono">{sku}</span> · {unit}
                    </div>
                  </td>
                  <td className={cn(td, "tabular text-right")}>{item.quantity}</td>
                  <td className={cn(td, "tabular hidden text-right sm:table-cell")}>{pesos2(item.unitPrice)}</td>
                  <td className={cn(td, "tabular hidden text-right text-gris sm:table-cell")}>{item.ivaRate}%</td>
                  <td className={cn(td, "tabular text-right")}>{pesos2(item.lineTotal)}</td>
                </tr>
              ))}
            </tbody>
          </Table>
          <dl className="ml-auto max-w-xs space-y-1.5 border-t border-linea px-5 py-4 text-sm tabular">
            <div className="flex justify-between text-gris">
              <dt>Subtotal</dt>
              <dd>{pesos2(order.subtotal)}</dd>
            </div>
            {iva10 > 0 && (
              <div className="flex justify-between text-gris">
                <dt>IVA 10%</dt>
                <dd>{pesos2(iva10)}</dd>
              </div>
            )}
            {iva22 > 0 && (
              <div className="flex justify-between text-gris">
                <dt>IVA 22%</dt>
                <dd>{pesos2(iva22)}</dd>
              </div>
            )}
            <div className="flex justify-between pt-2 font-display text-lg font-bold">
              <dt>Total</dt>
              <dd>{pesos2(order.total)}</dd>
            </div>
          </dl>
        </Card>

        <div className="space-y-4">
          <Card>
            <CardHeader title="Cliente" />
            <dl className="space-y-3 p-5 text-sm">
              <div>
                <dt className="text-gris">Razón social</dt>
                <dd className="font-medium">{customer.name}</dd>
              </div>
              <div>
                <dt className="text-gris">RUT</dt>
                <dd className="font-mono">{customer.rut}</dd>
              </div>
              <div>
                <dt className="text-gris">Dirección</dt>
                <dd>
                  {customer.address}, {customer.zone}
                </dd>
              </div>
              <div>
                <dt className="text-gris">Teléfono</dt>
                <dd>{customer.phone}</dd>
              </div>
            </dl>
          </Card>
          {order.notes && (
            <Card className="p-5 text-sm">
              <div className="text-gris">Notas para el reparto</div>
              <p className="mt-1">{order.notes}</p>
            </Card>
          )}
          <p className="text-xs text-gris">Remito interno · {fecha(order.createdAt)}. No es un comprobante fiscal.</p>
        </div>
      </div>
    </>
  );
}
