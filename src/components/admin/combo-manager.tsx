"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { Pencil, Plus, Trash2, X } from "lucide-react";
import { adminFetch, pesos } from "@/components/admin/admin-client";

export type AdminCombo = {
  id: string;
  name: string;
  description: string | null;
  price: number;
  compareAtPrice: number | null;
  badgeText: string | null;
  imageUrl: string | null;
  isActive: boolean;
  isFeatured: boolean;
  startsAt: string | null;
  endsAt: string | null;
  items: { productId: string; productName: string; quantity: number }[];
};

type ProductOption = { id: string; name: string };

type FormState = {
  name: string;
  description: string;
  price: string;
  compareAtPrice: string;
  badgeText: string;
  imageUrl: string;
  isActive: boolean;
  isFeatured: boolean;
  startsAt: string;
  endsAt: string;
  items: Record<string, string>;
};

function toLocalInput(iso: string | null) {
  return iso ? new Date(iso).toISOString().slice(0, 16) : "";
}

export function ComboManager({
  combos,
  products,
}: {
  combos: AdminCombo[];
  products: ProductOption[];
}) {
  const router = useRouter();
  const [editing, setEditing] = useState<AdminCombo | "new" | null>(null);
  const [form, setForm] = useState<FormState>({
    name: "",
    description: "",
    price: "",
    compareAtPrice: "",
    badgeText: "",
    imageUrl: "",
    isActive: true,
    isFeatured: false,
    startsAt: "",
    endsAt: "",
    items: {},
  });
  const [error, setError] = useState("");
  const [message, setMessage] = useState("");

  function open(combo: AdminCombo | "new") {
    setError("");
    if (combo === "new") {
      setForm({
        name: "",
        description: "",
        price: "",
        compareAtPrice: "",
        badgeText: "",
        imageUrl: "",
        isActive: true,
        isFeatured: false,
        startsAt: "",
        endsAt: "",
        items: {},
      });
    } else {
      setForm({
        name: combo.name,
        description: combo.description ?? "",
        price: String(combo.price / 100),
        compareAtPrice: combo.compareAtPrice ? String(combo.compareAtPrice / 100) : "",
        badgeText: combo.badgeText ?? "",
        imageUrl: combo.imageUrl ?? "",
        isActive: combo.isActive,
        isFeatured: combo.isFeatured,
        startsAt: toLocalInput(combo.startsAt),
        endsAt: toLocalInput(combo.endsAt),
        items: Object.fromEntries(combo.items.map((item) => [item.productId, String(item.quantity)])),
      });
    }
    setEditing(combo);
  }

  async function save(event: React.FormEvent) {
    event.preventDefault();
    const items = Object.entries(form.items)
      .filter(([, quantity]) => Number(quantity) > 0)
      .map(([productId, quantity]) => ({ productId, quantity: Number(quantity) }));

    const body = {
      name: form.name,
      description: form.description || null,
      price: Math.round(Number(form.price) * 100),
      compareAtPrice: form.compareAtPrice ? Math.round(Number(form.compareAtPrice) * 100) : null,
      badgeText: form.badgeText || null,
      imageUrl: form.imageUrl || null,
      isActive: form.isActive,
      isFeatured: form.isFeatured,
      startsAt: form.startsAt ? new Date(form.startsAt).toISOString() : null,
      endsAt: form.endsAt ? new Date(form.endsAt).toISOString() : null,
      items,
    };

    try {
      setError("");
      if (editing === "new") {
        await adminFetch("/api/admin/combos", { method: "POST", body });
        setMessage("Combo creado");
      } else if (editing) {
        await adminFetch(`/api/admin/combos/${editing.id}`, { method: "PATCH", body });
        setMessage("Combo actualizado");
      }
      setEditing(null);
      router.refresh();
    } catch (cause) {
      setError(cause instanceof Error ? cause.message : "No se pudo guardar el combo");
    }
  }

  async function deactivate(combo: AdminCombo) {
    if (!window.confirm(`¿Dar de baja el combo "${combo.name}"?`)) return;
    try {
      await adminFetch(`/api/admin/combos/${combo.id}`, { method: "DELETE" });
      setMessage("Combo dado de baja");
      router.refresh();
    } catch (cause) {
      setError(cause instanceof Error ? cause.message : "No se pudo dar de baja");
    }
  }

  return (
    <div className="space-y-5">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="text-2xl font-black">Combos y promos</h1>
          <p className="muted-text text-sm">Precios cerrados con vigencia opcional.</p>
        </div>
        <button
          type="button"
          onClick={() => open("new")}
          className="btn-primary flex min-h-11 items-center gap-2 rounded-xl px-4 text-sm"
        >
          <Plus size={15} /> Nuevo combo
        </button>
      </div>

      {message && <p className="text-sm font-bold text-[var(--accent-primary)]">{message}</p>}
      {error && <p className="text-sm font-bold text-red-400">{error}</p>}

      <div className="grid gap-3 lg:grid-cols-2">
        {combos.map((combo) => (
          <div key={combo.id} className="surface-card rounded-2xl p-4">
            <div className="flex items-start justify-between gap-3">
              <div className="min-w-0">
                <p className="truncate font-black">{combo.name}</p>
                <p className="muted-text line-clamp-2 text-xs">{combo.description}</p>
              </div>
              <span className="price-text shrink-0 text-lg">{pesos(combo.price)}</span>
            </div>
            <p className="muted-text mt-2 text-xs">
              {combo.items.map((item) => `${item.quantity}x ${item.productName}`).join(" · ")}
            </p>
            <div className="mt-3 flex flex-wrap items-center gap-2">
              <span className={`rounded-full px-2 py-1 text-[10px] font-bold ${combo.isActive ? "btn-primary" : "btn-outline"}`}>
                {combo.isActive ? "Vigente" : "Inactivo"}
              </span>
              {combo.isFeatured && (
                <span className="accent-text text-[10px] font-bold">Destacado</span>
              )}
              {combo.endsAt && (
                <span className="muted-text text-[10px]">
                  Hasta {new Date(combo.endsAt).toLocaleDateString("es-AR")}
                </span>
              )}
              <button
                type="button"
                onClick={() => open(combo)}
                className="btn-outline ml-auto flex min-h-10 items-center gap-1 rounded-lg px-3 text-xs font-bold"
              >
                <Pencil size={13} /> Editar
              </button>
              <button
                type="button"
                onClick={() => deactivate(combo)}
                className="rounded-lg p-2 text-red-400 hover:bg-red-500/10"
                aria-label={`Dar de baja ${combo.name}`}
              >
                <Trash2 size={15} />
              </button>
            </div>
          </div>
        ))}
      </div>

      {editing && (
        <div className="fixed inset-0 z-50 flex items-end justify-center bg-black/70 backdrop-blur-sm sm:items-center sm:p-4">
          <form
            onSubmit={save}
            className="surface-card anim-fade-up bottom-nav max-h-[92vh] w-full max-w-xl overflow-y-auto rounded-t-2xl p-5 sm:rounded-2xl"
          >
            <div className="flex items-center justify-between">
              <h2 className="text-lg font-black">
                {editing === "new" ? "Nuevo combo" : "Editar combo"}
              </h2>
              <button
                type="button"
                onClick={() => setEditing(null)}
                className="rounded-lg p-2 hover:bg-[var(--surface-2)]"
                aria-label="Cerrar"
              >
                <X size={18} />
              </button>
            </div>

            <div className="mt-4 space-y-3">
              <label className="block text-xs font-bold">
                Nombre
                <input
                  required
                  minLength={2}
                  value={form.name}
                  onChange={(event) => setForm((current) => ({ ...current, name: event.target.value }))}
                  className="input-field mt-1 min-h-11 w-full rounded-lg px-3 text-sm"
                />
              </label>
              <label className="block text-xs font-bold">
                Descripción
                <textarea
                  rows={2}
                  value={form.description}
                  onChange={(event) =>
                    setForm((current) => ({ ...current, description: event.target.value }))
                  }
                  className="input-field mt-1 w-full rounded-lg px-3 py-2 text-sm"
                />
              </label>
              <div className="grid grid-cols-2 gap-3">
                <label className="text-xs font-bold">
                  Precio ($)
                  <input
                    type="number"
                    required
                    min={0}
                    step="0.01"
                    value={form.price}
                    onChange={(event) =>
                      setForm((current) => ({ ...current, price: event.target.value }))
                    }
                    className="input-field mt-1 min-h-11 w-full rounded-lg px-3 text-sm"
                  />
                </label>
                <label className="text-xs font-bold">
                  Precio anterior ($)
                  <input
                    type="number"
                    min={0}
                    step="0.01"
                    value={form.compareAtPrice}
                    onChange={(event) =>
                      setForm((current) => ({ ...current, compareAtPrice: event.target.value }))
                    }
                    className="input-field mt-1 min-h-11 w-full rounded-lg px-3 text-sm"
                  />
                </label>
                <label className="text-xs font-bold">
                  Desde
                  <input
                    type="datetime-local"
                    value={form.startsAt}
                    onChange={(event) =>
                      setForm((current) => ({ ...current, startsAt: event.target.value }))
                    }
                    className="input-field mt-1 min-h-11 w-full rounded-lg px-3 text-sm"
                  />
                </label>
                <label className="text-xs font-bold">
                  Hasta
                  <input
                    type="datetime-local"
                    value={form.endsAt}
                    onChange={(event) =>
                      setForm((current) => ({ ...current, endsAt: event.target.value }))
                    }
                    className="input-field mt-1 min-h-11 w-full rounded-lg px-3 text-sm"
                  />
                </label>
              </div>
              <label className="block text-xs font-bold">
                Etiqueta (ej: «El más pedido»)
                <input
                  maxLength={60}
                  value={form.badgeText}
                  onChange={(event) =>
                    setForm((current) => ({ ...current, badgeText: event.target.value }))
                  }
                  className="input-field mt-1 min-h-11 w-full rounded-lg px-3 text-sm"
                />
              </label>
              <label className="block text-xs font-bold">
                URL de imagen
                <input
                  maxLength={500}
                  value={form.imageUrl}
                  onChange={(event) =>
                    setForm((current) => ({ ...current, imageUrl: event.target.value }))
                  }
                  className="input-field mt-1 min-h-11 w-full rounded-lg px-3 text-sm"
                  placeholder="/uploads/..."
                />
              </label>
              <div className="flex gap-4">
                <label className="flex items-center gap-2 text-xs font-bold">
                  <input
                    type="checkbox"
                    checked={form.isActive}
                    onChange={(event) =>
                      setForm((current) => ({ ...current, isActive: event.target.checked }))
                    }
                  />
                  Vigente
                </label>
                <label className="flex items-center gap-2 text-xs font-bold">
                  <input
                    type="checkbox"
                    checked={form.isFeatured}
                    onChange={(event) =>
                      setForm((current) => ({ ...current, isFeatured: event.target.checked }))
                    }
                  />
                  Destacado
                </label>
              </div>

              <div>
                <p className="text-xs font-bold">Productos incluidos</p>
                <div className="muted-text mt-2 max-h-52 space-y-1 overflow-y-auto rounded-xl border border-[var(--border-color)] p-2 text-xs">
                  {products.map((product) => (
                    <label key={product.id} className="flex items-center gap-2 py-1">
                      <input
                        type="checkbox"
                        checked={Number(form.items[product.id] ?? 0) > 0}
                        onChange={(event) =>
                          setForm((current) => ({
                            ...current,
                            items: {
                              ...current.items,
                              [product.id]: event.target.checked ? "1" : "0",
                            },
                          }))
                        }
                      />
                      <span className="flex-1 truncate">{product.name}</span>
                      <input
                        type="number"
                        min={1}
                        max={99}
                        value={form.items[product.id] ?? "0"}
                        onChange={(event) =>
                          setForm((current) => ({
                            ...current,
                            items: { ...current.items, [product.id]: event.target.value },
                          }))
                        }
                        className="input-field h-9 w-16 rounded-lg px-2 text-center"
                        aria-label={`Cantidad de ${product.name}`}
                      />
                    </label>
                  ))}
                </div>
              </div>
            </div>

            <button type="submit" className="btn-primary mt-5 min-h-12 w-full rounded-xl text-sm font-bold">
              Guardar combo
            </button>
          </form>
        </div>
      )}
    </div>
  );
}
