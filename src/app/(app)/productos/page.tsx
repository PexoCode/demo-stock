import type { Metadata } from "next";
import Link from "next/link";
import { and, asc, eq, ilike, lt, or, type SQL } from "drizzle-orm";
import { AlertTriangle, Download, Plus, Search } from "lucide-react";
import { db, schema } from "@/db";
import { requireUser } from "@/lib/auth";
import { pesos } from "@/lib/money";
import { Card, Input, LinkButton, PageHeader, Select, StockBadge, Table, buttonClass, cn, td, th } from "@/components/ui";
import { Flash } from "@/components/flash";

export const metadata: Metadata = { title: "Productos" };

export default async function ProductosPage({ searchParams }: PageProps<"/productos">) {
  const user = await requireUser();
  const sp = await searchParams;
  const q = typeof sp.q === "string" ? sp.q.trim() : "";
  const cat = typeof sp.cat === "string" ? Number(sp.cat) : 0;
  const faltantes = sp.faltantes === "1";

  const filters: SQL[] = [];
  if (q) filters.push(or(ilike(schema.products.name, `%${q}%`), ilike(schema.products.sku, `%${q}%`))!);
  if (cat) filters.push(eq(schema.products.categoryId, cat));
  if (faltantes) filters.push(lt(schema.products.stock, schema.products.minStock));

  const [rows, cats, alerts] = await Promise.all([
    db
      .select({
        id: schema.products.id,
        sku: schema.products.sku,
        name: schema.products.name,
        unit: schema.products.unit,
        price: schema.products.price,
        ivaRate: schema.products.ivaRate,
        stock: schema.products.stock,
        minStock: schema.products.minStock,
        active: schema.products.active,
        category: schema.categories.name,
      })
      .from(schema.products)
      .innerJoin(schema.categories, eq(schema.categories.id, schema.products.categoryId))
      .where(filters.length ? and(...filters) : undefined)
      .orderBy(asc(schema.products.sku)),
    db.select().from(schema.categories).orderBy(asc(schema.categories.name)),
    db
      .select({ id: schema.products.id })
      .from(schema.products)
      .where(and(eq(schema.products.active, true), lt(schema.products.stock, schema.products.minStock))),
  ]);

  const isAdmin = user.role === "admin";
  const exportQs = new URLSearchParams({ ...(q && { q }), ...(cat && { cat: String(cat) }), ...(faltantes && { faltantes: "1" }) });

  return (
    <>
      <PageHeader
        title="Productos"
        subtitle={`${rows.length} productos · precios por bulto, sin IVA`}
        actions={
          <>
            <a href={`/api/export/productos?${exportQs}`} className={buttonClass("secondary")}>
              <Download className="size-4" /> Exportar a Excel
            </a>
            {isAdmin && (
              <LinkButton href="/productos/nuevo">
                <Plus className="size-4" /> Nuevo producto
              </LinkButton>
            )}
          </>
        }
      />
      <Flash ok={sp.ok} />

      {alerts.length > 0 && !faltantes && (
        <Link
          href="/productos?faltantes=1"
          className="mb-4 flex items-center gap-3 rounded-xl border border-amber-200 bg-amber-50 px-4 py-3 text-sm text-amber-900 hover:bg-amber-100"
        >
          <AlertTriangle className="size-4 shrink-0" />
          <span>
            <strong>{alerts.length} productos</strong> están por debajo del stock mínimo.
          </span>
          <span className="ml-auto font-medium">Ver faltantes →</span>
        </Link>
      )}

      <Card>
        <form className="flex flex-wrap items-center gap-2 border-b border-linea p-4">
          <div className="relative min-w-52 flex-1">
            <Search className="pointer-events-none absolute top-1/2 left-3 size-4 -translate-y-1/2 text-gris" />
            <Input name="q" defaultValue={q} placeholder="Buscar por nombre o código" className="pl-9" />
          </div>
          <Select name="cat" defaultValue={cat || ""} className="w-auto">
            <option value="">Todas las categorías</option>
            {cats.map((c) => (
              <option key={c.id} value={c.id}>
                {c.name}
              </option>
            ))}
          </Select>
          <label className="flex h-10 items-center gap-2 rounded-lg border border-linea bg-white px-3 text-sm">
            <input type="checkbox" name="faltantes" value="1" defaultChecked={faltantes} className="accent-senal" />
            Solo faltantes
          </label>
          <button className={buttonClass("primary")}>Filtrar</button>
          {(q || cat || faltantes) && (
            <Link href="/productos" className={buttonClass("ghost")}>
              Limpiar
            </Link>
          )}
        </form>
        <Table>
          <thead>
            <tr>
              <th className={th}>Código</th>
              <th className={th}>Producto</th>
              <th className={cn(th, "hidden md:table-cell")}>Categoría</th>
              <th className={cn(th, "text-right")}>Precio</th>
              <th className={cn(th, "text-right hidden sm:table-cell")}>IVA</th>
              <th className={cn(th, "text-right")}>Stock</th>
              <th className={th}>Estado</th>
            </tr>
          </thead>
          <tbody>
            {rows.map((p) => {
              const low = p.stock < p.minStock;
              return (
                <tr key={p.id} className={cn("hover:bg-papel/60", !p.active && "opacity-50")}>
                  <td className={cn(td, "font-mono text-xs text-gris")}>{p.sku}</td>
                  <td className={td}>
                    {isAdmin ? (
                      <Link href={`/productos/${p.id}`} className="font-medium hover:text-senal">
                        {p.name}
                      </Link>
                    ) : (
                      <span className="font-medium">{p.name}</span>
                    )}
                    <div className="text-xs text-gris">{p.unit}{!p.active && " · inactivo"}</div>
                  </td>
                  <td className={cn(td, "hidden text-gris md:table-cell")}>{p.category}</td>
                  <td className={cn(td, "tabular text-right")}>{pesos(p.price)}</td>
                  <td className={cn(td, "tabular hidden text-right text-gris sm:table-cell")}>{p.ivaRate}%</td>
                  <td className={cn(td, "tabular text-right")}>
                    <span className={cn("font-semibold", low && "text-peligro")}>{p.stock}</span>
                    <div className="text-xs text-gris">mín. {p.minStock}</div>
                  </td>
                  <td className={td}>
                    <StockBadge stock={p.stock} min={p.minStock} />
                  </td>
                </tr>
              );
            })}
            {rows.length === 0 && (
              <tr>
                <td colSpan={7} className={cn(td, "py-12 text-center text-gris")}>
                  No hay productos con esos filtros.
                </td>
              </tr>
            )}
          </tbody>
        </Table>
      </Card>
    </>
  );
}
