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

  // Un 401 nunca debe reemplazar la vista del panel: se limpia la cookie
  // vencida y se vuelve al login. Los 403/400 se dejan al componente para que
  // los muestre como aviso dentro del layout.
  if (response.status === 401 && typeof window !== "undefined") {
    try {
      await fetch("/api/auth/logout", { method: "POST" });
    } catch {
      // La redirección se intenta igual.
    }
    window.location.assign(new URL("/admin/login", window.location.origin).href);
    throw new Error("Sesión vencida. Redirigiendo al inicio de sesión…");
  }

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
