"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { LayoutDashboard, Package, ClipboardList, Users } from "lucide-react";
import { cn } from "./ui";

const LINKS = [
  { href: "/", label: "Panel", icon: LayoutDashboard },
  { href: "/pedidos", label: "Pedidos", icon: ClipboardList },
  { href: "/productos", label: "Productos", icon: Package },
  { href: "/clientes", label: "Clientes", icon: Users },
];

export function Nav({ alertCount, openOrders }: { alertCount: number; openOrders: number }) {
  const pathname = usePathname();
  const isActive = (href: string) => (href === "/" ? pathname === "/" : pathname.startsWith(href));
  const badge = (href: string) =>
    href === "/productos" && alertCount > 0 ? (
      <span className="ml-auto rounded-full bg-amber-400 px-1.5 text-[11px] font-semibold text-tinta">{alertCount}</span>
    ) : href === "/pedidos" && openOrders > 0 ? (
      <span className="ml-auto rounded-full bg-senal px-1.5 text-[11px] font-semibold text-white">{openOrders}</span>
    ) : null;

  return (
    <nav className="flex gap-1 overflow-x-auto lg:flex-col">
      {LINKS.map(({ href, label, icon: Icon }) => (
        <Link
          key={href}
          href={href}
          className={cn(
            "flex shrink-0 items-center gap-3 rounded-lg px-3 py-2 text-sm font-medium transition-colors",
            isActive(href) ? "bg-white/10 text-white" : "text-white/65 hover:bg-white/5 hover:text-white",
          )}
        >
          <Icon className="size-4" aria-hidden />
          {label}
          {badge(href)}
        </Link>
      ))}
    </nav>
  );
}
