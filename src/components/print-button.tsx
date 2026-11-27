"use client";

import { Printer } from "lucide-react";

export function PrintButton() {
  return (
    <button
      type="button"
      onClick={() => window.print()}
      className="btn-outline no-print inline-flex items-center gap-2 rounded-lg px-3 py-2 text-xs font-bold"
    >
      <Printer size={14} /> Guardar / imprimir
    </button>
  );
}
