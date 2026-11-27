"use client";

import "./globals.css";

export default function GlobalError({
  retry,
}: {
  error: unknown;
  retry: () => void;
}) {
  return (
    <html lang="es-AR" data-theme="default" data-scroll-behavior="smooth">
      <body className="min-h-screen antialiased">
        <main className="flex min-h-screen flex-col items-center justify-center gap-4 px-4 text-center">
          <span className="flex h-12 w-12 items-center justify-center rounded-2xl bg-[var(--accent-primary)] text-2xl font-black text-[#0b0a14]">
            M
          </span>
          <h1 className="text-2xl font-black">Kiosco Matoba 24HS</h1>
          <p className="muted-text text-sm">
            La aplicación no pudo iniciarse. Reintentá en unos segundos.
          </p>
          <button
            type="button"
            onClick={retry}
            className="btn-primary min-h-11 rounded-lg px-5 py-2 text-sm font-bold"
          >
            Reintentar
          </button>
        </main>
      </body>
    </html>
  );
}
