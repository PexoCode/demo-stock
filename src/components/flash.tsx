import { CheckCircle2 } from "lucide-react";

const MESSAGES: Record<string, string> = {
  creado: "Producto creado.",
  guardado: "Cambios guardados.",
  pedido: "Pedido creado. El stock ya se descontó.",
  reiniciado: "Datos de la demo restablecidos.",
};

export function Flash({ ok }: { ok?: string | string[] }) {
  const msg = typeof ok === "string" ? MESSAGES[ok] : undefined;
  if (!msg) return null;
  return (
    <div className="mb-4 flex items-center gap-2 rounded-xl border border-emerald-200 bg-emerald-50 px-4 py-3 text-sm text-emerald-800">
      <CheckCircle2 className="size-4" /> {msg}
    </div>
  );
}
