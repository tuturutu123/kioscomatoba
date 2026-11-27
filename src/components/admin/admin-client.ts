export async function adminFetch<T>(
  url: string,
  options: { method?: string; body?: unknown } = {},
): Promise<T> {
  const isForm = options.body instanceof FormData;
  const response = await fetch(url, {
    method: options.method ?? "GET",
    headers: isForm
      ? undefined
      : options.body === undefined
        ? undefined
        : { "Content-Type": "application/json" },
    body:
      options.body === undefined
        ? undefined
        : isForm
          ? (options.body as FormData)
          : JSON.stringify(options.body),
  });

  const data: unknown = await response.json().catch(() => ({}));
  if (!response.ok) {
    const message =
      typeof data === "object" && data !== null && "error" in data
        ? String((data as { error: unknown }).error)
        : "No se pudo completar la operación";
    throw new Error(message);
  }
  return data as T;
}

export function pesos(cents: number) {
  return `$${(cents / 100).toLocaleString("es-AR")}`;
}
