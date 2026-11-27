"use client";

import Link from "next/link";

export default function Error({
  retry,
}: {
  error: unknown;
  retry: () => void;
}) {
  return (
    <main className="flex min-h-[70vh] flex-col items-center justify-center gap-4 px-4 text-center">
      <p className="promo-text text-xs font-black uppercase tracking-[0.3em]">
        Kiosco Matoba 24HS
      </p>
      <h1 className="text-3xl font-black">Algo salió mal</h1>
      <p className="muted-text max-w-md text-sm">
        No pudimos cargar esta sección. Probá de nuevo; si sigue fallando, volvé al catálogo.
      </p>
      <div className="flex flex-wrap items-center justify-center gap-3">
        <button
          type="button"
          onClick={retry}
          className="btn-primary min-h-11 rounded-lg px-5 py-2 text-sm font-bold"
        >
          Reintentar
        </button>
        <Link
          href="/catalogo"
          className="btn-outline min-h-11 rounded-lg px-5 py-2 text-sm font-bold"
        >
          Ver catálogo
        </Link>
      </div>
    </main>
  );
}
