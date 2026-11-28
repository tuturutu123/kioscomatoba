"use client";

import { useMemo, useState } from "react";
import { useRouter } from "next/navigation";
import { ChevronDown, MessageCircle, Phone, Star } from "lucide-react";
import { adminFetch, pesos } from "@/components/admin/admin-client";

export type AdminOrder = {
  id: string;
  orderNumber: string;
  customerName: string;
  customerPhone: string;
  deliveryType: "DELIVERY" | "PICKUP";
  paymentMethod: "EFECTIVO" | "TRANSFERENCIA";
  address: string | null;
  notes: string | null;
  subtotal: number;
  deliveryFee: number;
  total: number;
  status: "PENDING" | "PREPARING" | "ON_THE_WAY" | "DELIVERED" | "CANCELLED";
  createdAt: string;
  items: { titleSnapshot: string; quantity: number; unitPriceSnapshot: number }[];
};

const STATUSES = [
  { value: "PENDING", label: "Pendiente" },
  { value: "PREPARING", label: "Preparando" },
  { value: "ON_THE_WAY", label: "En camino" },
  { value: "DELIVERED", label: "Entregado" },
  { value: "CANCELLED", label: "Cancelado" },
] as const;

const labelFor = (status: string) =>
  STATUSES.find((item) => item.value === status)?.label ?? status;

/** El checkout acepta teléfonos con formato libre; wa.me necesita código de país. */
function whatsappNumber(phone: string) {
  let digits = phone.replace(/\D/g, "").replace(/^00/, "");
  if (digits.startsWith("0")) digits = digits.slice(1);
  return digits.startsWith("54") ? digits : `54${digits}`;
}

export function OrderManager({
  orders,
  reviewUrl,
}: {
  orders: AdminOrder[];
  reviewUrl?: string | null;
}) {
  const router = useRouter();
  const [filter, setFilter] = useState("ALL");
  const [expanded, setExpanded] = useState<string | null>(null);
  const [error, setError] = useState("");
  const [busy, setBusy] = useState<string | null>(null);

  const visible = useMemo(
    () => orders.filter((order) => filter === "ALL" || order.status === filter),
    [orders, filter],
  );

  async function changeStatus(order: AdminOrder, status: string) {
    setBusy(order.id);
    setError("");
    try {
      await adminFetch(`/api/admin/orders/${order.id}`, {
        method: "PATCH",
        body: { status },
      });
      router.refresh();
    } catch (cause) {
      setError(cause instanceof Error ? cause.message : "No se pudo cambiar el estado");
    } finally {
      setBusy(null);
    }
  }

  function messageFor(order: AdminOrder) {
    const detail = order.items
      .map((item) => `• ${item.quantity}x ${item.titleSnapshot} — ${pesos(item.quantity * item.unitPriceSnapshot)}`)
      .join("\n");
    return [
      `Hola ${order.customerName}, seguimiento de tu pedido ${order.orderNumber} de Kiosco Matoba:`,
      "",
      detail,
      "",
      `TOTAL: ${pesos(order.total)}`,
      `Estado: ${labelFor(order.status)}`,
      ...(order.address ? [`Dirección: ${order.address}`] : ["Retiro en local (Bv. Sarmiento 1898)"]),
      "",
      "¿Cuándo querés que lo acerquemos?",
    ].join("\n");
  }

  function reviewMessageFor(order: AdminOrder) {
    return [
      `¡Hola ${order.customerName}! Gracias por tu pedido ${order.orderNumber} en Kiosco Matoba 24HS.`,
      "Si te gustó, ¿nos dejás 5 estrellas en Google Maps?",
      reviewUrl,
    ]
      .filter(Boolean)
      .join("\n");
  }

  return (
    <div className="space-y-5">
      <div>
        <h1 className="text-2xl font-black">Pedidos</h1>
        <p className="muted-text text-sm">
          Cambiá el estado con un toque y contactá al cliente por WhatsApp.
        </p>
      </div>

      {error && <p className="text-sm font-bold text-red-400">{error}</p>}

      <div className="no-scrollbar flex gap-2 overflow-x-auto pb-1">
        {[{ value: "ALL", label: "Todos" }, ...STATUSES].map((item) => (
          <button
            key={item.value}
            type="button"
            onClick={() => setFilter(item.value)}
            className={`min-h-10 shrink-0 rounded-full px-3 text-xs font-bold ${
              filter === item.value ? "btn-primary" : "btn-outline"
            }`}
          >
            {item.label}
          </button>
        ))}
      </div>

      {visible.length === 0 ? (
        <p className="surface-card muted-text rounded-2xl p-8 text-center text-sm">
          No hay pedidos con ese estado.
        </p>
      ) : (
        <div className="space-y-3">
          {visible.map((order) => (
            <div key={order.id} className="surface-card rounded-2xl p-4">
              <div className="flex flex-wrap items-start justify-between gap-3">
                <div className="min-w-0">
                  <p className="text-sm font-black">{order.orderNumber}</p>
                  <p className="muted-text text-xs">
                    {order.customerName} · {new Date(order.createdAt).toLocaleString("es-AR")}
                  </p>
                  <p className="muted-text text-xs">
                    {order.deliveryType === "DELIVERY" ? "Delivery" : "Retiro"} ·{" "}
                    {order.paymentMethod === "TRANSFERENCIA" ? "Transferencia" : "Efectivo"}
                  </p>
                </div>
                <div className="text-right">
                  <p className="price-text text-lg">{pesos(order.total)}</p>
                  <p className="muted-text text-[10px]">
                    {pesos(order.subtotal)} + envío {pesos(order.deliveryFee)}
                  </p>
                </div>
              </div>

              <div className="mt-3 flex flex-wrap items-center gap-2">
                <select
                  value={order.status}
                  disabled={busy === order.id}
                  onChange={(event) => changeStatus(order, event.target.value)}
                  className="input-field min-h-11 rounded-lg px-3 text-xs font-bold"
                  aria-label={`Estado de ${order.orderNumber}`}
                >
                  {STATUSES.map((status) => (
                    <option key={status.value} value={status.value}>
                      {status.label}
                    </option>
                  ))}
                </select>
                <a
                  href={`tel:${order.customerPhone.replace(/[^\d+]/g, "")}`}
                  className="btn-outline flex min-h-11 items-center gap-1 rounded-lg px-3 text-xs font-bold"
                >
                  <Phone size={13} /> Llamar
                </a>
                <a
                  href={`https://wa.me/${whatsappNumber(order.customerPhone)}?text=${encodeURIComponent(messageFor(order))}`}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="btn-primary flex min-h-11 items-center gap-1 rounded-lg px-3 text-xs font-bold"
                >
                  <MessageCircle size={13} /> WhatsApp
                </a>
                {reviewUrl?.startsWith("https://") && (
                  <a
                    href={`https://wa.me/${whatsappNumber(order.customerPhone)}?text=${encodeURIComponent(reviewMessageFor(order))}`}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="btn-outline flex min-h-11 items-center gap-1 rounded-lg px-3 text-xs font-bold"
                    title="Abrir WhatsApp con un pedido de reseña 5 estrellas"
                  >
                    <Star size={13} /> Pedir reseña
                  </a>
                )}
                <button
                  type="button"
                  onClick={() => setExpanded(expanded === order.id ? null : order.id)}
                  className="btn-outline ml-auto flex min-h-11 items-center gap-1 rounded-lg px-3 text-xs font-bold"
                  aria-expanded={expanded === order.id}
                >
                  Detalle <ChevronDown size={14} />
                </button>
              </div>

              {expanded === order.id && (
                <div className="anim-fade-in mt-3 rounded-xl bg-black/30 p-3 text-xs">
                  <ul className="space-y-1">
                    {order.items.map((item, index) => (
                      <li key={index} className="flex justify-between gap-3">
                        <span className="truncate">
                          {item.quantity}x {item.titleSnapshot}
                        </span>
                        <span className="font-bold">{pesos(item.quantity * item.unitPriceSnapshot)}</span>
                      </li>
                    ))}
                  </ul>
                  {order.address && (
                    <p className="muted-text mt-2">Entrega: {order.address}</p>
                  )}
                  {order.notes && <p className="muted-text mt-1">Notas: {order.notes}</p>}
                  <p className="muted-text mt-2">Teléfono: {order.customerPhone}</p>
                </div>
              )}
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
