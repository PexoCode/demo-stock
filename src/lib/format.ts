export const orderNumber = (id: number) => `P-${String(id).padStart(5, "0")}`;

const TZ = "America/Montevideo";
const dateFmt = new Intl.DateTimeFormat("es-UY", { timeZone: TZ, day: "2-digit", month: "2-digit", year: "numeric" });
const dateTimeFmt = new Intl.DateTimeFormat("es-UY", {
  timeZone: TZ,
  day: "2-digit",
  month: "2-digit",
  hour: "2-digit",
  minute: "2-digit",
  hourCycle: "h23",
});
const monthFmt = new Intl.DateTimeFormat("es-UY", { timeZone: TZ, month: "long", year: "numeric" });

export const fecha = (d: Date) => dateFmt.format(d);
export const fechaHora = (d: Date) => dateTimeFmt.format(d).replace(",", "");
export const mes = (d: Date) => {
  return monthFmt.format(d);
};
