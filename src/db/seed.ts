import { sql } from "drizzle-orm";
import bcrypt from "bcryptjs";
import type { PostgresJsDatabase } from "drizzle-orm/postgres-js";
import * as schema from "./schema";
import { round2 } from "../lib/money";

type DB = PostgresJsDatabase<typeof schema>;

export const DEMO_PASSWORD = "demo1234";

export const DEMO_USERS = [
  { name: "Lucía Pereira", email: "admin@demo.pexouy.com", role: "admin" as const },
  { name: "Martín Suárez", email: "vendedor@demo.pexouy.com", role: "vendedor" as const },
  { name: "Carolina Méndez", email: "carolina@demo.pexouy.com", role: "vendedor" as const },
];

const CATEGORIES = ["Almacén", "Bebidas", "Limpieza", "Lácteos y frescos", "Golosinas y snacks"];

// [sku, nombre, categoría, presentación, precio sin IVA, IVA, stock, mínimo]
const PRODUCTS: [string, string, number, string, number, number, number, number][] = [
  ["ALM-001", "Yerba mate 1 kg", 0, "Fardo x 10", 2390, 10, 84, 30],
  ["ALM-002", "Arroz blanco 1 kg", 0, "Fardo x 10", 590, 10, 140, 40],
  ["ALM-003", "Fideos tallarín 500 g", 0, "Caja x 20", 860, 10, 96, 30],
  ["ALM-004", "Aceite de girasol 900 ml", 0, "Caja x 12", 1150, 10, 22, 25],
  ["ALM-005", "Harina 000 1 kg", 0, "Fardo x 10", 420, 10, 75, 30],
  ["ALM-006", "Azúcar blanca 1 kg", 0, "Fardo x 10", 520, 10, 160, 40],
  ["ALM-007", "Sal fina 500 g", 0, "Caja x 20", 340, 10, 58, 15],
  ["ALM-008", "Polenta 500 g", 0, "Caja x 20", 610, 10, 12, 15],
  ["ALM-009", "Tomate triturado 1 L", 0, "Caja x 12", 690, 22, 48, 20],
  ["ALM-010", "Arvejas en lata 300 g", 0, "Caja x 24", 780, 22, 36, 15],
  ["ALM-011", "Atún al natural 170 g", 0, "Caja x 24", 2280, 22, 9, 12],
  ["ALM-012", "Mayonesa 500 g", 0, "Caja x 12", 980, 22, 44, 15],
  ["ALM-013", "Café molido 250 g", 0, "Caja x 12", 1890, 22, 31, 10],
  ["BEB-001", "Agua mineral sin gas 2 L", 1, "Pack x 6", 210, 22, 220, 60],
  ["BEB-002", "Agua mineral con gas 2 L", 1, "Pack x 6", 225, 22, 130, 40],
  ["BEB-003", "Refresco cola 2,25 L", 1, "Pack x 6", 520, 22, 18, 40],
  ["BEB-004", "Refresco naranja 2,25 L", 1, "Pack x 6", 480, 22, 66, 25],
  ["BEB-005", "Cerveza rubia lata 473 ml", 1, "Pack x 24", 1490, 22, 54, 20],
  ["BEB-006", "Vino tinto Tannat 750 ml", 1, "Caja x 6", 1080, 22, 38, 12],
  ["BEB-007", "Jugo de naranja 1 L", 1, "Caja x 12", 730, 22, 27, 15],
  ["LIM-001", "Detergente 750 ml", 2, "Caja x 12", 840, 22, 52, 20],
  ["LIM-002", "Lavandina 2 L", 2, "Caja x 8", 470, 22, 61, 20],
  ["LIM-003", "Jabón en polvo 800 g", 2, "Caja x 12", 1560, 22, 7, 10],
  ["LIM-004", "Papel higiénico x 4 rollos", 2, "Bolsón x 12", 1120, 22, 45, 15],
  ["LIM-005", "Esponja multiuso", 2, "Caja x 24", 390, 22, 70, 20],
  ["LAC-001", "Leche larga vida 1 L", 3, "Caja x 12", 520, 10, 88, 40],
  ["LAC-002", "Dulce de leche 1 kg", 3, "Caja x 6", 1240, 10, 29, 12],
  ["LAC-003", "Manteca 200 g", 3, "Caja x 20", 1580, 10, 33, 10],
  ["LAC-004", "Queso rallado 150 g", 3, "Caja x 20", 1720, 22, 14, 10],
  ["GOL-001", "Galletitas al agua 140 g", 4, "Caja x 30", 960, 22, 41, 15],
  ["GOL-002", "Alfajor de chocolate", 4, "Caja x 24", 640, 22, 63, 20],
  ["GOL-003", "Papas fritas 120 g", 4, "Caja x 20", 1180, 22, 4, 10],
];

// Clientes ficticios
const CUSTOMERS: [string, string, string, string, string][] = [
  ["Almacén Don Julio", "Almacén", "Av. Brasil 2841", "Pocitos", "099 412 008"],
  ["Autoservicio El Trébol", "Autoservicio", "Av. Italia 4512", "Malvín", "098 552 310"],
  ["Kiosco La Parada", "Kiosco", "Av. 18 de Julio 1983", "Cordón", "091 220 451"],
  ["Restorán La Fonda del Puerto", "Restorán", "Piedras 377", "Ciudad Vieja", "092 778 104"],
  ["Minimercado Las Acacias", "Autoservicio", "Av. Gral. Flores 3720", "La Blanqueada", "099 301 776"],
  ["Almacén y Bar El Tero", "Almacén", "Camino Carrasco 6210", "Carrasco Norte", "097 645 902"],
  ["Despensa Doña Rosa", "Almacén", "Av. Millán 4100", "Prado", "094 118 337"],
  ["Autoservicio Punta Gorda", "Autoservicio", "Rambla República de México 5520", "Punta Gorda", "098 903 221"],
  ["Kiosco El Faro", "Kiosco", "Rambla Gandhi 640", "Punta Carretas", "091 556 780"],
  ["Parrillada Los Teros", "Restorán", "Av. Agraciada 2870", "Aguada", "092 334 615"],
  ["Almacén La Esquinita", "Almacén", "Av. Rivera 3315", "Buceo", "099 870 442"],
  ["Supermercado Barrio Sur", "Autoservicio", "Durazno 1120", "Barrio Sur", "097 212 908"],
  ["Cantina Club Atlético", "Restorán", "Larrañaga 2950", "Jacinto Vera", "094 667 201"],
  ["Autoservicio Solymar", "Autoservicio", "Av. Giannattasio km 23", "Solymar", "098 441 563"],
  ["Kiosco Plaza Cagancha", "Kiosco", "Plaza Cagancha 1145", "Centro", "091 908 334"],
  ["Almacén Las Piedras", "Almacén", "Av. de Las Instrucciones 980", "Las Piedras", "099 556 017"],
];

function mulberry32(seed: number) {
  return function () {
    let t = (seed += 0x6d2b79f5);
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

function fakeRut(i: number) {
  // RUT ficticio, claramente de ejemplo
  return `21 ${String(100000 + i * 731).padStart(6, "0")} 001${(i % 9) + 1}`;
}

export async function seedDemo(db: DB, now = new Date()) {
  const rand = mulberry32(20261207);
  const pick = <T,>(arr: T[]) => arr[Math.floor(rand() * arr.length)];

  await db.execute(
    sql`TRUNCATE order_items, orders, products, categories, customers, users RESTART IDENTITY CASCADE`,
  );

  const hash = await bcrypt.hash(DEMO_PASSWORD, 8);
  const users = await db
    .insert(schema.users)
    .values(DEMO_USERS.map((u) => ({ ...u, passwordHash: hash })))
    .returning();

  const cats = await db
    .insert(schema.categories)
    .values(CATEGORIES.map((name) => ({ name })))
    .returning();

  const prods = await db
    .insert(schema.products)
    .values(
      PRODUCTS.map(([sku, name, cat, unit, price, ivaRate, stock, minStock]) => ({
        sku,
        name,
        categoryId: cats[cat].id,
        unit,
        price,
        ivaRate,
        stock,
        minStock,
      })),
    )
    .returning();

  const custs = await db
    .insert(schema.customers)
    .values(
      CUSTOMERS.map(([name, kind, address, zone, phone], i) => ({
        name,
        kind,
        address,
        zone,
        phone,
        rut: fakeRut(i + 1),
      })),
    )
    .returning();

  // Productos "populares" pesan más
  const weights = prods.map((p, i) => (i % 5 === 0 ? 4 : i % 3 === 0 ? 2.5 : 1));
  const totalWeight = weights.reduce((a, b) => a + b, 0);
  const weightedProduct = () => {
    let r = rand() * totalWeight;
    for (let i = 0; i < prods.length; i++) {
      r -= weights[i];
      if (r <= 0) return prods[i];
    }
    return prods[prods.length - 1];
  };

  const sellers = users;
  // Desde el primer día de hace 5 meses, para tener 6 meses completos de historia
  const start = new Date(Date.UTC(now.getUTCFullYear(), now.getUTCMonth() - 5, 1, 12));
  const DAYS = Math.floor((now.getTime() - start.getTime()) / 86400000);
  const orderRows: (typeof schema.orders.$inferInsert)[] = [];
  const itemsPerOrder: (Omit<typeof schema.orderItems.$inferInsert, "orderId">)[][] = [];

  for (let d = DAYS; d >= 0; d--) {
    const day = new Date(now.getTime() - d * 86400000);
    const dow = day.getUTCDay();
    if (dow === 0) continue; // domingo sin pedidos
    // Más pedidos a medida que el negocio crece y los viernes
    const growth = 1 + (DAYS - d) / DAYS / 2;
    const base = dow === 6 ? 2 : dow === 5 ? 6 : 4;
    const count = Math.max(1, Math.round((base + rand() * 3) * growth));

    for (let k = 0; k < count; k++) {
      // Horario 8 a 18 h Montevideo (UTC-3)
      const created = new Date(day);
      created.setUTCHours(11 + Math.floor(rand() * 10), Math.floor(rand() * 60), 0, 0);
      if (created > now) continue;

      const nItems = 2 + Math.floor(rand() * 5);
      const used = new Set<number>();
      const items: (Omit<typeof schema.orderItems.$inferInsert, "orderId">)[] = [];
      let subtotal = 0;
      let iva = 0;
      for (let j = 0; j < nItems; j++) {
        const p = weightedProduct();
        if (used.has(p.id)) continue;
        used.add(p.id);
        const qty = 1 + Math.floor(rand() * (p.price < 700 ? 10 : 5));
        const line = round2(p.price * qty);
        subtotal += line;
        iva += (line * p.ivaRate) / 100;
        items.push({
          productId: p.id,
          quantity: qty,
          unitPrice: p.price,
          ivaRate: p.ivaRate,
          lineTotal: line,
        });
      }

      let status: schema.OrderStatus = "entregado";
      if (d === 0) status = rand() < 0.65 ? "nuevo" : "preparando";
      else if (d === 1) status = rand() < 0.3 ? "nuevo" : rand() < 0.6 ? "preparando" : "entregado";
      else if (d === 2) status = rand() < 0.3 ? "preparando" : "entregado";
      if (d > 0 && rand() < 0.03) status = "cancelado";

      const updated = new Date(
        Math.min(now.getTime(), created.getTime() + (status === "entregado" ? 20 : 2) * 3600000),
      );

      orderRows.push({
        customerId: pick(custs).id,
        sellerId: rand() < 0.15 ? sellers[0].id : rand() < 0.55 ? sellers[1].id : sellers[2].id,
        status,
        notes: rand() < 0.15 ? pick(["Entregar antes de las 10", "Llamar al llegar", "Pasar por la puerta de atrás", "Paga contra entrega"]) : "",
        subtotal: round2(subtotal),
        iva: round2(iva),
        total: round2(subtotal + iva),
        createdAt: created,
        updatedAt: updated,
      });
      itemsPerOrder.push(items);
    }
  }

  // Insertar en tandas
  const BATCH = 200;
  for (let i = 0; i < orderRows.length; i += BATCH) {
    const inserted = await db
      .insert(schema.orders)
      .values(orderRows.slice(i, i + BATCH))
      .returning({ id: schema.orders.id });
    const items = inserted.flatMap((o, j) =>
      itemsPerOrder[i + j].map((it) => ({ ...it, orderId: o.id })),
    );
    if (items.length) await db.insert(schema.orderItems).values(items);
  }

  return { users: users.length, products: prods.length, customers: custs.length, orders: orderRows.length };
}
