"use client";

import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import { useState } from "react";
import {
  LayoutDashboard,
  Package,
  Tags,
  Layers3,
  ShoppingCart,
  PartyPopper,
  Settings2,
  ScrollText,
  Users,
  LogOut,
  Store,
  Menu,
  X,
} from "lucide-react";

type Props = {
  name: string;
  email: string;
  role: "ADMIN" | "STAFF";
  children: React.ReactNode;
};

const links = [
  { href: "/admin", label: "Resumen", icon: LayoutDashboard },
  { href: "/admin/productos", label: "Productos", icon: Package },
  { href: "/admin/categorias", label: "Categorías", icon: Tags },
  { href: "/admin/combos", label: "Combos", icon: Layers3 },
  { href: "/admin/pedidos", label: "Pedidos", icon: ShoppingCart },
  { href: "/admin/festividades", label: "Festividades", icon: PartyPopper },
  { href: "/admin/configuracion", label: "Configuración", icon: Settings2 },
  { href: "/admin/auditoria", label: "Auditoría", icon: ScrollText },
  { href: "/admin/usuarios", label: "Usuarios", icon: Users, adminOnly: true },
];

export function AdminShell({ name, email, role, children }: Props) {
  const pathname = usePathname();
  const router = useRouter();
  const [menuOpen, setMenuOpen] = useState(false);
  const [loggingOut, setLoggingOut] = useState(false);
  const [logoutError, setLogoutError] = useState("");

  const visible = links.filter((link) => !link.adminOnly || role === "ADMIN");

  async function logout() {
    setLoggingOut(true);
    setLogoutError("");
    try {
      const response = await fetch("/api/auth/logout", { method: "POST" });
      if (!response.ok) throw new Error("No se pudo cerrar la sesión");
      router.push("/admin/login");
    } catch (cause) {
      setLogoutError(cause instanceof Error ? cause.message : "Error al cerrar sesión");
      setLoggingOut(false);
    }
  }

  const nav = (
    <nav className="flex flex-col gap-1" aria-label="Navegación del panel">
      {visible.map((link) => {
        const active = pathname === link.href;
        const Icon = link.icon;
        return (
          <Link
            key={link.href}
            href={link.href}
            onClick={() => setMenuOpen(false)}
            className={`flex min-h-11 items-center gap-3 rounded-xl px-3 text-sm font-bold transition ${
              active
                ? "bg-[var(--accent-primary)] text-[#0b0a14]"
                : "muted-text hover:bg-[var(--surface-2)] hover:text-[var(--text-main)]"
            }`}
          >
            <Icon size={17} className="shrink-0" />
            {link.label}
          </Link>
        );
      })}
    </nav>
  );

  return (
    <div className="min-h-screen">
      <aside className="fixed inset-y-0 left-0 hidden w-60 flex-col border-r border-[var(--border-color)] bg-[var(--bg-hero)] p-4 lg:flex">
        <Link href="/" className="mb-8 flex items-center gap-2 px-2">
          <span className="flex h-9 w-9 items-center justify-center rounded-xl bg-[var(--accent-primary)] font-black text-[#0b0a14]">
            M
          </span>
          <span className="leading-tight">
            <span className="block text-sm font-black">Kiosco Matoba</span>
            <span className="accent-text block text-[10px] font-bold tracking-[0.2em]">
              ADMIN 24HS
            </span>
          </span>
        </Link>
        {nav}
        <div className="surface-card mt-auto rounded-xl p-3">
          <p className="truncate text-xs font-bold">{name}</p>
          <p className="muted-text truncate text-[10px]">{email}</p>
          <button
            type="button"
            onClick={logout}
            disabled={loggingOut}
            className="muted-text mt-3 flex min-h-10 w-full items-center gap-2 rounded-lg px-2 text-xs font-bold hover:bg-[var(--surface-2)]"
          >
            <LogOut size={14} /> Cerrar sesión
          </button>
          {logoutError && (
            <p role="alert" className="mt-2 text-xs font-semibold text-red-400">
              {logoutError}
            </p>
          )}
        </div>
      </aside>

      <div className="lg:pl-60">
        <header className="sticky top-0 z-30 border-b border-[var(--border-color)] bg-[var(--bg-page)]/95 backdrop-blur-md">
          <div className="flex items-center justify-between gap-3 px-4 py-3">
            <div className="flex min-w-0 items-center gap-2">
              <button
                type="button"
                onClick={() => setMenuOpen((open) => !open)}
                className="btn-outline flex h-11 w-11 items-center justify-center rounded-xl lg:hidden"
                aria-label="Abrir menú"
              >
                {menuOpen ? <X size={18} /> : <Menu size={18} />}
              </button>
              <div className="min-w-0">
                <p className="promo-text text-[10px] font-black uppercase tracking-[0.2em]">
                  Panel administrativo
                </p>
                <p className="truncate text-sm font-black">
                  Hola, {name.split(" ")[0]} 👋
                </p>
              </div>
            </div>
            <div className="flex items-center gap-2">
              <Link
                href="/"
                className="btn-outline hidden min-h-11 items-center gap-2 rounded-xl px-3 text-xs font-bold sm:flex"
              >
                <Store size={15} /> Ver tienda
              </Link>
              <button
                type="button"
                onClick={logout}
                disabled={loggingOut}
                className="btn-outline flex h-11 w-11 items-center justify-center rounded-xl lg:hidden"
                aria-label="Cerrar sesión"
              >
                <LogOut size={16} />
              </button>
            </div>
          </div>

          <div className="no-scrollbar flex gap-1 overflow-x-auto border-t border-[var(--border-color)] px-3 py-2 lg:hidden">
            {visible.map((link) => {
              const active = pathname === link.href;
              const Icon = link.icon;
              return (
                <Link
                  key={link.href}
                  href={link.href}
                  className={`flex min-h-10 shrink-0 items-center gap-1.5 rounded-full px-3 text-xs font-bold ${
                    active ? "btn-primary" : "btn-outline"
                  }`}
                >
                  <Icon size={14} /> {link.label}
                </Link>
              );
            })}
          </div>

          {menuOpen && (
            <div className="surface-card anim-fade-in absolute inset-x-3 top-full rounded-2xl p-3 shadow-2xl lg:hidden">
              {nav}
            </div>
          )}
        </header>

        <main className="mx-auto max-w-7xl px-4 py-6 pb-24 lg:pb-8">{children}</main>
      </div>
    </div>
  );
}
