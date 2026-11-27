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
      <div className="flex flex-1 flex-col gap-2 p-4">
        <span className="promo-text text-[10px] font-black uppercase tracking-widest">
          {combo.isFeatured ? "Combo · Más pedido" : "Combo"}
        </span>
        <h3 className="text-lg font-black">{combo.name}</h3>
        {combo.description && <p className="muted-text text-sm">{combo.description}</p>}
        <div className="mt-auto flex flex-wrap items-end justify-between gap-3 pt-2">
          <div>
            <span className="price-text text-xl">{formatARS(combo.price)}</span>
            {combo.compareAtPrice && combo.compareAtPrice > combo.price && (
              <span className="muted-text ml-2 text-sm line-through">
                {formatARS(combo.compareAtPrice)}
              </span>
            )}
          </div>
          <div className="w-full sm:w-auto">
            <AddToCartButton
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
