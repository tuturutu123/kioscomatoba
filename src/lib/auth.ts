import { cookies } from "next/headers";
import { prisma } from "@/lib/prisma";
import {
  SESSION_COOKIE,
  sessionCookieOptions,
  verifySessionToken,
  type Role,
  type SessionPayload,
} from "@/lib/session-token";

export async function getSession(): Promise<SessionPayload | null> {
  const cookieStore = await cookies();
  return verifySessionToken(cookieStore.get(SESSION_COOKIE)?.value);
}

export async function setSessionCookie(token: string) {
  const cookieStore = await cookies();
  cookieStore.set(SESSION_COOKIE, token, sessionCookieOptions);
}

export async function clearSessionCookie() {
  const cookieStore = await cookies();
  cookieStore.delete(SESSION_COOKIE);
}

type AuthorizationResult =
  | { ok: true; user: SessionPayload }
  | { ok: false; status: 401 | 403; error: string };

/**
 * Verificación Zero-Trust: además del proxy, cada handler vuelve a validar
 * la sesión y consulta en DB que el usuario siga activo y con el rol vigente.
 */
export async function authorize(
  allowedRoles: Role[] = ["ADMIN", "STAFF"],
): Promise<AuthorizationResult> {
  const session = await getSession();
  if (!session) return { ok: false, status: 401, error: "No autorizado" };

  const user = await prisma.user.findUnique({
    where: { id: session.sub },
    select: { id: true, active: true, role: true, sessionVersion: true },
  });

  if (!user || !user.active || user.sessionVersion !== session.sessionVersion) {
    return { ok: false, status: 401, error: "No autorizado" };
  }
  if (!allowedRoles.includes(user.role)) {
    return { ok: false, status: 403, error: "Permisos insuficientes" };
  }

  return {
    ok: true,
    user: {
      ...session,
      role: user.role,
      sub: user.id,
      sessionVersion: user.sessionVersion,
    },
  };
}
