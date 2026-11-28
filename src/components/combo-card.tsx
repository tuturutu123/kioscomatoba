import Image from "next/image";
import { formatARS, discountPercent } from "@/lib/money";
import { AddToCartButton } from "@/components/add-to-cart-button";
import { safeImageUrl } from "@/lib/image-url";

export type ComboCardData = {
  id: string;
  name: string;
  description: string | null;
  price: number;
  compareAtPrice: number | null;
  imageUrl: string | null;
  isFeatured: boolean;
};

export function ComboCard({ combo }: { combo: ComboCardData }) {
  const discount = discountPercent(combo.price, combo.compareAtPrice);
  const imageSrc = safeImageUrl(combo.imageUrl);
  return (
    <article className="card-hover surface-card reveal relative flex flex-col overflow-hidden rounded-2xl sm:flex-row">
      <div className="product-placeholder relative aspect-[16/9] w-full sm:aspect-auto sm:w-48">
        <Image
          src={imageSrc}
          alt={combo.name}
          width={400}
          height={225}
          sizes="(max-width: 640px) 92vw, (max-width: 1024px) 50vw, 25vw"
          unoptimized={imageSrc.endsWith(".svg")}
          className="h-full w-full object-cover"
        />
        {discount > 0 && (
          <span className="absolute left-2 top-2 rounded-full bg-[var(--badge-promo)] px-2 py-1 text-[10px] font-black text-black">
            Ahorrás {discount}%
          </span>
        )}
      </div>
      <div className="flex flex-1 flex-col gap-1.5 p-3">
        <span className="promo-text text-[10px] font-black uppercase tracking-widest">
          {combo.isFeatured ? "Combo · Más pedido" : "Combo"}
        </span>
        <h3 className="text-base font-bold">{combo.name}</h3>
        {combo.description && <p className="muted-text line-clamp-2 text-xs">{combo.description}</p>}
        <div className="mt-auto flex flex-wrap items-end justify-between gap-2 pt-1.5">
          <div>
            <span className="price-text text-lg font-bold">{formatARS(combo.price)}</span>
            {combo.compareAtPrice && combo.compareAtPrice > combo.price && (
              <span className="muted-text ml-2 text-sm line-through">
                {formatARS(combo.compareAtPrice)}
              </span>
            )}
          </div>
          <div className="w-full sm:w-auto">
            <AddToCartButton
              compact
              label="Agregar combo"
              item={{
                kind: "combo",
                id: combo.id,
                name: combo.name,
                price: combo.price,
                imageUrl: imageSrc,
              }}
            />
          </div>
        </div>
      </div>
    </article>
  );
}
