"use client";

import { useMemo, useState } from "react";
import { useRouter } from "next/navigation";
import {
  Check,
  Pencil,
  Plus,
  Search,
  TrendingUp,
  Upload,
  X,
  Trash2,
} from "lucide-react";
import { adminFetch, pesos } from "@/components/admin/admin-client";

export type AdminProduct = {
  id: string;
  name: string;
  slug: string;
  price: number;
  compareAtPrice: number | null;
  stock: number;
  imageUrl: string | null;
  isActive: boolean;
  isFeatured: boolean;
  isOffer: boolean;
  category: { id: string; name: string };
};

type Category = { id: string; name: string };

type Change = {
  id: string;
  name: string;
  category: string;
  oldPrice: number;
  newPrice: number;
  oldCompareAtPrice: number | null;
  newCompareAtPrice: number | null;
};

type NewProduct = {
  name: string;
  categoryId: string;
  price: string;
  stock: string;
  compareAtPrice: string;
  description: string;
  imageUrl: string;
  isFeatured: boolean;
  isOffer: boolean;
};

const emptyProduct: NewProduct = {
  name: "",
  categoryId: "",
  price: "",
  stock: "0",
  compareAtPrice: "",
  description: "",
  imageUrl: "",
  isFeatured: false,
  isOffer: false,
};

export function ProductManager({
  products,
  categories,
}: {
  products: AdminProduct[];
  categories: Category[];
}) {
  const router = useRouter();
  const [query, setQuery] = useState("");
  const [category, setCategory] = useState("");
  const [drafts, setDrafts] = useState<Record<string, { price?: string; stock?: string }>>({});
  const [busyId, setBusyId] = useState<string | null>(null);
  const [message, setMessage] = useState("");
  const [error, setError] = useState("");

  const [scope, setScope] = useState<"all" | "category">("all");
  const [bulkCategory, setBulkCategory] = useState(categories[0]?.id ?? "");
  const [percent, setPercent] = useState("20");
  const [rounding, setRounding] = useState("0");
  const [preview, setPreview] = useState<Change[] | null>(null);
  const [bulkBusy, setBulkBusy] = useState(false);

  const [creating, setCreating] = useState(false);
  const [newProduct, setNewProduct] = useState<NewProduct>(emptyProduct);
  const [uploading, setUploading] = useState(false);

  const filtered = useMemo(() => {
    const term = query.trim().toLowerCase();
    return products.filter(
      (product) =>
        (!category || product.category.id === category) &&
        (!term ||
          product.name.toLowerCase().includes(term) ||
          product.slug.includes(term)),
    );
  }, [products, query, category]);

  function draftFor(product: AdminProduct) {
    return {
      price: drafts[product.id]?.price ?? String(product.price / 100),
      stock: drafts[product.id]?.stock ?? String(product.stock),
    };
  }

  async function saveInline(product: AdminProduct) {
    const draft = draftFor(product);
    const price = Math.round(Number(draft.price) * 100);
    const stock = Number(draft.stock);
    if (!Number.isFinite(price) || price < 0 || !Number.isInteger(stock) || stock < 0) {
      setError("Precio o stock inválidos");
      return;
    }
    setBusyId(product.id);
    setError("");
    setMessage("");
    try {
      await adminFetch(`/api/admin/products/${product.id}`, {
        method: "PATCH",
        body: { price, stock },
      });
      setDrafts((current) => ({ ...current, [product.id]: {} }));
      setMessage(`${product.name} actualizado`);
      router.refresh();
    } catch (cause) {
      setError(cause instanceof Error ? cause.message : "No se pudo guardar");
    } finally {
      setBusyId(null);
    }
  }

  async function toggle(product: AdminProduct, field: "isActive" | "isFeatured" | "isOffer") {
    setBusyId(product.id);
    try {
      await adminFetch(`/api/admin/products/${product.id}`, {
        method: "PATCH",
        body: { [field]: !product[field] },
      });
      router.refresh();
    } catch (cause) {
      setError(cause instanceof Error ? cause.message : "No se pudo cambiar el estado");
    } finally {
      setBusyId(null);
    }
  }

  async function deactivate(product: AdminProduct) {
    if (!window.confirm(`¿Dar de baja "${product.name}"? No se borra el historial.`)) return;
    setBusyId(product.id);
    try {
      await adminFetch(`/api/admin/products/${product.id}`, { method: "DELETE" });
      setMessage(`${product.name} dado de baja`);
      router.refresh();
    } catch (cause) {
      setError(cause instanceof Error ? cause.message : "No se pudo dar de baja");
    } finally {
      setBusyId(null);
    }
  }

  function bulkBody(previewOnly: boolean) {
    return {
      scope,
      ...(scope === "category" ? { categoryId: bulkCategory } : {}),
      percent: Number(percent),
      roundToCents: Number(rounding),
      preview: previewOnly,
    };
  }

  async function doPreview() {
    setBulkBusy(true);
    setError("");
    try {
      const data = await adminFetch<{ changes: Change[] }>("/api/admin/products/bulk-increase", {
        method: "POST",
        body: bulkBody(true),
      });
      setPreview(data.changes);
      if (data.changes.length === 0) setMessage("No hay productos activos en ese alcance.");
    } catch (cause) {
      setError(cause instanceof Error ? cause.message : "No se pudo previsualizar");
    } finally {
      setBulkBusy(false);
    }
  }

  async function applyBulk() {
    if (!window.confirm(`¿Aplicar el aumento a ${preview?.length ?? 0} productos?`)) return;
    setBulkBusy(true);
    try {
      const data = await adminFetch<{ count: number }>("/api/admin/products/bulk-increase", {
        method: "POST",
        body: bulkBody(false),
      });
      setMessage(`Aumento aplicado a ${data.count} productos`);
      setPreview(null);
      setDrafts({});
      router.refresh();
    } catch (cause) {
      setError(cause instanceof Error ? cause.message : "No se pudo aplicar el aumento");
    } finally {
      setBulkBusy(false);
    }
  }

  async function uploadImage(file: File) {
    setUploading(true);
    setError("");
    try {
      const form = new FormData();
      form.append("file", file);
      const data = await adminFetch<{ url: string }>("/api/admin/upload", {
        method: "POST",
        body: form,
      });
      setNewProduct((current) => ({ ...current, imageUrl: data.url }));
    } catch (cause) {
      setError(cause instanceof Error ? cause.message : "No se pudo subir la imagen");
    } finally {
      setUploading(false);
    }
  }

  async function createProduct(event: React.FormEvent) {
    event.preventDefault();
    setError("");
    try {
      await adminFetch("/api/admin/products", {
        method: "POST",
        body: {
          ...newProduct,
          categoryId: newProduct.categoryId || categories[0]?.id,
          price: Math.round(Number(newProduct.price) * 100),
          stock: Number(newProduct.stock),
          compareAtPrice: newProduct.compareAtPrice
            ? Math.round(Number(newProduct.compareAtPrice) * 100)
            : null,
          description: newProduct.description || null,
          imageUrl: newProduct.imageUrl || null,
        },
      });
      setCreating(false);
      setNewProduct(emptyProduct);
      setMessage("Producto creado");
      router.refresh();
    } catch (cause) {
      setError(cause instanceof Error ? cause.message : "No se pudo crear el producto");
    }
  }

  return (
    <div className="space-y-5">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="text-2xl font-black">Productos</h1>
          <p className="muted-text text-sm">
            Precio y stock se guardan al tocar ✓. Los aumentos masivos siempre se previsualizan.
          </p>
        </div>
        <button
          type="button"
          onClick={() => setCreating(true)}
          className="btn-primary flex min-h-11 items-center gap-2 rounded-xl px-4 text-sm"
        >
          <Plus size={16} /> Nuevo producto
        </button>
      </div>

      {message && (
        <p className="anim-fade-in rounded-xl border border-[var(--accent-primary)]/40 bg-[var(--surface)] px-4 py-2 text-sm font-semibold">
          {message}
        </p>
      )}
      {error && (
        <p className="rounded-xl border border-red-500/40 bg-red-500/10 px-4 py-2 text-sm font-semibold">
          {error}
        </p>
      )}

      <section className="surface-card rounded-2xl p-4">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <h2 className="flex items-center gap-2 text-lg font-black">
            <TrendingUp size={18} className="accent-text" /> Aumento masivo
          </h2>
          <span className="muted-text text-xs">Aplica sobre precios vigentes</span>
        </div>
        <div className="mt-4 grid gap-3 sm:grid-cols-2 lg:grid-cols-5">
          <label className="text-xs font-bold">
            Alcance
            <select
              value={scope}
              onChange={(event) => setScope(event.target.value as "all" | "category")}
              className="input-field mt-1 min-h-11 w-full rounded-lg px-3 text-sm"
            >
              <option value="all">Todos los productos</option>
              <option value="category">Una categoría</option>
            </select>
          </label>
          {scope === "category" && (
            <label className="text-xs font-bold">
              Categoría
              <select
                value={bulkCategory}
                onChange={(event) => setBulkCategory(event.target.value)}
                className="input-field mt-1 min-h-11 w-full rounded-lg px-3 text-sm"
              >
                {categories.map((item) => (
                  <option key={item.id} value={item.id}>
                    {item.name}
                  </option>
                ))}
              </select>
            </label>
          )}
          <label className="text-xs font-bold">
            Aumento %
            <input
              type="number"
              min={0.1}
              max={200}
              step={0.5}
              value={percent}
              onChange={(event) => setPercent(event.target.value)}
              className="input-field mt-1 min-h-11 w-full rounded-lg px-3 text-sm"
            />
          </label>
          <label className="text-xs font-bold">
            Redondeo
            <select
              value={rounding}
              onChange={(event) => setRounding(event.target.value)}
              className="input-field mt-1 min-h-11 w-full rounded-lg px-3 text-sm"
            >
              <option value="0">Sin redondear</option>
              <option value="1000">A $10</option>
              <option value="5000">A $50</option>
            </select>
          </label>
          <button
            type="button"
            onClick={doPreview}
            disabled={bulkBusy}
            className="btn-outline min-h-11 self-end rounded-xl px-4 text-sm font-bold disabled:opacity-50"
          >
            {bulkBusy ? "Calculando..." : "Previsualizar"}
          </button>
        </div>

        {preview && (
          <div className="anim-fade-up mt-4 rounded-xl border border-[var(--border-color)] bg-[var(--surface-2)] p-3">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <p className="text-sm font-bold">
                {preview.length} productos · de {pesos(preview[0]?.oldPrice ?? 0)} en adelante
              </p>
              <button
                type="button"
                onClick={applyBulk}
                disabled={bulkBusy || preview.length === 0}
                className="btn-primary min-h-11 rounded-lg px-4 text-sm disabled:opacity-50"
              >
                Aplicar a {preview.length} productos
              </button>
            </div>
            <div className="no-scrollbar mt-3 max-h-64 overflow-auto">
              <table className="w-full text-left text-xs">
                <thead className="muted-text sticky top-0 bg-[var(--surface-2)]">
                  <tr>
                    <th className="py-2">Producto</th>
                    <th className="py-2">Antes</th>
                    <th className="py-2">Después</th>
                  </tr>
                </thead>
                <tbody>
                  {preview.map((change) => (
                    <tr key={change.id} className="border-t border-[var(--border-color)]">
                      <td className="py-2 pr-2">
                        <span className="block truncate font-semibold">{change.name}</span>
                        <span className="muted-text text-[10px]">{change.category}</span>
                      </td>
                      <td className="muted-text py-2">{pesos(change.oldPrice)}</td>
                      <td className="promo-text py-2 font-black">{pesos(change.newPrice)}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        )}
      </section>

      <section className="surface-card rounded-2xl p-4">
        <div className="flex flex-col gap-3 sm:flex-row">
          <label className="flex min-h-11 flex-1 items-center gap-2 rounded-xl bg-black/30 px-3">
            <Search size={16} className="muted-text" />
            <input
              value={query}
              onChange={(event) => setQuery(event.target.value)}
              placeholder="Buscar producto..."
              className="w-full bg-transparent text-sm outline-none"
            />
          </label>
          <select
            value={category}
            onChange={(event) => setCategory(event.target.value)}
            className="input-field min-h-11 rounded-xl px-3 text-sm"
          >
            <option value="">Todas las categorías</option>
            {categories.map((item) => (
              <option key={item.id} value={item.id}>
                {item.name}
              </option>
            ))}
          </select>
        </div>

        <p className="muted-text mt-3 text-xs">
          {filtered.length} de {products.length} productos
        </p>

        <div className="no-scrollbar mt-2 overflow-x-auto">
          <table className="w-full min-w-[720px] text-left text-sm">
            <thead className="muted-text text-[11px] uppercase tracking-wider">
              <tr>
                <th className="py-2">Producto</th>
                <th className="py-2">Precio ($)</th>
                <th className="py-2">Stock</th>
                <th className="py-2">Estados</th>
                <th className="py-2"></th>
              </tr>
            </thead>
            <tbody>
              {filtered.map((product) => {
                const draft = draftFor(product);
                return (
                  <tr key={product.id} className="border-t border-[var(--border-color)]">
                    <td className="py-3 pr-3">
                      <p className="font-bold">{product.name}</p>
                      <p className="muted-text text-[11px]">
                        {product.category.name}
                        {product.compareAtPrice ? ` · antes ${pesos(product.compareAtPrice)}` : ""}
                      </p>
                    </td>
                    <td className="py-3 pr-3">
                      <div className="flex items-center gap-1">
                        <input
                          type="number"
                          min={0}
                          step="0.01"
                          value={draft.price}
                          onChange={(event) =>
                            setDrafts((current) => ({
                              ...current,
                              [product.id]: { ...current[product.id], price: event.target.value },
                            }))
                          }
                          className="input-field min-h-11 w-28 rounded-lg px-2 text-sm"
                          aria-label={`Precio de ${product.name}`}
                        />
                        <button
                          type="button"
                          onClick={() => saveInline(product)}
                          disabled={busyId === product.id}
                          className="btn-primary flex h-11 w-11 items-center justify-center rounded-lg"
                          aria-label={`Guardar precio y stock de ${product.name}`}
                        >
                          <Check size={16} />
                        </button>
                      </div>
                    </td>
                    <td className="py-3 pr-3">
                      <input
                        type="number"
                        min={0}
                        value={draft.stock}
                        onChange={(event) =>
                          setDrafts((current) => ({
                            ...current,
                            [product.id]: { ...current[product.id], stock: event.target.value },
                          }))
                        }
                        className="input-field min-h-11 w-20 rounded-lg px-2 text-sm"
                        aria-label={`Stock de ${product.name}`}
                      />
                    </td>
                    <td className="py-3">
                      <div className="flex flex-wrap gap-1">
                        {(
                          [
                            ["isActive", "Activo"],
                            ["isFeatured", "Destacado"],
                            ["isOffer", "Oferta"],
                          ] as const
                        ).map(([field, label]) => (
                          <button
                            key={field}
                            type="button"
                            onClick={() => toggle(product, field)}
                            className={`min-h-10 rounded-full px-2.5 text-[11px] font-bold ${
                              product[field] ? "btn-primary" : "btn-outline muted-text"
                            }`}
                          >
                            {label}
                          </button>
                        ))}
                      </div>
                    </td>
                    <td className="py-3 text-right">
                      <button
                        type="button"
                        onClick={() => deactivate(product)}
                        className="rounded-lg p-2 text-red-400 hover:bg-red-500/10"
                        aria-label={`Dar de baja ${product.name}`}
                      >
                        <Trash2 size={16} />
                      </button>
                    </td>
                  </tr>
                );
              })}
              {filtered.length === 0 && (
                <tr>
                  <td colSpan={5} className="muted-text py-8 text-center text-sm">
                    No hay productos con ese filtro.
                  </td>
                </tr>
              )}
            </tbody>
          </table>
        </div>
      </section>

      {creating && (
        <div className="fixed inset-0 z-50 flex items-end justify-center bg-black/70 p-0 backdrop-blur-sm sm:items-center sm:p-4">
          <form
            onSubmit={createProduct}
            className="surface-card anim-fade-up bottom-nav max-h-[92vh] w-full max-w-lg overflow-y-auto rounded-t-2xl p-5 sm:rounded-2xl"
          >
            <div className="flex items-center justify-between">
              <h2 className="text-lg font-black">Nuevo producto</h2>
              <button
                type="button"
                onClick={() => setCreating(false)}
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
                  maxLength={180}
                  value={newProduct.name}
                  onChange={(event) =>
                    setNewProduct((current) => ({ ...current, name: event.target.value }))
                  }
                  className="input-field mt-1 min-h-11 w-full rounded-lg px-3 text-sm"
                />
              </label>
              <div className="grid grid-cols-2 gap-3">
                <label className="text-xs font-bold">
                  Categoría
                  <select
                    value={newProduct.categoryId || categories[0]?.id || ""}
                    onChange={(event) =>
                      setNewProduct((current) => ({ ...current, categoryId: event.target.value }))
                    }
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
                    value={newProduct.stock}
                    onChange={(event) =>
                      setNewProduct((current) => ({ ...current, stock: event.target.value }))
                    }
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
                    value={newProduct.price}
                    onChange={(event) =>
                      setNewProduct((current) => ({ ...current, price: event.target.value }))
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
                    value={newProduct.compareAtPrice}
                    onChange={(event) =>
                      setNewProduct((current) => ({
                        ...current,
                        compareAtPrice: event.target.value,
                      }))
                    }
                    className="input-field mt-1 min-h-11 w-full rounded-lg px-3 text-sm"
                  />
                </label>
              </div>
              <label className="block text-xs font-bold">
                Descripción
                <textarea
                  rows={2}
                  maxLength={1000}
                  value={newProduct.description}
                  onChange={(event) =>
                    setNewProduct((current) => ({ ...current, description: event.target.value }))
                  }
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
                    {newProduct.imageUrl || "JPG, PNG o WebP · máx. 2 MB"}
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
                      checked={newProduct[field]}
                      onChange={(event) =>
                        setNewProduct((current) => ({ ...current, [field]: event.target.checked }))
                      }
                    />
                    {label}
                  </label>
                ))}
              </div>
            </div>

            <button
              type="submit"
              className="btn-primary mt-5 min-h-12 w-full rounded-xl text-sm font-bold"
            >
              <Pencil size={15} className="mr-2 inline" /> Crear producto
            </button>
          </form>
        </div>
      )}
    </div>
  );
}
