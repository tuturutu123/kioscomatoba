import { NextResponse, type NextRequest } from "next/server";
import type { z } from "zod";

export function getClientIp(request: NextRequest): string {
  const forwarded = request.headers.get("x-forwarded-for");
  const realIp = request.headers.get("x-real-ip");
  const candidate = forwarded?.split(",")[0]?.trim() || realIp || "unknown";
  return candidate.slice(0, 64);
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
