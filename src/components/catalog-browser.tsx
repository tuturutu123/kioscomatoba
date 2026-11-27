"use client";

import { useEffect, useMemo, useState } from "react";
import { Search, SlidersHorizontal, X } from "lucide-react";
import { useRouter, useSearchParams } from "next/navigation";
import { ProductCard, type ProductCardData } from "@/components/product-card";

type Category = { id: string; name: string; slug: string; count: number };

export function CatalogBrowser({
  products,
  categories,
  initialQuery,
  initialCategory,
  initialOffers,
  initialSort,
}: {
  products: ProductCardData[];
  categories: Category[];
  initialQuery: string;
  initialCategory: string;
  initialOffers: boolean;
  initialSort: "price_asc" | "price_desc" | "newest";
}) {
  const router = useRouter();
  const params = useSearchParams();
  const [query, setQuery] = useState(initialQuery);
  const [debounced, setDebounced] = useState(initialQuery);
  const [category, setCategory] = useState(initialCategory);
  const [onlyOffers, setOnlyOffers] = useState(initialOffers);
  const [sort, setSort] = useState(initialSort);
  const [filtersOpen, setFiltersOpen] = useState(false);

  useEffect(() => {
    const timer = setTimeout(() => setDebounced(query), 300);
    return () => clearTimeout(timer);
  }, [query]);

  // El filtro de texto y orden se aplica en el cliente; categoría/ofertas vienen del server.
  const visible = useMemo(() => {
    const normalized = debounced.trim().toLocaleLowerCase("es-AR");
    const list = normalized
      ? products.filter((product) =>
          `${product.name} ${product.description ?? ""}`
            .toLocaleLowerCase("es-AR")
            .includes(normalized),
        )
      : products;
    if (sort === "price_asc") return [...list].sort((a, b) => a.price - b.price);
    if (sort === "price_desc") return [...list].sort((a, b) => b.price - a.price);
    return list;
  }, [products, debounced, sort]);

  function updateUrl(next: {
    query?: string;
    category?: string;
    offers?: boolean;
    sort?: string;
  }) {
    const nextParams = new URLSearchParams(params.toString());
    const q = next.query ?? query;
    const cat = next.category ?? category;
    const off = next.offers ?? onlyOffers;
    const s = next.sort ?? sort;
    if (q) nextParams.set("q", q);
    else nextParams.delete("q");
    if (cat) nextParams.set("categoria", cat);
    else nextParams.delete("categoria");
    if (off) nextParams.set("ofertas", "1");
    else nextParams.delete("ofertas");
    if (s && s !== "newest") nextParams.set("orden", s);
    else nextParams.delete("orden");
    const qs = nextParams.toString();
    router.replace(qs ? `/catalogo?${qs}` : "/catalogo", { scroll: false });
  }

  function clearFilters() {
    setQuery("");
    setDebounced("");
    setCategory("");
    setOnlyOffers(false);
    setSort("newest");
    router.replace("/catalogo", { scroll: false });
  }

  const hasFilters = Boolean(query || category || onlyOffers || sort !== "newest");

  return (
    <>
      <div className="surface-card sticky top-3 z-20 mb-5 rounded-2xl p-2.5 shadow-[0_8px_30px_rgba(0,0,0,0.35)] sm:top-[72px] sm:mb-8 sm:p-3">
        <div className="flex flex-col gap-2 sm:flex-row">
          <label className="flex min-h-11 flex-1 items-center gap-2 rounded-xl bg-black/30 px-3 py-2">
            <Search size={17} className="muted-text" />
            <input
              type="search"
              value={query}
              onChange={(event) => {
                setQuery(event.target.value);
                if (!event.target.value) setDebounced("");
              }}
              onBlur={() => updateUrl({ query })}
              onKeyDown={(event) => {
                if (event.key === "Enter") updateUrl({ query });
              }}
              placeholder="Buscar bebidas, snacks, marcas..."
              className="w-full bg-transparent text-sm outline-none placeholder:text-[var(--text-muted)]"
              aria-label="Buscar productos"
            />
            {query && (
              <button type="button" onClick={() => { setQuery(""); setDebounced(""); updateUrl({ query: "" }); }} aria-label="Limpiar búsqueda">
                <X size={15} className="muted-text" />
              </button>
            )}
          </label>
          <button
            type="button"
            onClick={() => setFiltersOpen((open) => !open)}
            className="btn-outline flex min-h-11 items-center justify-center gap-2 rounded-xl px-4 py-2 text-sm font-bold sm:hidden"
          >
            <SlidersHorizontal size={16} /> Filtros
          </button>
          <select
            value={sort}
            onChange={(event) => {
              const value = event.target.value as typeof sort;
              setSort(value);
              updateUrl({ sort: value });
            }}
            className="input-field min-h-11 rounded-xl px-3 py-2 text-sm"
            aria-label="Ordenar productos"
          >
            <option value="newest">Recientes</option>
            <option value="price_asc">Menor precio</option>
            <option value="price_desc">Mayor precio</option>
          </select>
        </div>

        <div className={`${filtersOpen ? "block" : "hidden"} mt-3 sm:block`}>
          <div className="snap-row pb-1 sm:flex-wrap sm:overflow-visible sm:pb-0">
            <button
              type="button"
              onClick={() => { setCategory(""); updateUrl({ category: "" }); }}
              className={`min-h-10 rounded-full px-3 py-1.5 text-xs font-bold ${!category ? "btn-primary" : "btn-outline"}`}
            >
              Todas
            </button>
            {categories.map((item) => (
              <button
                key={item.id}
                type="button"
                onClick={() => { setCategory(item.slug); updateUrl({ category: item.slug }); }}
                className={`min-h-10 rounded-full px-3 py-1.5 text-xs font-bold ${category === item.slug ? "btn-primary" : "btn-outline"}`}
              >
                {item.name} <span className="opacity-60">({item.count})</span>
              </button>
            ))}
            <button
              type="button"
              onClick={() => { setOnlyOffers(!onlyOffers); updateUrl({ offers: !onlyOffers }); }}
              className={`min-h-10 rounded-full px-3 py-1.5 text-xs font-bold ${onlyOffers ? "btn-primary" : "btn-outline"}`}
            >
              Solo ofertas
            </button>
            {hasFilters && (
              <button type="button" onClick={clearFilters} className="muted-text px-2 text-xs underline">
                Limpiar
              </button>
            )}
          </div>
        </div>
      </div>

      <p className="muted-text mb-4 text-sm" aria-live="polite">
        {visible.length} {visible.length === 1 ? "producto" : "productos"}
      </p>
      {visible.length > 0 ? (
        <div className="grid grid-cols-2 gap-3 sm:gap-4 md:grid-cols-3 lg:grid-cols-4">
          {visible.map((product) => (
            <ProductCard key={product.id} product={product} />
          ))}
        </div>
      ) : (
        <div className="surface-card rounded-2xl p-12 text-center">
          <p className="text-lg font-bold">No encontramos productos con esos filtros</p>
          <p className="muted-text mt-2 text-sm">Probá con otra búsqueda o preguntanos por WhatsApp.</p>
        </div>
      )}
    </>
  );
}
