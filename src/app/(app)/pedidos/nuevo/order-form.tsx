"use client";

import { useMemo, useState, useTransition } from "react";
import { Minus, Plus, Search, Trash2 } from "lucide-react";
import { createOrder } from "@/actions/orders";
import { calcTotals, pesos, pesos2 } from "@/lib/money";
import { Button, Card, CardHeader, Field, Input, Select, Textarea, cn } from "@/components/ui";

type Product = { id: number; sku: string; name: string; unit: string; price: number; ivaRate: number; stock: number };

export function OrderForm({
  customers,
  products,
}: {
  customers: { id: number; name: string; zone: string }[];
  products: Product[];
}) {
  const [customerId, setCustomerId] = useState("");
  const [notes, setNotes] = useState("");
  const [query, setQuery] = useState("");
  const [lines, setLines] = useState<Record<number, number>>({});
  const [error, setError] = useState<string>();
  const [pending, startTransition] = useTransition();

  const byId = useMemo(() => new Map(products.map((p) => [p.id, p])), [products]);
  const results = useMemo(() => {
    const q = query.trim().toLowerCase();
    return products.filter((p) => !q || p.name.toLowerCase().includes(q) || p.sku.toLowerCase().includes(q));
  }, [products, query]);

  const selected = Object.entries(lines).map(([id, qty]) => ({ p: byId.get(Number(id))!, qty }));
  const totals = calcTotals(selected.map(({ p, qty }) => ({ price: p.price, qty, ivaRate: p.ivaRate })));
  const overStock = selected.some(({ p, qty }) => qty > p.stock);

  const setQty = (id: number, qty: number) =>
    setLines((l) => {
      const next = { ...l };
      if (qty <= 0) delete next[id];
      else next[id] = qty;
      return next;
    });

  function submit() {
    setError(undefined);
    startTransition(async () => {
      const r = await createOrder({
        customerId: Number(customerId),
        notes,
        items: selected.map(({ p, qty }) => ({ productId: p.id, quantity: qty })),
      });
      if (r?.error) setError(r.error);
    });
  }

  return (
    <div className="grid gap-6 lg:grid-cols-[1fr_360px]">
      <Card>
        <CardHeader title="Productos" subtitle="Tocá un producto para agregarlo al pedido." />
        <div className="border-b border-linea p-4">
          <div className="relative">
            <Search className="pointer-events-none absolute top-1/2 left-3 size-4 -translate-y-1/2 text-gris" />
            <Input value={query} onChange={(e) => setQuery(e.target.value)} placeholder="Buscar producto" className="pl-9" />
          </div>
        </div>
        <ul className="max-h-[560px] divide-y divide-linea overflow-y-auto">
          {results.map((p) => {
            const qty = lines[p.id] ?? 0;
            const out = p.stock <= 0;
            return (
              <li key={p.id} className="flex items-center gap-3 px-4 py-3">
                <div className="min-w-0 flex-1">
                  <div className="truncate font-medium">{p.name}</div>
                  <div className="text-xs text-gris">
                    <span className="font-mono">{p.sku}</span> · {p.unit} ·{" "}
                    <span className={cn(out && "font-medium text-peligro")}>
                      {out ? "sin stock" : `${p.stock} en stock`}
                    </span>
                  </div>
                </div>
                <div className="tabular text-right text-sm">
                  {pesos(p.price)}
                  <div className="text-xs text-gris">+ IVA {p.ivaRate}%</div>
                </div>
                {qty === 0 ? (
                  <Button variant="secondary" size="sm" disabled={out} onClick={() => setQty(p.id, 1)} aria-label={`Agregar ${p.name}`}>
                    <Plus className="size-4" />
                  </Button>
                ) : (
                  <Stepper qty={qty} max={p.stock} onChange={(n) => setQty(p.id, n)} />
                )}
              </li>
            );
          })}
        </ul>
      </Card>

      <div className="space-y-4 lg:sticky lg:top-6 lg:self-start">
        <Card className="space-y-4 p-5">
          <Field label="Cliente">
            <Select value={customerId} onChange={(e) => setCustomerId(e.target.value)}>
              <option value="">Elegí un cliente</option>
              {customers.map((c) => (
                <option key={c.id} value={c.id}>
                  {c.name} · {c.zone}
                </option>
              ))}
            </Select>
          </Field>
          <Field label="Notas para el reparto">
            <Textarea rows={2} value={notes} onChange={(e) => setNotes(e.target.value)} placeholder="Ej.: entregar antes de las 10" />
          </Field>
        </Card>

        <Card>
          <CardHeader title="Resumen" subtitle={`${selected.length} ${selected.length === 1 ? "producto" : "productos"}`} />
          {selected.length === 0 ? (
            <p className="px-5 py-8 text-center text-sm text-gris">Todavía no agregaste productos.</p>
          ) : (
            <ul className="divide-y divide-linea">
              {selected.map(({ p, qty }) => (
                <li key={p.id} className="flex items-center gap-3 px-5 py-2.5 text-sm">
                  <div className="min-w-0 flex-1">
                    <div className="truncate">{p.name}</div>
                    <div className={cn("text-xs tabular", qty > p.stock ? "text-peligro" : "text-gris")}>
                      {qty} × {pesos(p.price)}
                      {qty > p.stock && ` · solo hay ${p.stock}`}
                    </div>
                  </div>
                  <span className="tabular">{pesos(p.price * qty)}</span>
                  <button onClick={() => setQty(p.id, 0)} className="text-gris hover:text-peligro" aria-label={`Quitar ${p.name}`}>
                    <Trash2 className="size-4" />
                  </button>
                </li>
              ))}
            </ul>
          )}
          <dl className="space-y-1.5 border-t border-linea px-5 py-4 text-sm tabular">
            <Row label="Subtotal" value={pesos2(totals.subtotal)} />
            {totals.iva10 > 0 && <Row label="IVA 10%" value={pesos2(totals.iva10)} />}
            {totals.iva22 > 0 && <Row label="IVA 22%" value={pesos2(totals.iva22)} />}
            <div className="flex justify-between pt-2 font-display text-lg font-bold">
              <dt>Total</dt>
              <dd>{pesos2(totals.total)}</dd>
            </div>
          </dl>
          <div className="space-y-3 border-t border-linea p-5">
            {error && <p className="rounded-lg bg-red-50 px-3 py-2 text-sm text-red-700">{error}</p>}
            <Button className="w-full" disabled={pending || !customerId || selected.length === 0 || overStock} onClick={submit}>
              {pending ? "Guardando…" : "Confirmar pedido"}
            </Button>
          </div>
        </Card>
      </div>
    </div>
  );
}

function Row({ label, value }: { label: string; value: string }) {
  return (
    <div className="flex justify-between text-gris">
      <dt>{label}</dt>
      <dd>{value}</dd>
    </div>
  );
}

function Stepper({ qty, max, onChange }: { qty: number; max: number; onChange: (n: number) => void }) {
  return (
    <div className="flex items-center rounded-lg border border-senal/40 bg-bruma/40">
      <button className="grid size-8 place-items-center text-senal" onClick={() => onChange(qty - 1)} aria-label="Restar uno">
        <Minus className="size-4" />
      </button>
      <input
        value={qty}
        onChange={(e) => onChange(Math.max(0, Math.trunc(Number(e.target.value)) || 0))}
        inputMode="numeric"
        className="tabular w-10 bg-transparent text-center text-sm font-semibold focus:outline-none"
        aria-label="Cantidad"
      />
      <button
        className="grid size-8 place-items-center text-senal disabled:opacity-40"
        onClick={() => onChange(qty + 1)}
        disabled={qty >= max}
        aria-label="Sumar uno"
      >
        <Plus className="size-4" />
      </button>
    </div>
  );
}
