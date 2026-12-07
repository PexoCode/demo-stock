import type { NextRequest } from "next/server";
import { and, asc, eq, ilike, lt, or, type SQL } from "drizzle-orm";
import { db, schema } from "@/db";
import { getUser } from "@/lib/auth";
import { PESOS_FMT, buildWorkbook, xlsxResponse } from "@/lib/excel";

export async function GET(request: NextRequest) {
  if (!(await getUser())) return new Response("No autorizado", { status: 401 });
  const sp = request.nextUrl.searchParams;
  const q = sp.get("q")?.trim();
  const cat = Number(sp.get("cat")) || 0;
  const filters: SQL[] = [];
  if (q) filters.push(or(ilike(schema.products.name, `%${q}%`), ilike(schema.products.sku, `%${q}%`))!);
  if (cat) filters.push(eq(schema.products.categoryId, cat));
  if (sp.get("faltantes") === "1") filters.push(lt(schema.products.stock, schema.products.minStock));

  const rows = await db
    .select({
      sku: schema.products.sku,
      name: schema.products.name,
      category: schema.categories.name,
      unit: schema.products.unit,
      price: schema.products.price,
      ivaRate: schema.products.ivaRate,
      stock: schema.products.stock,
      minStock: schema.products.minStock,
      active: schema.products.active,
    })
    .from(schema.products)
    .innerJoin(schema.categories, eq(schema.categories.id, schema.products.categoryId))
    .where(filters.length ? and(...filters) : undefined)
    .orderBy(asc(schema.products.sku));

  const buf = await buildWorkbook(
    "Productos",
    "Listado de productos y stock",
    [
      { header: "Código", key: "sku", width: 12 },
      { header: "Producto", key: "name", width: 32 },
      { header: "Categoría", key: "category", width: 20 },
      { header: "Presentación", key: "unit", width: 14 },
      { header: "Precio sin IVA", key: "price", width: 15, numFmt: PESOS_FMT },
      { header: "IVA %", key: "ivaRate", width: 8 },
      { header: "Precio con IVA", key: "priceIva", width: 15, numFmt: PESOS_FMT },
      { header: "Stock", key: "stock", width: 9 },
      { header: "Mínimo", key: "minStock", width: 9 },
      { header: "Estado", key: "estado", width: 14 },
    ],
    rows.map((r) => ({
      ...r,
      priceIva: Math.round(r.price * (1 + r.ivaRate / 100) * 100) / 100,
      estado: !r.active ? "Inactivo" : r.stock <= 0 ? "Sin stock" : r.stock < r.minStock ? "Bajo mínimo" : "OK",
    })),
  );
  return xlsxResponse(buf, `productos-${new Date().toISOString().slice(0, 10)}.xlsx`);
}
