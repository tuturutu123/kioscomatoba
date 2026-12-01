import { NextResponse, type NextRequest } from "next/server";
import { authorize } from "@/lib/auth";
import type { Role } from "@/lib/session-token";
import { getClientIp, parseJson } from "@/lib/http";
import { safeLogAudit } from "@/lib/audit";
import type { z } from "zod";

type AuthUser = { sub: string; email: string; name: string; role: Role };

/** Doble guard: el proxy filtra la ruta y aquí se vuelve a validar sesión y rol en DB. */
export async function requireAdmin(
  request?: NextRequest,
  roles: Role[] = ["ADMIN", "STAFF"],
): Promise<
  | { ok: true; user: AuthUser; ip: string }
  | { ok: false; response: NextResponse }
> {
  const auth = await authorize(roles);
  if (!auth.ok) {
    return {
      ok: false,
      response: NextResponse.json({ error: auth.error }, { status: auth.status }),
    };
  }
  return {
    ok: true,
    user: auth.user,
    ip: request ? getClientIp(request) : "",
  };
}

export async function readAdminJson<T extends z.ZodType>(
  schema: T,
  request: NextRequest,
): Promise<{ ok: true; data: z.infer<T> } | { ok: false; response: NextResponse }> {
  const parsed = await parseJson(schema, request);
  if (!parsed.ok) {
    return {
      ok: false,
      response: NextResponse.json({ error: parsed.error }, { status: 400 }),
    };
  }
  return { ok: true, data: parsed.data };
}

/** Prisma no exporta la clase de error desde el cliente generado: basta el code. */
export function isUniqueConstraintError(error: unknown): boolean {
  return (
    typeof error === "object" &&
    error !== null &&
    "code" in error &&
    (error as { code?: unknown }).code === "P2002"
  );
}

export function slugify(value: string) {
  return value
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-+|-+$/g, "")
    .slice(0, 160);
}

export async function auditAdmin(input: {
  user: AuthUser;
  ip: string;
  action: string;
  entity: string;
  entityId?: string | null;
  metadata?: Record<string, string | number | boolean | null>;
}) {
  await safeLogAudit({
    userId: input.user.sub,
    action: input.action,
    entity: input.entity,
    entityId: input.entityId ?? null,
    metadata: input.metadata,
    ipAddress: input.ip,
  });
}
