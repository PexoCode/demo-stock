import type { Metadata } from "next";
import Link from "next/link";
import { AlertTriangle, ArrowDownRight, ArrowUpRight, RotateCcw } from "lucide-react";
import { requireUser } from "@/lib/auth";
import { getDashboard } from "@/lib/dashboard";
import { num, pesos } from "@/lib/money";
import { fechaHora, mes, orderNumber } from "@/lib/format";
import { Button, Card, CardHeader, LinkButton, PageHeader, StatusBadge, cn } from "@/components/ui";
import { Flash } from "@/components/flash";
import { resetDemo } from "@/actions/demo";

export const metadata: Metadata = { title: "Panel" };

const MONTHS = ["ene", "feb", "mar", "abr", "may", "jun", "jul", "ago", "set", "oct", "nov", "dic"];

export default async function PanelPage({ searchParams }: PageProps<"/">) {
  const user = await requireUser();
  const sp = await searchParams;
  const isAdmin = user.role === "admin";
  const d = await getDashboard(isAdmin ? undefined : user.id);
  const firstName = user.name.split(" ")[0];

  return (
    <>
      <PageHeader
        title={`Hola, ${firstName}`}
        subtitle={
          isAdmin
            ? `Resumen de ${mes(new Date())} de toda la distribuidora.`
            : `Tus ventas de ${mes(new Date())}. Como vendedor ves tus números; la administradora ve los de todos.`
        }
        actions={<LinkButton href="/pedidos/nuevo">Nuevo pedido</LinkButton>}
      />
      <Flash ok={sp.ok} />
      {sp.error === "solo-admin" && (
        <p className="mb-4 rounded-xl border border-amber-200 bg-amber-50 px-4 py-3 text-sm text-amber-900">
          Esa sección es solo para administradores. Entrá como admin para probarla.
        </p>
      )}

      <div className="grid grid-cols-2 gap-3 lg:grid-cols-4">
        <Kpi label="Ventas del mes" value={pesos(d.kpi.sales)} hint="con IVA" now={d.kpi.sales} prev={d.kpi.prevSales} />
        <Kpi label="Pedidos del mes" value={num(d.kpi.orders)} now={d.kpi.orders} prev={d.kpi.prevOrders} />
        <Kpi label="Ticket promedio" value={pesos(d.kpi.avgTicket)} hint="por pedido" />
        <Kpi
          label="Productos bajo mínimo"
          value={num(d.alerts.length)}
          hint={d.alerts.length ? "reponer pronto" : "todo en orden"}
          tone={d.alerts.length ? "alerta" : undefined}
          href="/productos?faltantes=1"
        />
      </div>

      <div className="mt-6 grid gap-6 lg:grid-cols-5">
        <Card className="lg:col-span-3">
          <CardHeader title="Ventas por mes" subtitle="Últimos 6 meses, con IVA. El mes actual está en curso." />
          <MonthlyChart data={d.monthly} />
        </Card>
        <Card className="lg:col-span-2">
          <CardHeader title="Más vendidos del mes" subtitle="Por importe, sin IVA" />
          <TopProducts data={d.top} />
        </Card>
      </div>

      <div className="mt-6 grid gap-6 lg:grid-cols-2">
        <Card>
          <CardHeader
            title="Pedidos para preparar"
            subtitle="Nuevos y en preparación, del más antiguo al más nuevo"
            action={
              <Link href="/pedidos?estado=nuevo" className="text-sm font-medium text-senal hover:underline">
                Ver todos
              </Link>
            }
          />
          {d.pending.length === 0 ? (
            <p className="px-5 py-10 text-center text-sm text-gris">No hay pedidos pendientes.</p>
          ) : (
            <ul className="divide-y divide-linea">
              {d.pending.map((o) => (
                <li key={o.id}>
                  <Link href={`/pedidos/${o.id}`} className="flex items-center gap-3 px-5 py-3 hover:bg-papel/60">
                    <span className="font-mono text-xs text-senal">{orderNumber(o.id)}</span>
                    <span className="min-w-0 flex-1">
                      <span className="block truncate text-sm font-medium">{o.customer}</span>
                      <span className="text-xs text-gris">{fechaHora(o.created_at)}</span>
                    </span>
                    <span className="tabular text-sm">{pesos(o.total)}</span>
                    <StatusBadge status={o.status} />
                  </Link>
                </li>
              ))}
            </ul>
          )}
        </Card>

        <div className="space-y-6">
          <Card>
            <CardHeader
              title="Alertas de stock"
              action={
                <Link href="/productos?faltantes=1" className="text-sm font-medium text-senal hover:underline">
                  Ver faltantes
                </Link>
              }
            />
            {d.alerts.length === 0 ? (
              <p className="px-5 py-10 text-center text-sm text-gris">Ningún producto por debajo del mínimo.</p>
            ) : (
              <ul className="divide-y divide-linea">
                {d.alerts.map((p) => (
                  <li key={p.id} className="flex items-center gap-3 px-5 py-2.5 text-sm">
                    <AlertTriangle className={cn("size-4 shrink-0", p.stock === 0 ? "text-red-600" : "text-amber-500")} />
                    <span className="min-w-0 flex-1 truncate">{p.name}</span>
                    <span className="tabular text-gris">
                      <strong className={p.stock === 0 ? "text-red-700" : "text-tinta"}>{p.stock}</strong> / mín. {p.min_stock}
                    </span>
                  </li>
                ))}
              </ul>
            )}
          </Card>

          {isAdmin && (
            <Card>
              <CardHeader title="Ventas por vendedor" subtitle="Este mes, con IVA" />
              <SellerBars data={d.sellers} />
            </Card>
          )}
        </div>
      </div>

      {isAdmin && (
        <form action={resetDemo} className="mt-10 flex flex-wrap items-center gap-3 border-t border-linea pt-6 text-sm text-gris">
          <span>¿Querés volver a los datos de ejemplo originales?</span>
          <Button variant="ghost" size="sm">
            <RotateCcw className="size-3.5" /> Restablecer la demo
          </Button>
        </form>
      )}
    </>
  );
}

function Kpi({
  label,
  value,
  hint,
  now,
  prev,
  tone,
  href,
}: {
  label: string;
  value: string;
  hint?: string;
  now?: number;
  prev?: number;
  tone?: "alerta";
  href?: string;
}) {
  const delta = now !== undefined && prev ? ((now - prev) / prev) * 100 : null;
  const body = (
    <Card className={cn("h-full p-4 sm:p-5", tone === "alerta" && "border-amber-200 bg-amber-50/60", href && "hover:border-senal")}>
      <div className="text-xs font-medium text-gris sm:text-sm">{label}</div>
      <div className="tabular mt-2 font-display text-xl font-bold sm:text-2xl">{value}</div>
      <div className="mt-1 flex flex-wrap items-center gap-x-2 text-xs text-gris">
        {delta !== null && (
          <span className={cn("inline-flex items-center font-medium", delta >= 0 ? "text-emerald-700" : "text-red-700")}>
            {delta >= 0 ? <ArrowUpRight className="size-3.5" /> : <ArrowDownRight className="size-3.5" />}
            {Math.abs(delta).toFixed(0)}%
          </span>
        )}
        <span>{delta !== null ? "vs. mismos días del mes pasado" : hint}</span>
      </div>
    </Card>
  );
  return href ? <Link href={href}>{body}</Link> : body;
}

function compact(n: number) {
  if (n >= 1_000_000) return `$ ${(n / 1_000_000).toFixed(1).replace(".", ",")} M`;
  if (n >= 1_000) return `$ ${Math.round(n / 1_000)} mil`;
  return pesos(n);
}

function MonthlyChart({ data }: { data: { month: string; sales: number; orders: number }[] }) {
  const max = Math.max(1, ...data.map((d) => d.sales));
  return (
    <div className="px-5 pt-6 pb-4">
      <div className="flex h-56 items-end gap-3 border-b border-linea sm:gap-5">
        {data.map((d, i) => {
          const current = i === data.length - 1;
          const [y, m] = d.month.split("-").map(Number);
          return (
            <div key={d.month} className="group relative flex h-full flex-1 flex-col justify-end">
              <div
                className={cn(
                  "pointer-events-none absolute left-1/2 z-10 -translate-x-1/2 rounded-md bg-tinta px-2 py-1 text-xs whitespace-nowrap text-white opacity-0 transition group-hover:opacity-100",
                )}
                style={{ bottom: `calc(${(d.sales / max) * 100}% + 8px)` }}
              >
                {pesos(d.sales)} · {d.orders} pedidos
              </div>
              <div
                className={cn(
                  "w-full rounded-t-[4px] transition-colors",
                  current ? "bg-senal/35 group-hover:bg-senal/50" : "bg-senal group-hover:bg-senal-oscuro",
                )}
                style={{ height: `${Math.max(2, (d.sales / max) * 100)}%` }}
                title={`${MONTHS[m - 1]} ${y}: ${pesos(d.sales)}`}
              />
            </div>
          );
        })}
      </div>
      <div className="mt-2 flex gap-3 sm:gap-5">
        {data.map((d, i) => {
          const m = Number(d.month.split("-")[1]);
          const current = i === data.length - 1;
          return (
            <div key={d.month} className="flex-1 text-center text-xs text-gris">
              <div className={cn(current && "font-medium text-tinta")}>{MONTHS[m - 1]}</div>
              <div className="tabular mt-0.5 hidden text-[11px] sm:block">{compact(d.sales)}</div>
            </div>
          );
        })}
      </div>
    </div>
  );
}

function TopProducts({ data }: { data: { id: number; name: string; units: number; amount: number }[] }) {
  const max = Math.max(1, ...data.map((d) => d.amount));
  if (data.length === 0) return <p className="px-5 py-10 text-center text-sm text-gris">Sin ventas este mes todavía.</p>;
  return (
    <ol className="space-y-4 p-5">
      {data.map((p, i) => (
        <li key={p.id}>
          <div className="flex items-baseline justify-between gap-3 text-sm">
            <span className="min-w-0 truncate">
              <span className="mr-2 font-mono text-xs text-gris">{i + 1}</span>
              {p.name}
            </span>
            <span className="tabular shrink-0 font-medium">{pesos(p.amount)}</span>
          </div>
          <div className="mt-1.5 flex items-center gap-2">
            <div className="h-2 flex-1 rounded-full bg-papel">
              <div className="h-2 rounded-full bg-senal" style={{ width: `${(p.amount / max) * 100}%` }} />
            </div>
            <span className="tabular w-16 text-right text-xs text-gris">{num(p.units)} bultos</span>
          </div>
        </li>
      ))}
    </ol>
  );
}

function SellerBars({ data }: { data: { name: string; sales: number; orders: number }[] }) {
  const max = Math.max(1, ...data.map((d) => d.sales));
  return (
    <ul className="space-y-3 p-5">
      {data.map((s) => (
        <li key={s.name} className="text-sm">
          <div className="flex justify-between">
            <span>{s.name}</span>
            <span className="tabular text-gris">
              <strong className="font-medium text-tinta">{pesos(s.sales)}</strong> · {s.orders} pedidos
            </span>
          </div>
          <div className="mt-1.5 h-2 rounded-full bg-papel">
            <div className="h-2 rounded-full bg-tinta" style={{ width: `${(s.sales / max) * 100}%` }} />
          </div>
        </li>
      ))}
    </ul>
  );
}
