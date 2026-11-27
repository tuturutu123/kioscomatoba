import Link from "next/link";
import { ArrowRight, Clock3, MapPin, MessageCircle, Undo2, Zap } from "lucide-react";
import {
  getActiveCombos,
  getCategoriesWithCounts,
  getFeaturedProducts,
  getStoreConfig,
} from "@/lib/catalog";
import { ProductCard } from "@/components/product-card";
import { ComboCard } from "@/components/combo-card";

export const dynamic = "force-dynamic";

export default async function HomePage() {
  const [store, categories, combos, featured] = await Promise.all([
    getStoreConfig(),
    getCategoriesWithCounts(),
    getActiveCombos(),
    getFeaturedProducts(8),
  ]);

  const mapsUrl =
    store?.mapsUrl ??
    "https://www.google.com/maps/search/?api=1&query=Bv.%20Sarmiento%201898%2C%20Villa%20Mar%C3%ADa%2C%20C%C3%B3rdoba";
  const address =
    store?.address ??
    "Bv. Sarmiento 1898 (esquina Ituzaingó), Villa María, Córdoba";
  const whatsapp = store?.whatsappNumber;

  return (
    <>
      <section className="matoba-hero anim-fade-in border-b border-[var(--border-color)] px-4 py-10 sm:py-24">
        <div className="mx-auto max-w-5xl text-center">
          <span className="inline-flex items-center gap-2 rounded-full border border-[var(--border-color)] bg-black/30 px-4 py-1.5 text-xs font-bold tracking-widest">
            <Zap size={14} className="promo-text" /> SIEMPRE ABIERTO
          </span>
          <h1 className="mt-4 text-3xl font-black leading-tight tracking-tight sm:mt-6 sm:text-6xl">
            El kiosco de Villa María,
            <br />
            <span className="accent-text">las 24 horas</span>
          </h1>
          <p className="muted-text mx-auto mt-3 max-w-2xl text-sm sm:mt-5 sm:text-lg">
            Bebidas, snacks, cigarrillos, combos y todo lo que necesitás a cualquier hora.
            Pedí por WhatsApp o pasate por Bv. Sarmiento 1898, esquina Ituzaingó.
          </p>
          <div className="mt-5 flex flex-col items-center justify-center gap-2 sm:mt-8 sm:flex-row sm:gap-3">
            <Link
              href="/catalogo"
              className="btn-primary inline-flex w-full items-center justify-center gap-2 rounded-xl px-6 py-3.5 font-bold sm:w-auto"
            >
              Ver catálogo <ArrowRight size={17} />
            </Link>
            {whatsapp && (
              <a
                href={`https://wa.me/${whatsapp.replace(/\D/g, "")}`}
                target="_blank"
                rel="noopener noreferrer"
                className="btn-outline inline-flex w-full items-center justify-center gap-2 rounded-xl px-6 py-3.5 font-bold sm:w-auto"
              >
                <MessageCircle size={17} /> Pedir por WhatsApp
              </a>
            )}
          </div>
          <div className="muted-text mt-5 flex flex-wrap items-center justify-center gap-x-7 gap-y-2 text-xs sm:mt-10 sm:text-sm">
            <span className="inline-flex items-center gap-2">
              <Clock3 size={16} className="accent-text" /> Abierto 24hs · 365 días
            </span>
            <a href={mapsUrl} target="_blank" rel="noopener noreferrer" className="inline-flex items-center gap-2 hover:text-[var(--accent-primary)]">
              <MapPin size={16} className="accent-text" /> {address}
            </a>
            <Link href="/arrepentimiento" className="inline-flex items-center gap-2 font-bold text-[var(--badge-promo)] hover:underline">
              <Undo2 size={16} /> Botón de arrepentimiento
            </Link>
          </div>
        </div>
      </section>

      <section className="mx-auto max-w-7xl px-4 py-9 sm:py-14">
        <div className="mb-4 flex items-end justify-between gap-4 sm:mb-6">
          <div>
            <h2 className="text-xl font-black sm:text-3xl">Comprá por categoría</h2>
            <p className="muted-text mt-0.5 text-xs sm:mt-1 sm:text-sm">Deslizá para ver más.</p>
          </div>
          <Link href="/catalogo" className="accent-text inline-flex items-center gap-1 text-sm font-bold">
            Ver todo <ArrowRight size={15} />
          </Link>
        </div>
        <div className="snap-row -mx-4 px-4 sm:mx-0 sm:grid sm:grid-cols-3 sm:overflow-visible sm:px-0 lg:grid-cols-6">
          {categories.map((category) => (
            <Link
              key={category.id}
              href={`/catalogo?categoria=${encodeURIComponent(category.slug)}`}
              className="card-hover surface-card reveal flex w-28 flex-col items-center gap-1.5 rounded-2xl px-3 py-4 text-center sm:w-auto sm:py-5"
            >
              <span className="accent-text text-xl font-black sm:text-2xl">
                {category._count.products}
              </span>
              <span className="text-xs font-bold sm:text-sm">{category.name}</span>
              <span className="muted-text text-[10px] sm:text-[11px]">productos</span>
            </Link>
          ))}
        </div>
      </section>

      {combos.length > 0 && (
        <section className="defer-section border-y border-[var(--border-color)] bg-[var(--bg-hero)] px-4 py-9 sm:py-14">
          <div className="mx-auto max-w-7xl">
            <div className="mb-4 sm:mb-6">
              <span className="promo-text text-xs font-black uppercase tracking-widest">Promociones</span>
              <h2 className="text-xl font-black sm:text-3xl">Combos que rinden más</h2>
            </div>
            <div className="snap-row -mx-4 px-4 pb-2 sm:mx-0 sm:grid sm:grid-cols-2 sm:overflow-visible sm:px-0 sm:pb-0 lg:grid-cols-2">
              {combos.slice(0, 4).map((combo) => (
                <div key={combo.id} className="w-[86vw] max-w-sm sm:w-auto">
                  <ComboCard combo={combo} />
                </div>
              ))}
            </div>
            <div className="mt-5 text-center sm:mt-6">
              <Link href="/combos" className="btn-outline inline-flex items-center gap-2 rounded-lg px-5 py-2.5 text-sm font-bold">
                Ver todos los combos <ArrowRight size={15} />
              </Link>
            </div>
          </div>
        </section>
      )}

      <section className="defer-section mx-auto max-w-7xl px-4 py-9 sm:py-14">
        <div className="mb-4 flex items-end justify-between gap-4 sm:mb-6">
          <div>
            <span className="accent-text text-xs font-black uppercase tracking-widest">Lo más pedido</span>
            <h2 className="text-xl font-black sm:text-3xl">Destacados</h2>
          </div>
          <Link href="/catalogo" className="accent-text inline-flex items-center gap-1 text-sm font-bold">
            Ver catálogo completo <ArrowRight size={15} />
          </Link>
        </div>
        {featured.length > 0 ? (
          <div className="grid grid-cols-2 gap-3 sm:gap-4 md:grid-cols-3 lg:grid-cols-4">
            {featured.map((product) => (
              <ProductCard key={product.id} product={product} />
            ))}
          </div>
        ) : (
          <div className="surface-card rounded-2xl p-8 text-center muted-text">
            Actualizando el catálogo destacado...
          </div>
        )}
      </section>

      <section className="defer-section mx-auto max-w-7xl px-4 pb-6 sm:pb-8">
        <div className="surface-card reveal flex flex-col items-start gap-3 rounded-2xl p-5 sm:flex-row sm:items-center sm:justify-between sm:p-6">
          <div>
            <h2 className="text-xl font-black">¿No encontrás algo? Preguntanos</h2>
            <p className="muted-text mt-1 text-sm">
              Si no está en la web, capaz lo tenemos en el local. Escribinos por WhatsApp.
            </p>
          </div>
          {whatsapp && (
            <a
              href={`https://wa.me/${whatsapp.replace(/\D/g, "")}`}
              target="_blank"
              rel="noopener noreferrer"
              className="btn-primary inline-flex items-center gap-2 rounded-lg px-5 py-2.5 text-sm font-bold"
            >
              <MessageCircle size={16} /> Consultar
            </a>
          )}
        </div>
      </section>
    </>
  );
}
