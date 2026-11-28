import Image from "next/image";
import { formatARS, discountPercent } from "@/lib/money";
import { AddToCartButton } from "@/components/add-to-cart-button";
import { safeImageUrl } from "@/lib/image-url";

export type ProductCardData = {
  id: string;
  name: string;
  description: string | null;
  price: number;
  compareAtPrice: number | null;
  imageUrl: string | null;
  category: { name: string; slug: string } | null;
  stock?: number;
  isFeatured?: boolean;
};

export function ProductCard({ product }: { product: ProductCardData }) {
  const discount = discountPercent(product.price, product.compareAtPrice);
  const imageSrc = safeImageUrl(product.imageUrl);
  const outOfStock = product.stock === 0;
  return (
    <article className="card-hover surface-card reveal flex flex-col overflow-hidden rounded-2xl">
      <div className="product-placeholder relative aspect-[4/3]">
        <Image
          src={imageSrc}
          alt={product.name}
          width={400}
          height={400}
          sizes="(max-width: 640px) 50vw, (max-width: 1024px) 33vw, (max-width: 1280px) 25vw, 20vw"
          unoptimized={imageSrc.endsWith(".svg")}
          className="h-full w-full object-cover"
        />
        <div className="absolute left-2 top-2 flex flex-col gap-1">
          {outOfStock && (
            <span className="rounded-full bg-red-500 px-2 py-1 text-[10px] font-black text-white">
              Sin stock
            </span>
          )}
          {!outOfStock && product.isFeatured && (
            <span className="rounded-full bg-[var(--accent-primary)] px-2 py-1 text-[10px] font-black text-[#0b0a14]">
              Más vendido
            </span>
          )}
          {discount > 0 && (
            <span className="rounded-full bg-[var(--badge-promo)] px-2 py-1 text-[10px] font-black text-black">
              -{discount}%
            </span>
          )}
        </div>
      </div>
      <div className="flex flex-1 flex-col gap-1 p-3">
        {product.category && (
          <span className="accent-text text-[10px] font-bold uppercase tracking-wider">
            {product.category.name}
          </span>
        )}
        <h3 className="line-clamp-2 text-sm font-semibold leading-snug">{product.name}</h3>
        {product.description && (
          <p className="muted-text line-clamp-2 text-xs">{product.description}</p>
        )}
        <div className="mt-auto pt-1.5">
          <div className="flex items-baseline gap-2">
            <span className="price-text text-base font-bold">{formatARS(product.price)}</span>
            {product.compareAtPrice && product.compareAtPrice > product.price && (
              <span className="muted-text text-xs line-through">
                {formatARS(product.compareAtPrice)}
              </span>
            )}
          </div>
          <div className="mt-2">
            <AddToCartButton
              compact
              disabled={outOfStock}
              label={outOfStock ? "Sin stock" : "Agregar"}
              item={{
                kind: "product",
                id: product.id,
                name: product.name,
                price: product.price,
                imageUrl: safeImageUrl(product.imageUrl),
              }}
            />
          </div>
        </div>
      </div>
    </article>
  );
}
