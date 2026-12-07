import "server-only";
import ExcelJS from "exceljs";

export type Column = { header: string; key: string; width: number; numFmt?: string };

export async function buildWorkbook(sheetName: string, title: string, columns: Column[], rows: Record<string, unknown>[]) {
  const wb = new ExcelJS.Workbook();
  wb.creator = "Demo de Pexo";
  wb.created = new Date();
  const ws = wb.addWorksheet(sheetName, { views: [{ state: "frozen", ySplit: 3 }] });

  ws.mergeCells(1, 1, 1, columns.length);
  ws.getCell(1, 1).value = title;
  ws.getCell(1, 1).font = { bold: true, size: 14, color: { argb: "FF14162B" } };
  ws.mergeCells(2, 1, 2, columns.length);
  ws.getCell(2, 1).value = `Distribuidora Los Ceibos (datos ficticios) · Exportado el ${new Date().toLocaleString("es-UY", { timeZone: "America/Montevideo" })}`;
  ws.getCell(2, 1).font = { size: 9, color: { argb: "FF6B6D80" } };

  ws.columns = columns.map((c) => ({ key: c.key, width: c.width }));
  const header = ws.getRow(3);
  columns.forEach((c, i) => {
    const cell = header.getCell(i + 1);
    cell.value = c.header;
    cell.font = { bold: true, color: { argb: "FFFFFFFF" } };
    cell.fill = { type: "pattern", pattern: "solid", fgColor: { argb: "FF3D5AFE" } };
    cell.alignment = { vertical: "middle" };
  });
  header.height = 20;

  for (const r of rows) ws.addRow(r);
  columns.forEach((c, i) => {
    if (c.numFmt) ws.getColumn(i + 1).numFmt = c.numFmt;
  });
  ws.autoFilter = { from: { row: 3, column: 1 }, to: { row: 3, column: columns.length } };

  return Buffer.from(await wb.xlsx.writeBuffer());
}

export function xlsxResponse(buf: Buffer, filename: string) {
  return new Response(new Uint8Array(buf), {
    headers: {
      "Content-Type": "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet",
      "Content-Disposition": `attachment; filename="${filename}"`,
      "Cache-Control": "no-store",
    },
  });
}

export const PESOS_FMT = '"$" #,##0.00';
