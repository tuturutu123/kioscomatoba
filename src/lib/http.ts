import { isIP } from "node:net";
import { NextResponse, type NextRequest } from "next/server";
import type { z } from "zod";

function firstValidIp(header: string | null): string | null {
  const candidate = header?.split(",")[0]?.trim() ?? "";
  return candidate && isIP(candidate) ? candidate.slice(0, 64) : null;
}

/**
 * IP del cliente detrás de Cloudflare + Railway/Dokploy.
 *
 * - `cf-connecting-ip` solo se acepta si el operador activó `TRUST_CLOUDFLARE=1`.
 * - `x-forwarded-for` / `x-real-ip` solo se aceptan con `TRUST_PROXY=1` (o en desarrollo).
 * - Sin esas marcas se devuelve `unknown`: agrupa a todos en el mismo bucket de rate
 *   limit (falla cerrado) antes que permitir que cualquier visitante falsifique su IP.
 * El proxy inverso debe SOBRESCRIBIR `x-forwarded-for`, no limitarse a agregarle valores.
 */
export function getClientIp(request: NextRequest): string {
  if (process.env.TRUST_CLOUDFLARE === "1") {
    const cfIp = firstValidIp(request.headers.get("cf-connecting-ip"));
    if (cfIp) return cfIp;
  }
  if (process.env.TRUST_PROXY === "1" || process.env.NODE_ENV !== "production") {
    const forwarded = firstValidIp(request.headers.get("x-forwarded-for"));
    if (forwarded) return forwarded;
    const realIp = firstValidIp(request.headers.get("x-real-ip"));
    if (realIp) return realIp;
  }
  return "unknown";
}

export async function parseJson<T extends z.ZodType>(
  schema: T,
  request: Request,
): Promise<{ ok: true; data: z.infer<T> } | { ok: false; error: string }> {
  let raw: unknown;
  try {
    raw = await request.json();
  } catch {
    return { ok: false, error: "JSON inválido" };
  }
  const parsed = schema.safeParse(raw);
  if (!parsed.success) {
    return { ok: false, error: "Datos inválidos o campos no permitidos" };
  }
  return { ok: true, data: parsed.data };
}

export function jsonError(message: string, status: number) {
  return NextResponse.json({ error: message }, { status });
}
