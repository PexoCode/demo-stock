import { LogOut } from "lucide-react";
import { DemoBanner } from "@/components/demo-banner";
import { DistribuidoraMark } from "@/components/brand";
import { Nav } from "@/components/nav";
import { requireUser } from "@/lib/auth";
import { getNavCounts } from "@/lib/queries";
import { logout } from "@/actions/auth";

export default async function AppLayout({ children }: LayoutProps<"/">) {
  const user = await requireUser();
  const counts = await getNavCounts();

  return (
    <>
      <DemoBanner />
      <div className="flex flex-1 flex-col lg:flex-row">
        <aside className="no-print bg-tinta text-white lg:sticky lg:top-0 lg:flex lg:h-screen lg:w-60 lg:shrink-0 lg:flex-col">
          <div className="flex items-center justify-between gap-3 px-4 py-3 lg:px-5 lg:py-6">
            <DistribuidoraMark />
            <form action={logout} className="lg:hidden">
              <button className="rounded-lg p-2 text-white/70 hover:bg-white/10" aria-label="Salir">
                <LogOut className="size-4" />
              </button>
            </form>
          </div>
          <div className="px-3 pb-3 lg:flex-1">
            <Nav {...counts} />
          </div>
          <div className="hidden border-t border-white/10 p-4 lg:block">
            <div className="text-sm font-medium">{user.name}</div>
            <div className="mt-0.5 flex items-center justify-between text-xs text-white/60">
              <span className="font-mono uppercase tracking-wider text-senal-claro">
                {user.role === "admin" ? "Admin" : "Vendedor"}
              </span>
              <form action={logout}>
                <button className="flex items-center gap-1.5 hover:text-white">
                  <LogOut className="size-3.5" /> Salir
                </button>
              </form>
            </div>
          </div>
        </aside>
        <main className="min-w-0 flex-1">
          <div className="mx-auto max-w-6xl px-4 py-6 sm:px-6 lg:px-10 lg:py-10">{children}</div>
        </main>
      </div>
    </>
  );
}
