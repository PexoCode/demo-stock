export function DistribuidoraMark({ className = "" }: { className?: string }) {
  return (
    <div className={`flex items-center gap-2.5 ${className}`}>
      <div className="grid size-9 place-items-center rounded-lg bg-senal font-display text-sm font-bold text-white">
        LC
      </div>
      <div className="leading-tight">
        <div className="font-display text-[15px] font-bold">Los Ceibos</div>
        <div className="text-xs opacity-70">Distribuidora mayorista</div>
      </div>
    </div>
  );
}
