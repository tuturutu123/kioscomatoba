"use client";

import { ShoppingCart } from "lucide-react";
import { useCart, type CartItem } from "@/components/cart-provider";

export function AddToCartButton({
  item,
  label = "Agregar",
  disabled = false,
}: {
  item: Omit<CartItem, "quantity">;
  label?: string;
  disabled?: boolean;
}) {
  const { add } = useCart();
  return (
    <button
      type="button"
      disabled={disabled}
      onClick={() => add(item)}
      className="btn-primary flex min-h-11 w-full items-center justify-center gap-2 rounded-lg px-3 py-2 text-sm disabled:cursor-not-allowed disabled:opacity-50"
    >
      <ShoppingCart size={15} /> {label}
    </button>
  );
}
