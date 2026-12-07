# Demo · Sistema de stock y pedidos

Proyecto demo de [Pexo](https://pexouy.com): un sistema de stock y pedidos para una distribuidora mayorista **ficticia** (Los Ceibos). Todos los datos son inventados.

**Demo:** https://demo.pexouy.com · usuarios de prueba en la pantalla de login (contraseña `demo1234`).

## Qué hace

- **Catálogo** con stock por bulto, stock mínimo y alertas de faltantes. Filtros por categoría y búsqueda.
- **Pedidos** con estados (nuevo → preparando → entregado, o cancelado). El stock se descuenta al confirmar y vuelve si se cancela.
- **Panel** con ventas del mes, comparación con el mes anterior, ventas por mes, productos más vendidos, pedidos pendientes y ventas por vendedor.
- **IVA uruguayo** por producto (10 % mínima o 22 % básica), con desglose en cada pedido.
- **Exportar a Excel** productos y pedidos, respetando los filtros.
- **Roles:** admin (todo) y vendedor (toma pedidos, ve sus propias ventas, no edita productos).
- Remito imprimible, diseño adaptable al celular.
- La demo se reinicia cada noche (Vercel Cron) y el admin la puede restablecer a mano.

## Stack

Next.js 16 (App Router, Server Actions) · TypeScript · Postgres (Neon) · Drizzle ORM · Tailwind CSS 4 · ExcelJS · sesiones con JWT firmado (jose).

## Correr en local

```bash
cp .env.example .env     # completar DATABASE_URL y SESSION_SECRET
npm install
npm run db:migrate       # crea las tablas y carga los datos de ejemplo
npm run dev
```

`npm run db:reset` vuelve a cargar los datos de ejemplo desde cero.

## Deploy en Vercel

1. Importar el repo en Vercel (framework Next.js, todo por defecto).
2. En **Storage**, conectar una base **Neon** (carga `DATABASE_URL` sola).
3. En **Settings → Environment Variables**, agregar `SESSION_SECRET` y `CRON_SECRET` (textos aleatorios).
4. Redeploy. El build aplica las migraciones y, si la base está vacía, carga los datos.
5. En **Settings → Domains**, agregar `demo.pexouy.com`.
