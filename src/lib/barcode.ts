/**
 * Códigos de barras aceptados: EAN-8 (8), UPC-A (12) y EAN-13 (13).
 * Los escáneres USB suelen agregar espacios o guiones, así que se limpian
 * antes de validar.
 */
const BARCODE_LENGTHS = new Set([8, 12, 13]);

/** Quita espacios (incluido NBSP) y guiones; devuelve "" si no es string. */
export function normalizeBarcode(value: unknown): string {
  if (typeof value !== "string") return "";
  return value.replace(/[\s\u00a0-]+/g, "");
}

export function isValidBarcode(value: string): boolean {
  return /^\d+$/.test(value) && BARCODE_LENGTHS.has(value.length);
}

/** Devuelve el código normalizado o null si no es un EAN-8/UPC-A/EAN-13 válido. */
export function parseBarcode(value: unknown): string | null {
  const normalized = normalizeBarcode(value);
  return isValidBarcode(normalized) ? normalized : null;
}
