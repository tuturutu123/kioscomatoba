"use client";

import { ShoppingCart } from "lucide-react";
import { useCart, type CartItem } from "@/components/cart-provider";

export function AddToCartButton({
  item,
  label = "Agregar",
  disabled = false,
  compact = false,
}: {
  item: Omit<CartItem, "quantity">;
  label?: string;
  disabled?: boolean;
  /** Tarjetas compactas del catálogo: h-9 en vez del botón grande del drawer. */
  compact?: boolean;
}) {
  const { add } = useCart();
  return (
    <button
      type="button"
      disabled={disabled}
      onClick={() => add(item)}
      className={`btn-primary flex w-full items-center justify-center gap-2 rounded-lg text-sm disabled:cursor-not-allowed disabled:opacity-50 ${
        compact ? "h-9 px-2" : "min-h-11 px-3 py-2"
      }`}
    >
      <ShoppingCart size={15} /> {label}
    </button>
  );
}
