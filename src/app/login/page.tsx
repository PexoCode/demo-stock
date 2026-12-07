import type { Metadata } from "next";
import { DemoBanner } from "@/components/demo-banner";
import { DistribuidoraMark } from "@/components/brand";
import { LoginForm } from "./login-form";

export const metadata: Metadata = { title: "Entrar" };

const FEATURES = [
  "Catálogo con stock y alertas de faltantes",
  "Pedidos por estado: nuevo, preparando, entregado",
  "Panel con ventas del mes y productos más vendidos",
  "Exportación a Excel y usuarios con roles",
];

export default function LoginPage() {
  return (
    <>
      <DemoBanner />
      <main className="grid flex-1 lg:grid-cols-2">
        <section className="relative hidden overflow-hidden bg-tinta p-12 text-white lg:flex lg:flex-col lg:justify-between">
          <DistribuidoraMark />
          <div className="max-w-md">
            <p className="font-mono text-xs uppercase tracking-widest text-senal-claro">Sistema de gestión</p>
            <h1 className="mt-3 font-display text-4xl font-bold leading-tight">
              Stock y pedidos de la distribuidora, en un solo lugar.
            </h1>
            <ul className="mt-8 space-y-3 text-white/80">
              {FEATURES.map((f) => (
                <li key={f} className="flex gap-3">
                  <span className="mt-2 size-1.5 shrink-0 bg-senal-claro" aria-hidden />
                  {f}
                </li>
              ))}
            </ul>
          </div>
          <a href="https://pexouy.com" className="flex items-center gap-3 text-sm text-white/60 hover:text-white">
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img src="/pexo-logo-negativo.svg" alt="Pexo" className="h-6 w-auto" />
            Software a medida, hecho en Uruguay
          </a>
        </section>
        <section className="flex items-center justify-center px-5 py-10 sm:px-10">
          <div className="w-full max-w-md">
            <DistribuidoraMark className="mb-8 lg:hidden" />
            <h2 className="font-display text-2xl font-bold">Entrar al sistema</h2>
            <p className="mt-1 mb-8 text-sm text-gris">
              Es una demo con datos ficticios. Elegí un rol para ver qué puede hacer cada usuario.
            </p>
            <LoginForm />
          </div>
        </section>
      </main>
    </>
  );
}
