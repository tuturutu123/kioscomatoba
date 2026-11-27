import { Suspense } from "react";
import { getCategoriesWithCounts, getProducts } from "@/lib/catalog";
import { CatalogBrowser } from "@/components/catalog-browser";
import { AlcoholNotice } from "@/components/alcohol-notice";
import type { ProductCardData } from "@/components/product-card";

export const dynamic = "force-dynamic";

export const metadata = {
  title: "Catálogo | Kiosco Matoba 24HS",
  description: "Todos los productos del kiosco de Villa María.",
};

export default async function CatalogPage({
  searchParams,
}: {
  searchParams: Promise<{
    q?: string;
    categoria?: string;
    ofertas?: string;
    orden?: string;
  }>;
}) {
  const params = await searchParams;
  const sort =
    params.orden === "price_asc" || params.orden === "price_desc"
      ? params.orden
      : "newest";
  const products = await getProducts({
    category: params.categoria,
    onlyOffers: params.ofertas === "1",
    sort,
  });
  const categories = await getCategoriesWithCounts();
  const hasAlcohol = products.some(
    (product) => product.category?.slug === "bebidas-con-alcohol",
  );

  const cards: ProductCardData[] = products.map((product) => ({
    id: product.id,
    name: product.name,
    description: product.description,
    price: product.price,
    compareAtPrice: product.compareAtPrice,
    imageUrl: product.imageUrl,
    category: product.category,
  }));

  return (
    <div className="mx-auto max-w-7xl px-4 py-7 sm:py-12">
      <div className="anim-fade-in mb-5 sm:mb-8">
        <h1 className="text-2xl font-black sm:text-4xl">Catálogo</h1>
        <p className="muted-text mt-2 text-sm">
          Stock y precios actualizados del local de Bv. Sarmiento 1898, Villa María.
        </p>
      </div>
      {hasAlcohol && <AlcoholNotice className="mb-4 text-center" />}
      <Suspense fallback={<p className="muted-text">Cargando catálogo...</p>}>
        <CatalogBrowser
          products={cards}
          categories={categories.map((category) => ({
            id: category.id,
            name: category.name,
            slug: category.slug,
            count: category._count.products,
          }))}
          initialQuery={params.q ?? ""}
          initialCategory={params.categoria ?? ""}
          initialOffers={params.ofertas === "1"}
          initialSort={sort}
        />
      </Suspense>
    </div>
  );
}
