"use client";

import { useState } from "react";
import { FileUp, LoaderCircle, X } from "lucide-react";
import { adminFetch } from "@/components/admin/admin-client";
import type { ImportResult } from "@/components/admin/product-types";

type Props = {
  onClose: () => void;
  onImported: (result: ImportResult) => void;
};

export function ProductImport({ onClose, onImported }: Props) {
  const [file, setFile] = useState<File | null>(null);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const [result, setResult] = useState<ImportResult | null>(null);

  async function submit(event: React.FormEvent) {
    event.preventDefault();
    if (!file) {
      setError("Elegí un archivo .csv");
      return;
    }
    setBusy(true);
    setError("");
    try {
      const body = new FormData();
      body.append("file", file);
      const data = await adminFetch<ImportResult>("/api/admin/products/import", {
        method: "POST",
        body,
      });
      setResult(data);
      onImported(data);
    } catch (cause) {
      setError(cause instanceof Error ? cause.message : "No se pudo importar el CSV");
    } finally {
      setBusy(false);
    }
  }

  return (
    <div className="fixed inset-0 z-50 flex items-end justify-center bg-black/70 p-0 backdrop-blur-sm sm:items-center sm:p-4">
      <form
        onSubmit={submit}
        className="surface-card anim-fade-up bottom-nav max-h-[92vh] w-full max-w-lg overflow-y-auto rounded-t-2xl p-5 sm:rounded-2xl"
      >
        <div className="flex items-center justify-between">
          <h2 className="flex items-center gap-2 text-lg font-black">
            <FileUp size={18} className="accent-text" /> Importar CSV (Stop)
          </h2>
          <button
            type="button"
            onClick={onClose}
            className="rounded-lg p-2 hover:bg-[var(--surface-2)]"
            aria-label="Cerrar"
          >
            <X size={18} />
          </button>
        </div>

        <p className="muted-text mt-3 text-sm">
          Exportá el catálogo desde tu sistema de gestión y subí el archivo. Se aceptan
          separadores <code>;</code> o <code>,</code>, UTF-8 o Latin-1.
        </p>

        <div className="mt-3 rounded-xl border border-[var(--border-color)] bg-[var(--surface-2)] p-3">
          <p className="text-xs font-bold">Formato esperado</p>
          <pre className="muted-text mt-2 overflow-x-auto text-[11px]">
{`codigo;nombre;precio;categoria;stock
7791234567890;Alfajor Triple;1250,50;Alfajores;24
7791234567891;Gaseosa 500 ml;900;Gaseosas;12`}
          </pre>
          <p className="muted-text mt-2 text-[11px]">
            Columnas flexibles: codigo/barcode/ean, nombre/descripcion,
            precio/precio_venta, categoria/rubro y stock. Si el código ya existe se
            actualiza precio y stock; si no, se crea en la categoría indicada (o
            &quot;General&quot;).
          </p>
        </div>

        {error && (
          <p className="mt-3 rounded-xl border border-red-500/40 bg-red-500/10 px-3 py-2 text-sm font-semibold">
            {error}
          </p>
        )}

        <label className="mt-4 block text-xs font-bold">
          Archivo CSV
          <input
            type="file"
            accept=".csv,text/csv"
            onChange={(event) => {
              setFile(event.target.files?.[0] ?? null);
              setResult(null);
            }}
            className="input-field mt-1 block w-full cursor-pointer rounded-lg px-3 py-2 text-sm"
          />
        </label>

        {result && (
          <div className="anim-fade-in mt-3 rounded-xl border border-[var(--accent-primary)]/40 bg-[var(--surface)] p-3 text-sm">
            <p className="font-bold">
              {result.created} creados · {result.updated} actualizados ·{" "}
              {result.skipped} omitidos
            </p>
            {result.errors.length > 0 && (
              <ul className="muted-text mt-2 list-inside list-disc text-xs">
                {result.errors.slice(0, 8).map((item) => (
                  <li key={`${item.line}-${item.message}`}>
                    Línea {item.line}: {item.message}
                  </li>
                ))}
                {result.errors.length > 8 && <li>…y {result.errors.length - 8} más</li>}
              </ul>
            )}
          </div>
        )}

        <button
          type="submit"
          disabled={busy || !file}
          className="btn-primary mt-5 flex min-h-12 w-full items-center justify-center gap-2 rounded-xl text-sm font-bold disabled:opacity-60"
        >
          {busy ? (
            <>
              <LoaderCircle size={16} className="animate-spin" /> Importando...
            </>
          ) : (
            <>
              <FileUp size={16} /> Importar productos
            </>
          )}
        </button>
      </form>
    </div>
  );
}
