"use client";

import { useState } from "react";
import { Pencil, Upload, X } from "lucide-react";
import { adminFetch } from "@/components/admin/admin-client";
import {
  emptyProductDraft,
  type Category,
  type ProductDraft,
} from "@/components/admin/product-types";
import { isValidBarcode, normalizeBarcode } from "@/lib/barcode";

type Props = {
  mode: "create" | "edit";
  initial?: ProductDraft;
  productId?: string;
  title?: string;
  categories: Category[];
  onClose: () => void;
  onSaved: (message: string) => void;
};

export function ProductFormModal({
  mode,
  initial,
  productId,
  title,
  categories,
  onClose,
  onSaved,
}: Props) {
  const [form, setForm] = useState<ProductDraft>(initial ?? emptyProductDraft);
  const [saving, setSaving] = useState(false);
  const [uploading, setUploading] = useState(false);
  const [error, setError] = useState("");

  const heading = title ?? (mode === "create" ? "Nuevo producto" : "Editar producto");

  function update<K extends keyof ProductDraft>(field: K, value: ProductDraft[K]) {
    setForm((current) => ({ ...current, [field]: value }));
  }

  async function uploadImage(file: File) {
    setUploading(true);
    setError("");
    try {
      const body = new FormData();
      body.append("file", file);
      const data = await adminFetch<{ url: string }>("/api/admin/upload", {
        method: "POST",
        body,
      });
      update("imageUrl", data.url);
    } catch (cause) {
      setError(cause instanceof Error ? cause.message : "No se pudo subir la imagen");
    } finally {
      setUploading(false);
    }
  }

  async function submit(event: React.FormEvent) {
    event.preventDefault();
    setError("");

    const name = form.name.trim();
    if (name.length < 2) {
      setError("El nombre debe tener al menos 2 caracteres");
      return;
    }
    if (form.price.trim() === "") {
      setError("Ingresá un precio");
      return;
    }
    const price = Math.round(Number(form.price) * 100);
    const stock = Number(form.stock);
    if (!Number.isFinite(price) || price < 0 || !Number.isInteger(stock) || stock < 0) {
      setError("Precio o stock inválidos");
      return;
    }

    const barcode = normalizeBarcode(form.barcode);
    if (barcode && !isValidBarcode(barcode)) {
      setError("Código de barras inválido: usá EAN-8, UPC-A (12) o EAN-13");
      return;
    }

    const categoryId = form.categoryId || categories[0]?.id;
    if (!categoryId) {
      setError("Elegí una categoría");
      return;
    }

    const body = {
      name,
      barcode: barcode || null,
      categoryId,
      price,
      stock,
      compareAtPrice: form.compareAtPrice
        ? Math.round(Number(form.compareAtPrice) * 100)
        : null,
      description: form.description.trim() || null,
      imageUrl: form.imageUrl || null,
      isFeatured: form.isFeatured,
      isOffer: form.isOffer,
    };

    setSaving(true);
    try {
      if (mode === "create") {
        await adminFetch("/api/admin/products", { method: "POST", body });
        onSaved("Producto creado");
      } else {
        await adminFetch(`/api/admin/products/${productId}`, { method: "PATCH", body });
        onSaved(`${name} actualizado`);
      }
    } catch (cause) {
      setError(cause instanceof Error ? cause.message : "No se pudo guardar el producto");
    } finally {
      setSaving(false);
    }
  }

  return (
    <div className="fixed inset-0 z-50 flex items-end justify-center bg-black/70 p-0 backdrop-blur-sm sm:items-center sm:p-4">
      <form
        onSubmit={submit}
        className="surface-card anim-fade-up bottom-nav max-h-[92vh] w-full max-w-lg overflow-y-auto rounded-t-2xl p-5 sm:rounded-2xl"
      >
        <div className="flex items-center justify-between">
          <h2 className="text-lg font-black">{heading}</h2>
          <button
            type="button"
            onClick={onClose}
            className="rounded-lg p-2 hover:bg-[var(--surface-2)]"
            aria-label="Cerrar"
          >
            <X size={18} />
          </button>
        </div>

        {error && (
          <p className="mt-3 rounded-xl border border-red-500/40 bg-red-500/10 px-3 py-2 text-sm font-semibold">
            {error}
          </p>
        )}

        <div className="mt-4 space-y-3">
          <label className="block text-xs font-bold">
            Nombre
            <input
              required
              minLength={2}
              maxLength={180}
              value={form.name}
              onChange={(event) => update("name", event.target.value)}
              className="input-field mt-1 min-h-11 w-full rounded-lg px-3 text-sm"
            />
          </label>

          <label className="block text-xs font-bold">
            Código de barras
            <input
              inputMode="numeric"
              maxLength={20}
              value={form.barcode}
              onChange={(event) => update("barcode", event.target.value)}
              placeholder="EAN-8, UPC-A o EAN-13 (opcional)"
              className="input-field mt-1 min-h-11 w-full rounded-lg px-3 font-mono text-sm"
            />
          </label>

          <div className="grid grid-cols-2 gap-3">
            <label className="text-xs font-bold">
              Categoría
              <select
                value={form.categoryId || categories[0]?.id || ""}
                onChange={(event) => update("categoryId", event.target.value)}
                className="input-field mt-1 min-h-11 w-full rounded-lg px-3 text-sm"
              >
                {categories.map((item) => (
                  <option key={item.id} value={item.id}>
                    {item.name}
                  </option>
                ))}
              </select>
            </label>
            <label className="text-xs font-bold">
              Stock
              <input
                type="number"
                min={0}
                value={form.stock}
                onChange={(event) => update("stock", event.target.value)}
                className="input-field mt-1 min-h-11 w-full rounded-lg px-3 text-sm"
              />
            </label>
            <label className="text-xs font-bold">
              Precio ($)
              <input
                type="number"
                required
                min={0}
                step="0.01"
                value={form.price}
                onChange={(event) => update("price", event.target.value)}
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
                onChange={(event) => update("compareAtPrice", event.target.value)}
                className="input-field mt-1 min-h-11 w-full rounded-lg px-3 text-sm"
              />
            </label>
          </div>

          <label className="block text-xs font-bold">
            Descripción
            <textarea
              rows={2}
              maxLength={1000}
              value={form.description}
              onChange={(event) => update("description", event.target.value)}
              className="input-field mt-1 w-full rounded-lg px-3 py-2 text-sm"
            />
          </label>

          <div>
            <p className="text-xs font-bold">Imagen</p>
            <div className="mt-1 flex flex-wrap items-center gap-2">
              <label className="btn-outline flex min-h-11 cursor-pointer items-center gap-2 rounded-lg px-3 text-xs font-bold">
                <Upload size={14} /> {uploading ? "Subiendo..." : "Elegir imagen"}
                <input
                  type="file"
                  accept="image/jpeg,image/png,image/webp"
                  className="hidden"
                  onChange={(event) => {
                    const file = event.target.files?.[0];
                    if (file) void uploadImage(file);
                  }}
                />
              </label>
              <span className="muted-text truncate text-[11px]">
                {form.imageUrl || "JPG, PNG o WebP · máx. 2 MB"}
              </span>
            </div>
          </div>

          <div className="flex gap-4">
            {(
              [
                ["isFeatured", "Destacado"],
                ["isOffer", "Oferta"],
              ] as const
            ).map(([field, label]) => (
              <label key={field} className="flex items-center gap-2 text-xs font-bold">
                <input
                  type="checkbox"
                  checked={form[field]}
                  onChange={(event) => update(field, event.target.checked)}
                />
                {label}
              </label>
            ))}
          </div>
        </div>

        <button
          type="submit"
          disabled={saving}
          className="btn-primary mt-5 min-h-12 w-full rounded-xl text-sm font-bold disabled:opacity-60"
        >
          <Pencil size={15} className="mr-2 inline" />
          {saving
            ? "Guardando..."
            : mode === "create"
              ? "Crear producto"
              : "Guardar cambios"}
        </button>
      </form>
    </div>
  );
}
