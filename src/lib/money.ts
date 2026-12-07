export const round2 = (n: number) => Math.round(n * 100) / 100;

const fmt = new Intl.NumberFormat("es-UY", {
  style: "currency",
  currency: "UYU",
  currencyDisplay: "symbol",
  minimumFractionDigits: 0,
  maximumFractionDigits: 0,
});
const fmt2 = new Intl.NumberFormat("es-UY", {
  style: "currency",
  currency: "UYU",
  minimumFractionDigits: 2,
  maximumFractionDigits: 2,
});

/** $ 12.345 */
export const pesos = (n: number) => fmt.format(n).replace("UYU", "$").replace(/\s+/, " ");
/** $ 12.345,67 */
export const pesos2 = (n: number) => fmt2.format(n).replace("UYU", "$").replace(/\s+/, " ");

export const num = (n: number) => new Intl.NumberFormat("es-UY").format(n);

/** Calcula subtotal, IVA por tasa y total */
export function calcTotals(lines: { price: number; qty: number; ivaRate: number }[]) {
  let subtotal = 0;
  let iva10 = 0;
  let iva22 = 0;
  for (const l of lines) {
    const line = round2(l.price * l.qty);
    subtotal += line;
    if (l.ivaRate === 10) iva10 += line * 0.1;
    else iva22 += line * 0.22;
  }
  const iva = round2(iva10 + iva22);
  return { subtotal: round2(subtotal), iva10: round2(iva10), iva22: round2(iva22), iva, total: round2(subtotal + iva) };
}
