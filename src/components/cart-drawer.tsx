"use client";

import { useEffect, useRef, useState } from "react";
import Link from "next/link";
import { Minus, Plus, ShoppingBag, Trash2, X } from "lucide-react";
import { useCart } from "@/components/cart-provider";
import { formatARS } from "@/lib/money";
import { CheckoutForm, OrderSuccess, type OrderResult } from "@/components/checkout-form";
import { safeImageUrl } from "@/lib/image-url";

export function CartDrawer({
  nonce,
  initialOpen = false,
  transferAvailable = false,
}: {
  nonce?: string;
  initialOpen?: boolean;
  transferAvailable?: boolean;
}) {
  const [open, setOpen] = useState(initialOpen);
  const [step, setStep] = useState<"cart" | "checkout" | "success">("cart");
  const [result, setResult] = useState<OrderResult | null>(null);
  const closeButton = useRef<HTMLButtonElement>(null);
  const { items, totalCents, setQuantity, remove, clear } = useCart();

  useEffect(() => {
    const onOpen = () => {
      setOpen(true);
      setStep("cart");
      setResult(null);
    };
    const onKey = (event: KeyboardEvent) => {
      if (event.key === "Escape") setOpen(false);
    };
    document.addEventListener("matoba:cart-open", onOpen);
    window.addEventListener("keydown", onKey);
    return () => {
      document.removeEventListener("matoba:cart-open", onOpen);
      window.removeEventListener("keydown", onKey);
    };
  }, []);

  useEffect(() => {
    // Una clase CSS evita mutar `style` inline (bloqueado por CSP en producción).
    document.body.classList.toggle("drawer-open", open);
    if (open) closeButton.current?.focus();
    return () => {
      document.body.classList.remove("drawer-open");
    };
  }, [open]);

  if (!open) return null;

  const stepLabel =
    step === "cart"
      ? "Revisá antes de enviar el pedido"
      : step === "checkout"
        ? "Datos para el delivery"
        : "Pedido registrado";

  return (
    <div className="fixed inset-0 z-50 flex justify-end">
      <button
        type="button"
        aria-label="Cerrar carrito"
        className="absolute inset-0 bg-black/70 backdrop-blur-sm"
        onClick={() => setOpen(false)}
      />
      <aside
        role="dialog"
        aria-modal="true"
        aria-label="Carrito y checkout"
        className="anim-slide-in bottom-nav relative flex h-full w-full max-w-md flex-col border-l border-[var(--border-color)] bg-[var(--surface)] shadow-2xl"
      >
        <div className="flex items-center justify-between border-b border-[var(--border-color)] px-5 py-4">
          <div>
            <p className="text-lg font-black">
              {step === "success" ? "Pedido confirmado" : "Tu carrito"}
            </p>
            <p className="muted-text text-xs">{stepLabel}</p>
          </div>
          <button
            ref={closeButton}
            type="button"
            onClick={() => setOpen(false)}
            className="min-h-11 rounded-lg p-2 hover:bg-[var(--surface-2)]"
            aria-label="Cerrar"
          >
            <X size={20} />
          </button>
        </div>

        {step === "success" && result ? (
          <OrderSuccess
            result={result}
            onClose={() => {
              setOpen(false);
              setStep("cart");
              setResult(null);
            }}
          />
        ) : step === "cart" ? (
          <>
            <div className="flex-1 overflow-y-auto px-5 py-4">
              {items.length === 0 ? (
                <div className="flex h-full flex-col items-center justify-center gap-3 text-center">
                  <ShoppingBag size={48} className="muted-text" />
                  <p className="font-semibold">Todavía no agregaste nada</p>
                  <Link
                    href="/catalogo"
                    onClick={() => setOpen(false)}
                    className="btn-outline rounded-lg px-4 py-2 text-sm"
                  >
                    Ver catálogo
                  </Link>
                </div>
              ) : (
                <ul className="space-y-3">
                  {items.map((item) => (
                    <li
                      key={`${item.kind}:${item.id}`}
                      className="flex gap-3 rounded-xl border border-[var(--border-color)] bg-[var(--surface-2)] p-3"
                    >
                      {/* eslint-disable-next-line @next/next/no-img-element */}
                      <img
                        src={safeImageUrl(item.imageUrl ?? null)}
                        alt=""
                        className="product-placeholder h-14 w-14 shrink-0 rounded-lg object-cover"
                      />
                      <div className="min-w-0 flex-1">
                        <p className="truncate text-sm font-bold">{item.name}</p>
                        <p className="price-text text-sm">{formatARS(item.price)}</p>
                        <div className="mt-2 flex items-center gap-2">
                          <button
                            type="button"
                            onClick={() => setQuantity(item.id, item.quantity - 1)}
                            className="min-h-11 min-w-11 rounded-md border border-[var(--border-color)] p-1"
                            aria-label={`Quitar una unidad de ${item.name}`}
                          >
                            <Minus size={13} />
                          </button>
                          <span className="w-6 text-center text-sm font-bold">{item.quantity}</span>
                          <button
                            type="button"
                            onClick={() => setQuantity(item.id, item.quantity + 1)}
                            className="min-h-11 min-w-11 rounded-md border border-[var(--border-color)] p-1"
                            aria-label={`Agregar una unidad de ${item.name}`}
                          >
                            <Plus size={13} />
                          </button>
                          <button
                            type="button"
                            onClick={() => remove(item.id)}
                            className="ml-auto min-h-11 min-w-11 rounded-md p-1 text-red-400"
                            aria-label={`Eliminar ${item.name}`}
                          >
                            <Trash2 size={14} />
                          </button>
                        </div>
                      </div>
                    </li>
                  ))}
                </ul>
              )}
            </div>

            <div className="space-y-3 border-t border-[var(--border-color)] p-5">
              <div className="flex items-center justify-between text-lg font-black">
                <span>Total</span>
                <span className="price-text">{formatARS(totalCents)}</span>
              </div>
              <p className="muted-text text-xs">
                El precio final se confirma contra el stock vigente antes de enviar a WhatsApp.
              </p>
              <button
                type="button"
                disabled={items.length === 0}
                onClick={() => setStep("checkout")}
                className="btn-primary min-h-12 w-full rounded-lg px-4 py-3 disabled:opacity-40"
              >
                Continuar con el pedido
              </button>
              {items.length > 0 && (
                <button
                  type="button"
                  onClick={clear}
                  className="muted-text min-h-11 w-full py-1 text-xs underline"
                >
                  Vaciar carrito
                </button>
              )}
            </div>
          </>
        ) : (
          <CheckoutForm
            nonce={nonce}
            transferAvailable={transferAvailable}
            onBack={() => setStep("cart")}
            onSuccess={(created) => {
              clear();
              setResult(created);
              setStep("success");
            }}
          />
        )}
      </aside>
    </div>
  );
}
