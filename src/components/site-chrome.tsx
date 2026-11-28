"use client";

import dynamic from "next/dynamic";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { useEffect, useState } from "react";
import {
  Home,
  Search,
  Tag,
  Grid2X2,
  ShoppingBag,
  MapPin,
  MessageCircle,
  Phone,
  Camera,
  Mail,
  Sparkles,
  Star,
  type LucideIcon,
} from "lucide-react";
import { useCart } from "@/components/cart-provider";
import { useHydrated } from "@/components/use-hydrated";

// El drawer y el checkout no se descargan hasta que el usuario abre el carrito.
const CartDrawer = dynamic(() => import("./cart-drawer").then((m) => m.CartDrawer), {
  ssr: false,
});

type Props = {
  nonce?: string;
  bannerText: string;
  whatsappNumber: string | null;
  storeAddress: string | null;
  instagramUrl?: string | null;
  commercialEmail?: string | null;
  mapsUrl?: string | null;
  googleReviewUrl?: string | null;
  transferAvailable?: boolean;
  children: React.ReactNode;
};

/** Solo enlaces HTTPS; el admin valida lo mismo, pero el footer falla cerrado. */
function httpsOrNull(value: string | null | undefined) {
  if (!value) return null;
  try {
    return new URL(value).protocol === "https:" ? value : null;
  } catch {
    return null;
  }
}

const navItems = [
  { href: "/", label: "Inicio", icon: Home },
  { href: "/catalogo", label: "Buscar", icon: Search },
  { href: "/catalogo?ofertas=1", label: "Ofertas", icon: Tag },
  { href: "/combos", label: "Combos", icon: Grid2X2 },
];

export function SiteChrome({
  nonce,
  bannerText,
  whatsappNumber,
  storeAddress,
  instagramUrl,
  commercialEmail,
  mapsUrl,
  googleReviewUrl,
  transferAvailable = false,
  children,
}: Props) {
  const pathname = usePathname();
  const hydrated = useHydrated();
  const { totalItems } = useCart();
  const [cartMounted, setCartMounted] = useState(false);
  const isAdmin = pathname.startsWith("/admin");

  useEffect(() => {
    const onOpen = () => setCartMounted(true);
    document.addEventListener("matoba:cart-open", onOpen);
    return () => document.removeEventListener("matoba:cart-open", onOpen);
  }, []);

  if (isAdmin) return <>{children}</>;

  const whatsappHref = whatsappNumber
    ? `https://wa.me/${whatsappNumber.replace(/\D/g, "")}`
    : null;
  const instagramHref = httpsOrNull(instagramUrl);
  const mapsHref = httpsOrNull(mapsUrl);
  const reviewHref = httpsOrNull(googleReviewUrl);
  const footerLinks: { label: string; href: string; icon: LucideIcon; external: boolean }[] = [];
  if (instagramHref) footerLinks.push({ label: "Instagram", href: instagramHref, icon: Camera, external: true });
  if (whatsappHref) footerLinks.push({ label: "WhatsApp", href: whatsappHref, icon: MessageCircle, external: true });
  if (commercialEmail) footerLinks.push({ label: "Gmail comercial", href: `mailto:${commercialEmail}`, icon: Mail, external: false });
  if (mapsHref) footerLinks.push({ label: "Google Maps", href: mapsHref, icon: MapPin, external: true });
  if (reviewHref) footerLinks.push({ label: "Dejá 5 estrellas", href: reviewHref, icon: Star, external: true });

  const openCart = () => document.dispatchEvent(new CustomEvent("matoba:cart-open"));

  return (
    <div className="flex min-h-screen flex-col">
      <div className="top-banner flex items-center justify-center gap-2 px-3 py-1.5 text-center text-[11px] font-semibold sm:text-sm">
        <Sparkles size={12} className="promo-text anim-pulse shrink-0" />
        <span className="truncate">{bannerText}</span>
        {storeAddress && (
          <span className="muted-text hidden items-center gap-1 md:inline-flex">
            <MapPin size={13} /> {storeAddress}
          </span>
        )}
      </div>

      <header className="anim-fade-in sticky top-0 z-30 border-b border-[var(--border-color)] bg-[var(--bg-page)]/95 backdrop-blur-md">
        <div className="mx-auto flex max-w-7xl items-center justify-between gap-2 px-3 py-1.5 sm:px-4 sm:py-2">
          <Link href="/" className="flex items-center gap-2" aria-label="Kiosco Matoba, inicio">
            <span className="flex h-7 w-7 items-center justify-center rounded-lg bg-[var(--accent-primary)] text-sm font-black text-[var(--bg-page)] shadow-[0_0_18px_var(--accent-primary)] sm:h-8 sm:w-8 sm:text-base">
              M
            </span>
            <span className="leading-tight">
              <span className="block text-sm font-black tracking-tight sm:text-base">
                Kiosco <span className="accent-text">Matoba</span>
              </span>
              <span className="muted-text block text-[9px] font-semibold tracking-[0.22em]">
                24HS
              </span>
            </span>
          </Link>

          <nav className="hidden items-center gap-1 text-sm font-semibold md:flex">
            {navItems.map((item) => (
              <Link
                key={item.label}
                href={item.href}
                aria-current={pathname === item.href ? "page" : undefined}
                className={`rounded-lg px-3 py-1.5 transition hover:bg-[var(--surface-2)] ${
                  pathname === item.href ? "accent-text" : ""
                }`}
              >
                {item.label}
              </Link>
            ))}
          </nav>

          <div className="flex items-center gap-2">
            {whatsappHref && (
              <a
                href={whatsappHref}
                target="_blank"
                rel="noopener noreferrer"
                className="btn-outline hidden rounded-lg px-3 py-1.5 text-xs sm:inline-flex"
              >
                <Phone size={14} className="mr-1.5" /> WhatsApp
              </a>
            )}
            <button
              type="button"
              onClick={openCart}
              className="btn-primary relative flex h-9 min-w-9 items-center justify-center gap-2 rounded-lg px-3 text-sm sm:h-10 sm:min-w-10"
              aria-label="Abrir carrito"
            >
              <ShoppingBag size={17} />
              <span className="hidden sm:inline">Carrito</span>
              {hydrated && totalItems > 0 && (
                <span className="anim-pop absolute -right-2 -top-2 flex h-5 min-w-5 items-center justify-center rounded-full bg-[var(--badge-promo)] px-1 text-[10px] font-black text-black">
                  {totalItems}
                </span>
              )}
            </button>
          </div>
        </div>
      </header>

      <main className="flex-1 pb-20 md:pb-0">{children}</main>

      <footer className="mb-14 border-t border-[var(--border-color)] bg-[var(--bg-hero)] px-4 py-8 md:mb-0">
        <div className="mx-auto flex max-w-7xl flex-col gap-4 text-sm sm:flex-row sm:items-center sm:justify-between">
          <div>
            <p className="font-black">
              Kiosco <span className="accent-text">Matoba</span> 24HS
            </p>
            <p className="muted-text mt-1">
              {storeAddress ??
                "Bv. Sarmiento 1898 (esquina Ituzaingó), Villa María, Córdoba"}
            </p>
          </div>
          <div className="muted-text space-y-1">
            <p>Abierto las 24 horas · Todos los días</p>
            <p>Delivery y retiro en local · Villa María, Córdoba</p>
          </div>
        </div>
        {footerLinks.length > 0 && (
          <div className="mx-auto mt-6 max-w-7xl border-t border-[var(--border-color)] pt-4">
            <p className="text-xs font-bold">Seguinos y contactanos</p>
            <div className="mt-2 flex flex-wrap gap-2">
              {footerLinks.map(({ label, href, icon: Icon, external }) => (
                <a
                  key={label}
                  href={href}
                  {...(external
                    ? { target: "_blank", rel: "noopener noreferrer" }
                    : {})}
                  className="btn-outline inline-flex items-center gap-1.5 rounded-lg px-3 py-2 text-xs font-bold"
                >
                  <Icon size={14} aria-hidden="true" /> {label}
                </a>
              ))}
            </div>
          </div>
        )}
        <div className="mx-auto mt-6 flex max-w-7xl flex-wrap gap-x-5 gap-y-2 border-t border-[var(--border-color)] pt-4 text-xs font-semibold">
          <Link href="/terminos" className="accent-text hover:underline">
            Contratos de adhesión - Ley N° 24.240
          </Link>
          <Link href="/privacidad" className="accent-text hover:underline">
            Privacidad
          </Link>
          <Link href="/cookies" className="accent-text hover:underline">
            Cookies
          </Link>
          <Link href="/arrepentimiento" className="accent-text hover:underline">
            Botón de arrepentimiento
          </Link>
          <Link href="/ia" className="accent-text hover:underline">
            Uso de IA
          </Link>
        </div>
      </footer>

      <nav
        className="bottom-nav anim-slide-in fixed inset-x-0 bottom-0 z-40 grid grid-cols-5 border-t border-[var(--border-color)] bg-[var(--bg-page)]/97 backdrop-blur-lg md:hidden"
        aria-label="Navegación principal"
      >
        {navItems.map((item) => {
          const active = pathname === item.href.split("?")[0];
          const Icon = item.icon;
          return (
            <Link
              key={item.label}
              href={item.href}
              aria-current={active ? "page" : undefined}
              className={`flex h-14 min-h-11 flex-col items-center justify-center gap-1 text-[10px] font-bold transition ${
                active ? "accent-text" : "muted-text"
              }`}
            >
              <Icon size={19} className={active ? "drop-shadow-[0_0_8px_var(--accent-primary)]" : ""} />
              {item.label}
            </Link>
          );
        })}
        <button
          type="button"
          onClick={openCart}
          className="relative flex h-14 min-h-11 flex-col items-center justify-center gap-1 text-[10px] font-bold"
          aria-label={`Carrito, ${totalItems} productos`}
        >
          <ShoppingBag size={19} />
          Carrito
          {hydrated && totalItems > 0 && (
            <span className="anim-pop absolute right-[22%] top-1.5 flex h-4 min-w-4 items-center justify-center rounded-full bg-[var(--badge-promo)] px-1 text-[9px] font-black text-black">
              {totalItems}
            </span>
          )}
        </button>
      </nav>

      {whatsappHref && (
        <a
          href={whatsappHref}
          target="_blank"
          rel="noopener noreferrer"
          aria-label="Consultar por WhatsApp"
          title="Consultar por WhatsApp"
          className="fixed bottom-20 right-4 z-40 flex h-12 w-12 items-center justify-center rounded-full bg-[#25D366] text-[#0b0a14] shadow-[0_0_24px_rgba(37,211,102,0.45)] transition hover:scale-105 md:bottom-6"
        >
          <MessageCircle size={22} />
        </a>
      )}

      {cartMounted && (
        <CartDrawer
          nonce={nonce}
          initialOpen
          transferAvailable={transferAvailable}
        />
      )}
    </div>
  );
}
