"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { Check, Plus } from "lucide-react";
import { adminFetch } from "@/components/admin/admin-client";

export type AdminCategory = {
  id: string;
  name: string;
  slug: string;
  sortOrder: number;
  active: boolean;
  count: number;
};

export function CategoryManager({ categories }: { categories: AdminCategory[] }) {
  const router = useRouter();
  const [name, setName] = useState("");
  const [drafts, setDrafts] = useState<Record<string, { name?: string; sortOrder?: string }>>({});
  const [error, setError] = useState("");
  const [message, setMessage] = useState("");

  async function save(category: AdminCategory) {
    const nextName = drafts[category.id]?.name ?? category.name;
    const nextOrder = Number(drafts[category.id]?.sortOrder ?? category.sortOrder);
    if (!Number.isInteger(nextOrder) || nextOrder < 0) {
      setError("El orden debe ser un número entero positivo");
      return;
    }
    try {
      setError("");
      await adminFetch(`/api/admin/categories/${category.id}`, {
        method: "PATCH",
        body: { name: nextName, sortOrder: nextOrder, active: category.active },
      });
      setDrafts((current) => ({ ...current, [category.id]: {} }));
      setMessage("Categoría actualizada");
      router.refresh();
    } catch (cause) {
      setError(cause instanceof Error ? cause.message : "No se pudo guardar");
    }
  }

  async function toggle(category: AdminCategory) {
    try {
      await adminFetch(`/api/admin/categories/${category.id}`, {
        method: "PATCH",
        body: {
          name: category.name,
          sortOrder: category.sortOrder,
          active: !category.active,
        },
      });
      router.refresh();
    } catch (cause) {
      setError(cause instanceof Error ? cause.message : "No se pudo cambiar el estado");
    }
  }

  async function create(event: React.FormEvent) {
    event.preventDefault();
    try {
      setError("");
      await adminFetch("/api/admin/categories", {
        method: "POST",
        body: { name, sortOrder: categories.length + 1, active: true },
      });
      setName("");
      setMessage("Categoría creada");
      router.refresh();
    } catch (cause) {
      setError(cause instanceof Error ? cause.message : "No se pudo crear");
    }
  }

  return (
    <div className="space-y-5">
      <div>
        <h1 className="text-2xl font-black">Categorías</h1>
        <p className="muted-text text-sm">El orden define cómo se muestran en la tienda.</p>
      </div>

      {message && <p className="text-sm font-bold text-[var(--accent-primary)]">{message}</p>}
      {error && <p className="text-sm font-bold text-red-400">{error}</p>}

      <form onSubmit={create} className="surface-card flex flex-wrap gap-2 rounded-2xl p-4">
        <input
          required
          minLength={2}
          maxLength={120}
          value={name}
          onChange={(event) => setName(event.target.value)}
          placeholder="Nueva categoría"
          className="input-field min-h-11 flex-1 rounded-xl px-3 text-sm"
        />
        <button type="submit" className="btn-primary flex min-h-11 items-center gap-2 rounded-xl px-4 text-sm">
          <Plus size={15} /> Agregar
        </button>
      </form>

      <div className="surface-card rounded-2xl p-4">
        <div className="no-scrollbar overflow-x-auto">
          <table className="w-full min-w-[620px] text-left text-sm">
            <thead className="muted-text text-[11px] uppercase tracking-wider">
              <tr>
                <th className="py-2">Nombre</th>
                <th className="py-2">Orden</th>
                <th className="py-2">Productos</th>
                <th className="py-2">Estado</th>
                <th className="py-2"></th>
              </tr>
            </thead>
            <tbody>
              {categories.map((category) => (
                <tr key={category.id} className="border-t border-[var(--border-color)]">
                  <td className="py-2 pr-3">
                    <input
                      value={drafts[category.id]?.name ?? category.name}
                      onChange={(event) =>
                        setDrafts((current) => ({
                          ...current,
                          [category.id]: { ...current[category.id], name: event.target.value },
                        }))
                      }
                      className="input-field min-h-11 w-full rounded-lg px-2"
                      aria-label={`Nombre de ${category.name}`}
                    />
                  </td>
                  <td className="py-2 pr-3">
                    <input
                      type="number"
                      min={0}
                      value={drafts[category.id]?.sortOrder ?? category.sortOrder}
                      onChange={(event) =>
                        setDrafts((current) => ({
                          ...current,
                          [category.id]: { ...current[category.id], sortOrder: event.target.value },
                        }))
                      }
                      className="input-field min-h-11 w-20 rounded-lg px-2"
                      aria-label={`Orden de ${category.name}`}
                    />
                  </td>
                  <td className="muted-text py-2">{category.count}</td>
                  <td className="py-2">
                    <button
                      type="button"
                      onClick={() => toggle(category)}
                      className={`min-h-10 rounded-full px-3 text-[11px] font-bold ${
                        category.active ? "btn-primary" : "btn-outline muted-text"
                      }`}
                    >
                      {category.active ? "Visible" : "Oculta"}
                    </button>
                  </td>
                  <td className="py-2 text-right">
                    <button
                      type="button"
                      onClick={() => save(category)}
                      className="btn-primary flex h-11 w-11 items-center justify-center rounded-lg"
                      aria-label={`Guardar ${category.name}`}
                    >
                      <Check size={16} />
                    </button>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
}
