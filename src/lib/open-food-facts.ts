const ENDPOINT = "https://world.openfoodfacts.org/api/v2/product";
const TIMEOUT_MS = 2_500;

export type BarcodeSuggestion = { name: string; brand: string | null };

type OpenFoodFactsProduct = {
  product_name?: unknown;
  generic_name?: unknown;
  brands?: unknown;
};

function firstText(...values: unknown[]): string | null {
  for (const value of values) {
    if (typeof value === "string" && value.trim()) return value.trim();
  }
  return null;
}

/**
 * Consulta opcional a Open Food Facts para prellenar nombre/marca.
 * Nunca lanza: sin internet, timeout o código desconocido devuelve null.
 */
export async function lookupBarcodeSuggestion(
  barcode: string,
): Promise<BarcodeSuggestion | null> {
  try {
    const response = await fetch(`${ENDPOINT}/${encodeURIComponent(barcode)}.json`, {
      signal: AbortSignal.timeout(TIMEOUT_MS),
      headers: { "User-Agent": "KioscoMatoba/1.0 (admin barcode lookup)" },
      cache: "no-store",
    });
    if (!response.ok) return null;

    const data = (await response.json()) as { status?: unknown; product?: OpenFoodFactsProduct };
    if (data.status !== 1 || !data.product) return null;

    const name = firstText(data.product.product_name, data.product.generic_name);
    if (!name) return null;

    const brands = firstText(data.product.brands);
    return {
      name: name.slice(0, 180),
      brand: brands ? brands.split(",")[0]!.trim().slice(0, 120) || null : null,
    };
  } catch {
    return null;
  }
}
