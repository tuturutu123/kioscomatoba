"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { Save, TriangleAlert } from "lucide-react";
import { adminFetch } from "@/components/admin/admin-client";

export type StoreSettings = {
  whatsappNumber: string;
  address: string;
  mapsUrl: string | null;
  instagramUrl: string | null;
  commercialEmail: string | null;
  googleReviewUrl: string | null;
  deliveryFee: number;
  deliveryEnabled: boolean;
  deliveryHours: string | null;
  transferAlias: string | null;
  maintenanceMode: boolean;
  legalName: string | null;
  cuit: string | null;
  supportEmail: string | null;
};

export function StoreManager({ initial }: { initial: StoreSettings }) {
  const router = useRouter();
  const [form, setForm] = useState({
    whatsappNumber: initial.whatsappNumber,
    address: initial.address,
    mapsUrl: initial.mapsUrl ?? "",
    instagramUrl: initial.instagramUrl ?? "",
    commercialEmail: initial.commercialEmail ?? "",
    googleReviewUrl: initial.googleReviewUrl ?? "",
    deliveryFee: String(initial.deliveryFee / 100),
    deliveryEnabled: initial.deliveryEnabled,
    deliveryHours: initial.deliveryHours ?? "",
    transferAlias: initial.transferAlias ?? "",
    maintenanceMode: initial.maintenanceMode,
    legalName: initial.legalName ?? "",
    cuit: initial.cuit ?? "",
    supportEmail: initial.supportEmail ?? "",
  });
  const [error, setError] = useState("");
  const [message, setMessage] = useState("");
  const [saving, setSaving] = useState(false);

  async function save(event: React.FormEvent) {
    event.preventDefault();
    setSaving(true);
    setError("");
    setMessage("");
    try {
      await adminFetch("/api/admin/store", {
        method: "PATCH",
        body: {
          ...form,
          deliveryFee: Math.round(Number(form.deliveryFee) * 100),
          mapsUrl: form.mapsUrl || null,
          instagramUrl: form.instagramUrl || null,
          commercialEmail: form.commercialEmail || null,
          googleReviewUrl: form.googleReviewUrl || null,
          deliveryHours: form.deliveryHours || null,
          transferAlias: form.transferAlias || null,
          legalName: form.legalName || null,
          cuit: form.cuit || null,
          supportEmail: form.supportEmail || null,
        },
      });
      setMessage("Configuración guardada");
      router.refresh();
    } catch (cause) {
      setError(cause instanceof Error ? cause.message : "No se pudo guardar");
    } finally {
      setSaving(false);
    }
  }

  return (
    <div className="max-w-3xl space-y-5">
      <div>
        <h1 className="text-2xl font-black">Configuración de la tienda</h1>
        <p className="muted-text text-sm">
          Datos que usa el checkout para generar el mensaje de WhatsApp.
        </p>
      </div>

      {message && <p className="text-sm font-bold text-[var(--accent-primary)]">{message}</p>}
      {error && <p className="text-sm font-bold text-red-400">{error}</p>}

      <form onSubmit={save} className="surface-card space-y-4 rounded-2xl p-5">
        <div className="grid gap-3 sm:grid-cols-2">
          <label className="block text-xs font-bold">
            WhatsApp (formato internacional, sin +)
            <input
              required
              pattern="\d{8,15}"
              value={form.whatsappNumber}
              onChange={(event) =>
                setForm((current) => ({ ...current, whatsappNumber: event.target.value }))
              }
              className="input-field mt-1 min-h-11 w-full rounded-lg px-3 text-sm"
              placeholder="5493531234567"
            />
          </label>
          <label className="block text-xs font-bold">
            Costo de delivery ($)
            <input
              type="number"
              required
              min={0}
              step="0.01"
              value={form.deliveryFee}
              onChange={(event) =>
                setForm((current) => ({ ...current, deliveryFee: event.target.value }))
              }
              className="input-field mt-1 min-h-11 w-full rounded-lg px-3 text-sm"
            />
          </label>
        </div>

        <label className="block text-xs font-bold">
          Dirección
          <input
            required
            minLength={4}
            maxLength={300}
            value={form.address}
            onChange={(event) =>
              setForm((current) => ({ ...current, address: event.target.value }))
            }
            className="input-field mt-1 min-h-11 w-full rounded-lg px-3 text-sm"
          />
        </label>

        <label className="block text-xs font-bold">
          Link de Google Maps
          <input
            type="url"
            maxLength={500}
            value={form.mapsUrl}
            onChange={(event) =>
              setForm((current) => ({ ...current, mapsUrl: event.target.value }))
            }
            className="input-field mt-1 min-h-11 w-full rounded-lg px-3 text-sm"
            placeholder="https://www.google.com/maps/search/..."
          />
        </label>

        <div className="space-y-3 rounded-xl border border-[var(--border-color)] bg-black/30 p-4">
          <p className="text-xs font-bold text-[var(--accent-primary)]">
            Redes, contacto y reseñas
          </p>
          <p className="muted-text text-[11px]">
            Estos enlaces aparecen en el pie de la tienda. El de reseñas también se ofrece
            al confirmar cada pedido. Completá solo datos reales.
          </p>
          <label className="block text-xs font-bold">
            Instagram (URL completa)
            <input
              type="url"
              maxLength={500}
              value={form.instagramUrl}
              onChange={(event) =>
                setForm((current) => ({ ...current, instagramUrl: event.target.value }))
              }
              className="input-field mt-1 min-h-11 w-full rounded-lg px-3 text-sm"
              placeholder="https://www.instagram.com/tu_perfil"
            />
          </label>
          <label className="block text-xs font-bold">
            Gmail comercial / correo de contacto
            <input
              type="email"
              maxLength={255}
              value={form.commercialEmail}
              onChange={(event) =>
                setForm((current) => ({ ...current, commercialEmail: event.target.value }))
              }
              className="input-field mt-1 min-h-11 w-full rounded-lg px-3 text-sm"
              placeholder="tienda@gmail.com"
            />
          </label>
          <label className="block text-xs font-bold">
            Link directo a reseñas de Google Maps (5 estrellas)
            <input
              type="url"
              maxLength={500}
              value={form.googleReviewUrl}
              onChange={(event) =>
                setForm((current) => ({ ...current, googleReviewUrl: event.target.value }))
              }
              className="input-field mt-1 min-h-11 w-full rounded-lg px-3 text-sm"
              placeholder="https://maps.app.goo.gl/..."
            />
          </label>
        </div>

        <label className="block text-xs font-bold">
          Alias para transferencias
          <input
            maxLength={120}
            value={form.transferAlias}
            onChange={(event) =>
              setForm((current) => ({ ...current, transferAlias: event.target.value }))
            }
            className="input-field mt-1 min-h-11 w-full rounded-lg px-3 text-sm"
            placeholder="MI.ALIAS.MATOBA"
          />
        </label>

        <label className="block text-xs font-bold">
          Horarios de entrega / retiro
          <input
            maxLength={180}
            value={form.deliveryHours}
            onChange={(event) =>
              setForm((current) => ({ ...current, deliveryHours: event.target.value }))
            }
            className="input-field mt-1 min-h-11 w-full rounded-lg px-3 text-sm"
            placeholder="Abierto 24 horas, todos los días"
          />
        </label>

        <div className="space-y-3 rounded-xl border border-[var(--border-color)] bg-black/30 p-4">
          <p className="text-xs font-bold text-[var(--accent-primary)]">
            Datos legales — completar antes de publicar
          </p>
          <p className="muted-text text-[11px]">
            Se muestran en los términos, la política de privacidad y el aviso legal.
          </p>
          <label className="block text-xs font-bold">
            Razón social (nombre del titular)
            <input
              maxLength={180}
              value={form.legalName}
              onChange={(event) =>
                setForm((current) => ({ ...current, legalName: event.target.value }))
              }
              className="input-field mt-1 min-h-11 w-full rounded-lg px-3 text-sm"
              placeholder="Nombre o razón social de Mirna"
            />
          </label>
          <div className="grid gap-3 sm:grid-cols-2">
            <label className="block text-xs font-bold">
              CUIT (11 dígitos, sin guiones)
              <input
                inputMode="numeric"
                pattern="\d{11}"
                maxLength={11}
                value={form.cuit}
                onChange={(event) =>
                  setForm((current) => ({ ...current, cuit: event.target.value.replace(/\D/g, "") }))
                }
                className="input-field mt-1 min-h-11 w-full rounded-lg px-3 text-sm"
                placeholder="20123456789"
              />
            </label>
            <label className="block text-xs font-bold">
              Email de atención al consumidor
              <input
                type="email"
                maxLength={255}
                value={form.supportEmail}
                onChange={(event) =>
                  setForm((current) => ({ ...current, supportEmail: event.target.value }))
                }
                className="input-field mt-1 min-h-11 w-full rounded-lg px-3 text-sm"
                placeholder="hola@kioscomatoba.com.ar"
              />
            </label>
          </div>
        </div>

        <div className="space-y-2 rounded-xl bg-black/30 p-4">
          <label className="flex items-center gap-2 text-sm font-bold">
            <input
              type="checkbox"
              checked={form.deliveryEnabled}
              onChange={(event) =>
                setForm((current) => ({ ...current, deliveryEnabled: event.target.checked }))
              }
            />
            Aceptar pedidos con delivery
          </label>
          <label className="flex items-center gap-2 text-sm font-bold">
            <input
              type="checkbox"
              checked={form.maintenanceMode}
              onChange={(event) =>
                setForm((current) => ({ ...current, maintenanceMode: event.target.checked }))
              }
            />
            <TriangleAlert size={15} className="promo-text" /> Modo mantenimiento
          </label>
          {form.maintenanceMode && (
            <p className="promo-text text-xs font-semibold">
              El checkout se bloquea hasta que lo desactives.
            </p>
          )}
        </div>

        <button
          type="submit"
          disabled={saving}
          className="btn-primary flex min-h-12 w-full items-center justify-center gap-2 rounded-xl text-sm font-bold disabled:opacity-50"
        >
          <Save size={16} /> {saving ? "Guardando..." : "Guardar configuración"}
        </button>
      </form>
    </div>
  );
}
