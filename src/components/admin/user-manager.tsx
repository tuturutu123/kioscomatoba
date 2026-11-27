"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { Plus, Save, X } from "lucide-react";
import { adminFetch } from "@/components/admin/admin-client";

export type AdminUser = {
  id: string;
  name: string;
  email: string;
  role: "ADMIN" | "STAFF";
  active: boolean;
  twoFactorEnabled: boolean;
  createdAt: string;
};

type Draft = { name?: string; role?: "ADMIN" | "STAFF"; active?: boolean; password?: string };

export function UserManager({
  users,
  currentUserId,
}: {
  users: AdminUser[];
  currentUserId: string;
}) {
  const router = useRouter();
  const [drafts, setDrafts] = useState<Record<string, Draft>>({});
  const [creating, setCreating] = useState(false);
  const [form, setForm] = useState({
    name: "",
    email: "",
    password: "",
    role: "STAFF" as "ADMIN" | "STAFF",
  });
  const [error, setError] = useState("");
  const [message, setMessage] = useState("");
  const [busy, setBusy] = useState(false);

  function draftFor(user: AdminUser): Draft {
    return {
      name: drafts[user.id]?.name ?? user.name,
      role: drafts[user.id]?.role ?? user.role,
      active: drafts[user.id]?.active ?? user.active,
      password: drafts[user.id]?.password ?? "",
    };
  }

  async function save(user: AdminUser) {
    const draft = draftFor(user);
    setBusy(true);
    setError("");
    setMessage("");
    try {
      await adminFetch(`/api/admin/users/${user.id}`, {
        method: "PATCH",
        body: {
          ...(draft.name !== user.name ? { name: draft.name } : {}),
          ...(draft.role !== user.role ? { role: draft.role } : {}),
          ...(draft.active !== user.active ? { active: draft.active } : {}),
          ...(draft.password ? { password: draft.password } : {}),
        },
      });
      setDrafts((current) => ({ ...current, [user.id]: {} }));
      setMessage("Usuario actualizado");
      router.refresh();
    } catch (cause) {
      setError(cause instanceof Error ? cause.message : "No se pudo actualizar");
    } finally {
      setBusy(false);
    }
  }

  async function create(event: React.FormEvent) {
    event.preventDefault();
    setBusy(true);
    setError("");
    try {
      await adminFetch("/api/admin/users", { method: "POST", body: form });
      setCreating(false);
      setForm({ name: "", email: "", password: "", role: "STAFF" });
      setMessage("Usuario creado");
      router.refresh();
    } catch (cause) {
      setError(cause instanceof Error ? cause.message : "No se pudo crear el usuario");
    } finally {
      setBusy(false);
    }
  }

  return (
    <div className="space-y-5">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="text-2xl font-black">Usuarios del panel</h1>
          <p className="muted-text text-sm">
            Contraseñas hasheadas con bcrypt. Podés cambiar el rol o revocar el acceso.
          </p>
        </div>
        <button
          type="button"
          onClick={() => setCreating(true)}
          className="btn-primary flex min-h-11 items-center gap-2 rounded-xl px-4 text-sm"
        >
          <Plus size={15} /> Nuevo usuario
        </button>
      </div>

      {message && <p className="text-sm font-bold text-[var(--accent-primary)]">{message}</p>}
      {error && <p className="text-sm font-bold text-red-400">{error}</p>}

      <div className="surface-card rounded-2xl p-4">
        <div className="no-scrollbar overflow-x-auto">
          <table className="w-full min-w-[760px] text-left text-sm">
            <thead className="muted-text text-[11px] uppercase tracking-wider">
              <tr>
                <th className="py-2">Nombre</th>
                <th className="py-2">Email</th>
                <th className="py-2">Rol</th>
                <th className="py-2">Estado</th>
                <th className="py-2">Nueva contraseña</th>
                <th className="py-2">2FA</th>
                <th className="py-2"></th>
              </tr>
            </thead>
            <tbody>
              {users.map((user) => {
                const draft = draftFor(user);
                return (
                  <tr key={user.id} className="border-t border-[var(--border-color)]">
                    <td className="py-2 pr-3">
                      <input
                        value={draft.name}
                        onChange={(event) =>
                          setDrafts((current) => ({
                            ...current,
                            [user.id]: { ...current[user.id], name: event.target.value },
                          }))
                        }
                        className="input-field min-h-11 w-36 rounded-lg px-2 text-xs"
                        aria-label={`Nombre de ${user.email}`}
                      />
                    </td>
                    <td className="muted-text py-2 pr-3 text-xs">{user.email}</td>
                    <td className="py-2 pr-3">
                      <select
                        value={draft.role}
                        onChange={(event) =>
                          setDrafts((current) => ({
                            ...current,
                            [user.id]: {
                              ...current[user.id],
                              role: event.target.value as "ADMIN" | "STAFF",
                            },
                          }))
                        }
                        className="input-field min-h-11 rounded-lg px-2 text-xs"
                        aria-label={`Rol de ${user.email}`}
                      >
                        <option value="ADMIN">ADMIN</option>
                        <option value="STAFF">STAFF</option>
                      </select>
                    </td>
                    <td className="py-2 pr-3">
                      <button
                        type="button"
                        disabled={user.id === currentUserId}
                        onClick={() =>
                          setDrafts((current) => ({
                            ...current,
                            [user.id]: { ...current[user.id], active: !draft.active },
                          }))
                        }
                        className={`min-h-10 rounded-full px-3 text-[11px] font-bold disabled:opacity-50 ${
                          draft.active ? "btn-primary" : "btn-outline muted-text"
                        }`}
                        title={user.id === currentUserId ? "No podés desactivarte" : undefined}
                      >
                        {draft.active ? "Activo" : "Inactivo"}
                      </button>
                    </td>
                    <td className="py-2 pr-3">
                      <input
                        type="password"
                        minLength={12}
                        value={draft.password}
                        onChange={(event) =>
                          setDrafts((current) => ({
                            ...current,
                            [user.id]: { ...current[user.id], password: event.target.value },
                          }))
                        }
                        placeholder="Sin cambios"
                        className="input-field min-h-11 w-40 rounded-lg px-2 text-xs"
                        aria-label={`Nueva contraseña de ${user.email}`}
                      />
                    </td>
                    <td className="muted-text py-2 text-xs">
                      {user.twoFactorEnabled ? "Activada" : "No"}
                    </td>
                    <td className="py-2 text-right">
                      <button
                        type="button"
                        onClick={() => save(user)}
                        disabled={busy}
                        className="btn-primary flex h-11 w-11 items-center justify-center rounded-lg disabled:opacity-50"
                        aria-label={`Guardar ${user.email}`}
                      >
                        <Save size={15} />
                      </button>
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      </div>

      {creating && (
        <div className="fixed inset-0 z-50 flex items-end justify-center bg-black/70 backdrop-blur-sm sm:items-center sm:p-4">
          <form
            onSubmit={create}
            className="surface-card anim-fade-up bottom-nav max-h-[92vh] w-full max-w-md overflow-y-auto rounded-t-2xl p-5 sm:rounded-2xl"
          >
            <div className="flex items-center justify-between">
              <h2 className="text-lg font-black">Nuevo usuario</h2>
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
                  value={form.name}
                  onChange={(event) => setForm((current) => ({ ...current, name: event.target.value }))}
                  className="input-field mt-1 min-h-11 w-full rounded-lg px-3 text-sm"
                />
              </label>
              <label className="block text-xs font-bold">
                Email
                <input
                  type="email"
                  required
                  value={form.email}
                  onChange={(event) => setForm((current) => ({ ...current, email: event.target.value }))}
                  className="input-field mt-1 min-h-11 w-full rounded-lg px-3 text-sm"
                />
              </label>
              <label className="block text-xs font-bold">
                Contraseña (mínimo 12 caracteres)
                <input
                  type="password"
                  required
                  minLength={12}
                  value={form.password}
                  onChange={(event) =>
                    setForm((current) => ({ ...current, password: event.target.value }))
                  }
                  className="input-field mt-1 min-h-11 w-full rounded-lg px-3 text-sm"
                />
              </label>
              <label className="block text-xs font-bold">
                Rol
                <select
                  value={form.role}
                  onChange={(event) =>
                    setForm((current) => ({
                      ...current,
                      role: event.target.value as "ADMIN" | "STAFF",
                    }))
                  }
                  className="input-field mt-1 min-h-11 w-full rounded-lg px-3 text-sm"
                >
                  <option value="STAFF">STAFF</option>
                  <option value="ADMIN">ADMIN</option>
                </select>
              </label>
            </div>
            <button
              type="submit"
              disabled={busy}
              className="btn-primary mt-5 min-h-12 w-full rounded-xl text-sm font-bold disabled:opacity-50"
            >
              Crear usuario
            </button>
          </form>
        </div>
      )}
    </div>
  );
}
