"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { Plus, Trash2 } from "lucide-react";
import { adminFetch } from "@/components/admin/admin-client";
import { THEME_KEYS, type ThemeKey } from "@/lib/theme-keys";

const NAMES: Record<ThemeKey, string> = {
  default: "Matoba nocturno (base)",
  navidad: "Navidad",
  ano_nuevo: "Año nuevo",
  halloween: "Halloween",
  san_valentin: "San Valentín",
  mundial: "Mundial",
  dia_amigo: "Día del amigo",
  primavera: "Primavera",
};

export type AdminSchedule = {
  id: string;
  themeKey: ThemeKey;
  startsAt: string;
  endsAt: string;
  bannerText: string | null;
  active: boolean;
};

export function FestivalManager({
  activeTheme,
  autoScheduleEnabled,
  bannerText,
  schedules,
}: {
  activeTheme: ThemeKey;
  autoScheduleEnabled: boolean;
  bannerText: string | null;
  schedules: AdminSchedule[];
}) {
  const router = useRouter();
  const [theme, setTheme] = useState<ThemeKey>(activeTheme);
  const [auto, setAuto] = useState(autoScheduleEnabled);
  const [banner, setBanner] = useState(bannerText ?? "");
  const [error, setError] = useState("");
  const [message, setMessage] = useState("");

  const [newTheme, setNewTheme] = useState<ThemeKey>("navidad");
  const [newStarts, setNewStarts] = useState("");
  const [newEnds, setNewEnds] = useState("");
  const [newBanner, setNewBanner] = useState("");

  async function saveTheme(event: React.FormEvent) {
    event.preventDefault();
    try {
      setError("");
      await adminFetch("/api/admin/theme", {
        method: "PATCH",
        body: {
          activeTheme: theme,
          autoScheduleEnabled: auto,
          topBannerText: banner || null,
        },
      });
      setMessage("Tema guardado");
      router.refresh();
    } catch (cause) {
      setError(cause instanceof Error ? cause.message : "No se pudo guardar el tema");
    }
  }

  async function addSchedule(event: React.FormEvent) {
    event.preventDefault();
    const startsMs = Date.parse(newStarts);
    const endsMs = Date.parse(newEnds);
    if (!newStarts || !newEnds || Number.isNaN(startsMs) || Number.isNaN(endsMs) || startsMs >= endsMs) {
      setError("Elegí fechas válidas: el fin debe ser posterior al inicio");
      return;
    }
    try {
      setError("");
      await adminFetch("/api/admin/theme/schedules", {
        method: "POST",
        body: {
          themeKey: newTheme,
          startsAt: new Date(newStarts).toISOString(),
          endsAt: new Date(newEnds).toISOString(),
          bannerText: newBanner || null,
          active: true,
        },
      });
      setNewStarts("");
      setNewEnds("");
      setNewBanner("");
      setMessage("Festividad programada");
      router.refresh();
    } catch (cause) {
      setError(cause instanceof Error ? cause.message : "No se pudo programar");
    }
  }

  async function toggleSchedule(schedule: AdminSchedule) {
    try {
      await adminFetch(`/api/admin/theme/schedules/${schedule.id}`, {
        method: "PATCH",
        body: {
          themeKey: schedule.themeKey,
          startsAt: new Date(schedule.startsAt).toISOString(),
          endsAt: new Date(schedule.endsAt).toISOString(),
          bannerText: schedule.bannerText,
          active: !schedule.active,
        },
      });
      router.refresh();
    } catch (cause) {
      setError(cause instanceof Error ? cause.message : "No se pudo cambiar el estado");
    }
  }

  async function removeSchedule(id: string) {
    if (!window.confirm("¿Eliminar esta programación?")) return;
    try {
      await adminFetch(`/api/admin/theme/schedules/${id}`, { method: "DELETE" });
      setMessage("Programación eliminada");
      router.refresh();
    } catch (cause) {
      setError(cause instanceof Error ? cause.message : "No se pudo eliminar");
    }
  }

  return (
    <div className="space-y-5">
      <div>
        <h1 className="text-2xl font-black">Festividades y estilos</h1>
        <p className="muted-text text-sm">
          La base nocturna siempre queda; las fiestas cambian la paleta y los
          detalles decorativos.
        </p>
      </div>

      {message && <p className="text-sm font-bold text-[var(--accent-primary)]">{message}</p>}
      {error && <p className="text-sm font-bold text-red-400">{error}</p>}

      <div className="grid gap-4 lg:grid-cols-2">
        <form onSubmit={saveTheme} className="surface-card space-y-3 rounded-2xl p-5">
          <h2 className="text-lg font-black">Tema manual</h2>
          <label className="block text-xs font-bold">
            Estilo activo
            <select
              value={theme}
              onChange={(event) => setTheme(event.target.value as ThemeKey)}
              className="input-field mt-1 min-h-11 w-full rounded-lg px-3 text-sm"
            >
              {THEME_KEYS.map((key) => (
                <option key={key} value={key}>
                  {NAMES[key]}
                </option>
              ))}
            </select>
          </label>
          <label className="block text-xs font-bold">
            Texto de la barra superior
            <input
              maxLength={300}
              value={banner}
              onChange={(event) => setBanner(event.target.value)}
              className="input-field mt-1 min-h-11 w-full rounded-lg px-3 text-sm"
            />
          </label>
          <label className="flex items-center gap-2 text-xs font-bold">
            <input
              type="checkbox"
              checked={auto}
              onChange={(event) => setAuto(event.target.checked)}
            />
            Activar programación automática por fechas
          </label>
          <button type="submit" className="btn-primary min-h-12 w-full rounded-xl text-sm font-bold">
            Guardar tema
          </button>
        </form>

        <div className={`surface-card matoba-hero anim-fade-in rounded-2xl p-5`} data-theme={theme}>
          <p className="promo-text text-xs font-black uppercase tracking-widest">Vista previa</p>
          <h2 className="mt-2 text-2xl font-black">Kiosco <span className="accent-text">Matoba</span> 24HS</h2>
          <p className="muted-text mt-1 text-sm">{banner || "Abierto 24hs · Delivery en Villa María"}</p>
          <div className="mt-4 flex flex-wrap gap-2">
            <span className="btn-primary rounded-lg px-3 py-2 text-xs">Ver catálogo</span>
            <span className="btn-outline rounded-lg px-3 py-2 text-xs">Combos</span>
            <span className="rounded-full bg-[var(--badge-promo)] px-3 py-2 text-xs font-black text-black">
              -20%
            </span>
          </div>
          <p className="muted-text mt-4 text-[11px]">
            La programación automática está {auto ? "activada" : "desactivada"}. Sin fechas vigentes se usa el tema elegido arriba.
          </p>
        </div>
      </div>

      <section className="surface-card rounded-2xl p-5">
        <h2 className="text-lg font-black">Calendario de festividades</h2>
        <form onSubmit={addSchedule} className="mt-4 grid gap-3 sm:grid-cols-2 lg:grid-cols-5">
          <label className="text-xs font-bold">
            Tema
            <select
              value={newTheme}
              onChange={(event) => setNewTheme(event.target.value as ThemeKey)}
              className="input-field mt-1 min-h-11 w-full rounded-lg px-3 text-sm"
            >
              {THEME_KEYS.filter((key) => key !== "default").map((key) => (
                <option key={key} value={key}>
                  {NAMES[key]}
                </option>
              ))}
            </select>
          </label>
          <label className="text-xs font-bold">
            Desde
            <input
              required
              type="datetime-local"
              value={newStarts}
              onChange={(event) => setNewStarts(event.target.value)}
              className="input-field mt-1 min-h-11 w-full rounded-lg px-3 text-sm"
            />
          </label>
          <label className="text-xs font-bold">
            Hasta
            <input
              required
              type="datetime-local"
              value={newEnds}
              onChange={(event) => setNewEnds(event.target.value)}
              className="input-field mt-1 min-h-11 w-full rounded-lg px-3 text-sm"
            />
          </label>
          <label className="text-xs font-bold">
            Banner
            <input
              maxLength={300}
              value={newBanner}
              onChange={(event) => setNewBanner(event.target.value)}
              className="input-field mt-1 min-h-11 w-full rounded-lg px-3 text-sm"
            />
          </label>
          <button
            type="submit"
            disabled={!newStarts || !newEnds}
            className="btn-primary flex min-h-11 items-center justify-center gap-2 self-end rounded-xl px-4 text-sm font-bold disabled:opacity-50"
          >
            <Plus size={15} /> Programar
          </button>
        </form>

        <div className="mt-5 space-y-2">
          {schedules.length === 0 && (
            <p className="muted-text text-sm">No hay festividades programadas.</p>
          )}
          {schedules.map((schedule) => (
            <div
              key={schedule.id}
              className="flex flex-wrap items-center gap-3 rounded-xl border border-[var(--border-color)] p-3 text-xs"
            >
              <div className="min-w-0 flex-1">
                <p className="font-bold">{NAMES[schedule.themeKey]}</p>
                <p className="muted-text">
                  {new Date(schedule.startsAt).toLocaleString("es-AR")} →{" "}
                  {new Date(schedule.endsAt).toLocaleString("es-AR")}
                </p>
              </div>
              <button
                type="button"
                onClick={() => toggleSchedule(schedule)}
                className={`min-h-10 rounded-full px-3 text-[11px] font-bold ${
                  schedule.active ? "btn-primary" : "btn-outline muted-text"
                }`}
              >
                {schedule.active ? "Activa" : "Pausada"}
              </button>
              <button
                type="button"
                onClick={() => removeSchedule(schedule.id)}
                className="rounded-lg p-2 text-red-400 hover:bg-red-500/10"
                aria-label="Eliminar programación"
              >
                <Trash2 size={15} />
              </button>
            </div>
          ))}
        </div>
      </section>
    </div>
  );
}
