"use client";

import Link from "next/link";
import { useState } from "react";
import { ArrowLeft, CheckCircle2, MessageCircle, Star } from "lucide-react";
import { useCart } from "@/components/cart-provider";
import { AlcoholNotice } from "@/components/alcohol-notice";

export type OrderResult = {
  orderNumber: string;
  whatsappUrl: string;
  reviewUrl?: string | null;
  total: number;
  items: { name: string; quantity: number }[];
};

export function OrderSuccess({
  result,
  onClose,
}: {
  result: OrderResult;
  onClose: () => void;
}) {
  const reviewUrl = result.reviewUrl?.startsWith("https://") ? result.reviewUrl : null;
  return (
    <div className="flex flex-1 flex-col items-center justify-center gap-4 p-6 text-center">
      <CheckCircle2 size={52} className="text-[var(--badge-promo)]" />
      <div>
        <p className="text-xl font-black">Pedido {result.orderNumber}</p>
        <p className="muted-text mt-1 text-sm">
          Pedido registrado. Enviá el mensaje para confirmar con el local.
        </p>
      </div>
      <div className="w-full rounded-xl border border-[var(--border-color)] bg-[var(--surface-2)] p-4 text-left text-sm">
        <ul className="space-y-1">
          {result.items.map((item) => (
            <li key={`${item.name}-${item.quantity}`} className="flex justify-between gap-3">
              <span className="truncate">{item.name}</span>
              <span className="font-bold">x{item.quantity}</span>
            </li>
          ))}
        </ul>
        <p className="mt-3 flex justify-between border-t border-[var(--border-color)] pt-3 font-black">
          <span>Total</span>
          <span className="price-text">
            ${(result.total / 100).toLocaleString("es-AR")}
          </span>
        </p>
      </div>
      <a
        href={result.whatsappUrl}
        target="_blank"
        rel="noopener noreferrer"
        className="btn-primary flex w-full items-center justify-center gap-2 rounded-lg px-4 py-3"
      >
        <MessageCircle size={18} /> Enviar pedido por WhatsApp
      </a>
      <p className="muted-text text-xs">
        Si no se abre WhatsApp, el mensaje ya quedó copiado en el enlace.
      </p>
      {reviewUrl && (
        <a
          href={reviewUrl}
          target="_blank"
          rel="noopener noreferrer"
          className="btn-outline flex w-full items-center justify-center gap-2 rounded-lg px-4 py-3 text-sm font-bold"
        >
          <Star size={17} /> ¿Te gustó? Puntuanos 5 estrellas en Google Maps
        </a>
      )}
      <button
        type="button"
        onClick={onClose}
        className="btn-outline rounded-lg px-4 py-2 text-sm"
      >
        Cerrar
      </button>
    </div>
  );
}

export function CheckoutForm({
  nonce,
  onBack,
  onSuccess,
  transferAvailable = false,
}: {
  nonce?: string;
  onBack: () => void;
  onSuccess: (result: OrderResult) => void;
  transferAvailable?: boolean;
}) {
  const { items } = useCart();
  const [name, setName] = useState("");
  const [phone, setPhone] = useState("");
  const [address, setAddress] = useState("");
  const [deliveryType, setDeliveryType] = useState<"delivery" | "pickup">("delivery");
  const [paymentMethod, setPaymentMethod] = useState<"EFECTIVO" | "TRANSFERENCIA">("EFECTIVO");
  const [notes, setNotes] = useState("");
  const [company, setCompany] = useState("");
  const [acceptedTerms, setAcceptedTerms] = useState(false);
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(false);

  async function submit(event: React.FormEvent) {
    event.preventDefault();
    setError("");
    setLoading(true);
    try {
      const response = await fetch("/api/orders", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          customerName: name,
          customerPhone: phone,
          deliveryType,
          paymentMethod,
          address: deliveryType === "delivery" ? address : undefined,
          notes: notes || undefined,
          company,
          acceptedTerms,
          cart: items.map((item) => ({
            kind: item.kind,
            id: item.id,
            quantity: item.quantity,
          })),
        }),
      });
      const data: unknown = await response.json();
      if (!response.ok) {
        const message =
          typeof data === "object" && data !== null && "error" in data
            ? String((data as { error: unknown }).error)
            : "No se pudo crear el pedido";
        throw new Error(message);
      }
      onSuccess(data as OrderResult);
    } catch (cause) {
      setError(cause instanceof Error ? cause.message : "Error inesperado");
    } finally {
      setLoading(false);
    }
  }

  return (
    <form onSubmit={submit} className="flex flex-1 flex-col overflow-y-auto p-5" nonce={nonce}>
      <button type="button" onClick={onBack} className="muted-text mb-4 flex items-center gap-1 text-sm">
        <ArrowLeft size={15} /> Volver al carrito
      </button>
      <div className="space-y-4">
        <div>
          <label htmlFor="customerName" className="mb-1 block text-xs font-bold">
            Tu nombre *
          </label>
          <input
            id="customerName"
            required
            maxLength={100}
            value={name}
            onChange={(event) => setName(event.target.value)}
            className="input-field w-full rounded-lg px-3 py-2 text-sm"
            placeholder="Nombre y apellido"
          />
        </div>
        <div>
          <label htmlFor="customerPhone" className="mb-1 block text-xs font-bold">
            Teléfono / WhatsApp *
          </label>
          <input
            id="customerPhone"
            required
            type="tel"
            maxLength={30}
            value={phone}
            onChange={(event) => setPhone(event.target.value)}
            className="input-field w-full rounded-lg px-3 py-2 text-sm"
            placeholder="353 123 4567"
          />
        </div>
        <fieldset>
          <legend className="mb-2 text-xs font-bold">¿Cómo querés el pedido?</legend>
          <div className="grid grid-cols-2 gap-2">
            {(["delivery", "pickup"] as const).map((type) => (
              <button
                key={type}
                type="button"
                aria-pressed={deliveryType === type}
                onClick={() => setDeliveryType(type)}
                className={`min-h-11 rounded-lg border px-3 py-2 text-sm font-semibold ${
                  deliveryType === type
                    ? "border-[var(--accent-primary)] bg-[var(--surface-2)]"
                    : "border-[var(--border-color)]"
                }`}
              >
                {type === "delivery" ? "Delivery" : "Retiro en local"}
              </button>
            ))}
          </div>
        </fieldset>
        {transferAvailable && (
          <div>
            <label htmlFor="paymentMethod" className="mb-1 block text-xs font-bold">
              Forma de pago
            </label>
            <select
              id="paymentMethod"
              value={paymentMethod}
              onChange={(event) =>
                setPaymentMethod(event.target.value as typeof paymentMethod)
              }
              className="input-field w-full rounded-lg px-3 py-2 text-sm"
            >
              <option value="EFECTIVO">Efectivo</option>
              <option value="TRANSFERENCIA">Transferencia</option>
            </select>
          </div>
        )}
        {deliveryType === "delivery" && (
          <div>
            <label htmlFor="address" className="mb-1 block text-xs font-bold">
              Dirección de entrega *
            </label>
            <input
              id="address"
              required
              maxLength={200}
              value={address}
              onChange={(event) => setAddress(event.target.value)}
              className="input-field w-full rounded-lg px-3 py-2 text-sm"
              placeholder="Calle, número, barrio / referencia"
            />
          </div>
        )}
        <div>
          <label htmlFor="notes" className="mb-1 block text-xs font-bold">
            Observaciones (opcional)
          </label>
          <textarea
            id="notes"
            maxLength={300}
            rows={2}
            value={notes}
            onChange={(event) => setNotes(event.target.value)}
            className="input-field w-full rounded-lg px-3 py-2 text-sm"
            placeholder="Ej: sin hielo, timbre roto..."
          />
        </div>
        <AlcoholNotice />
        <label className="flex items-start gap-2 text-xs leading-relaxed">
          <input
            type="checkbox"
            required
            checked={acceptedTerms}
            onChange={(event) => setAcceptedTerms(event.target.checked)}
            className="mt-0.5 h-4 w-4 shrink-0 accent-[var(--accent-primary)]"
          />
          <span>
            Acepto los{" "}
            <Link href="/terminos" target="_blank" className="accent-text underline">
              términos y condiciones
            </Link>{" "}
            y la{" "}
            <Link href="/privacidad" target="_blank" className="accent-text underline">
              política de privacidad
            </Link>
            , y autorizo el tratamiento de mis datos para gestionar el pedido.
          </span>
        </label>
        <div aria-hidden="true" className="absolute left-[-9999px]">
          <label htmlFor="company">No completar</label>
          <input
            id="company"
            name="company"
            tabIndex={-1}
            autoComplete="off"
            value={company}
            onChange={(event) => setCompany(event.target.value)}
          />
        </div>
        {error && (
          <p role="alert" className="text-sm font-semibold text-red-400">
            {error}
          </p>
        )}
      </div>
      <div className="sticky bottom-0 -mx-5 mt-6 border-t border-[var(--border-color)] bg-[var(--surface)] p-4 pb-[calc(1rem+env(safe-area-inset-bottom))]">
        <button
          type="submit"
          disabled={loading}
          className="btn-primary min-h-12 w-full rounded-lg px-4 py-3 disabled:opacity-50"
        >
          {loading ? "Registrando pedido..." : "Confirmar y abrir WhatsApp"}
        </button>
        <p className="muted-text mt-2 text-center text-[11px]">
          El stock se confirma al registrar el pedido. El pago se acuerda por WhatsApp.
        </p>
      </div>
    </form>
  );
}
