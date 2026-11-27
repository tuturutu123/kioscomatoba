import { NextResponse, type NextRequest } from "next/server";
import { prisma } from "@/lib/prisma";
import { getClientIp, jsonError, parseJson } from "@/lib/http";
import {
  loginSchema,
  LOCK_DURATION_MS,
  LOGIN_ACCOUNT_RATE_LIMIT,
  LOGIN_RATE_LIMIT,
  MAX_FAILED_ATTEMPTS,
} from "@/lib/validation";
import { verifyPassword, verifyPasswordDummy } from "@/lib/password";
import { consumeRateLimit } from "@/lib/rate-limit";
import { decryptSecret } from "@/lib/crypto";
import { verifyTotp } from "@/lib/totp";
import { signSessionToken } from "@/lib/session-token";
import { setSessionCookie } from "@/lib/auth";
import { safeLogAudit } from "@/lib/audit";

export const runtime = "nodejs";

export async function POST(request: NextRequest) {
  const ip = getClientIp(request);
  const body = await parseJson(loginSchema, request);
  if (!body.ok) return jsonError(body.error, 400);

  const { password, totp, website } = body.data;
  const email = body.data.email.trim().toLowerCase();

  // El límite se consume antes del honeypot para que un bot no pueda evadirlo.
  // Dos buckets: IP+email y cuenta global, para frenar rotación de IP.
  const accountLimit = await consumeRateLimit({
    bucket: "login-account",
    key: email,
    limit: LOGIN_ACCOUNT_RATE_LIMIT.limit,
    windowMs: LOGIN_ACCOUNT_RATE_LIMIT.windowMs,
  });
  if (!accountLimit.allowed) {
    await safeLogAudit({
      action: "LOGIN_RATE_LIMITED",
      entity: "User",
      metadata: { email, scope: "ACCOUNT" },
      ipAddress: ip,
    });
    return NextResponse.json(
      { error: "Demasiados intentos. Probá en unos minutos." },
      {
        status: 429,
        headers: { "Retry-After": String(accountLimit.retryAfterSeconds) },
      },
    );
  }

  const limit = await consumeRateLimit({
    bucket: "login",
    key: `${ip}:${email}`,
    limit: LOGIN_RATE_LIMIT.limit,
    windowMs: LOGIN_RATE_LIMIT.windowMs,
  });
  if (!limit.allowed) {
    await safeLogAudit({
      action: "LOGIN_RATE_LIMITED",
      entity: "User",
      metadata: { email, scope: "IP" },
      ipAddress: ip,
    });
    return NextResponse.json(
      { error: "Demasiados intentos. Probá en unos minutos." },
      { status: 429, headers: { "Retry-After": String(limit.retryAfterSeconds) } },
    );
  }

  // Honeypot: si un bot rellena el campo oculto, respuesta genérica.
  if (website) {
    await verifyPasswordDummy(password);
    return jsonError("Credenciales inválidas", 401);
  }

  const user = await prisma.user.findUnique({ where: { email } });
  const now = new Date();

  if (!user || !user.active) {
    await verifyPasswordDummy(password);
    await safeLogAudit({
      userId: user?.id ?? null,
      action: "LOGIN_FAILED",
      entity: "User",
      metadata: { email, reason: user ? "INACTIVE" : "NOT_FOUND" },
      ipAddress: ip,
    });
    return jsonError("Credenciales inválidas", 401);
  }

  if (user.lockedUntil && user.lockedUntil > now) {
    const retryAfter = Math.ceil((user.lockedUntil.getTime() - now.getTime()) / 1000);
    await safeLogAudit({
      userId: user.id,
      action: "LOGIN_BLOCKED",
      entity: "User",
      metadata: { email },
      ipAddress: ip,
    });
    return NextResponse.json(
      { error: "Cuenta bloqueada temporalmente." },
      { status: 423, headers: { "Retry-After": String(retryAfter) } },
    );
  }

  const currentUser = user;
  async function registerFailure(reason: string) {
    // FOR UPDATE serializea los intentos concurrentes: sin esto, varias
    // peticiones leen el mismo contador y se pierden incrementos.
    const result = await prisma.$transaction(async (tx) => {
      const rows = await tx.$queryRaw<
        { failedLoginAttempts: number; lockedUntil: Date | null }[]
      >`
        SELECT "failedLoginAttempts", "lockedUntil"
        FROM "User"
        WHERE "id" = ${currentUser.id}
        FOR UPDATE
      `;
      const current = rows[0];
      if (!current) return null;

      const expired = current.lockedUntil && current.lockedUntil <= new Date();
      const attempts = (expired ? 0 : current.failedLoginAttempts) + 1;
      const lockedUntil =
        attempts >= MAX_FAILED_ATTEMPTS
          ? new Date(Date.now() + LOCK_DURATION_MS)
          : null;

      await tx.user.update({
        where: { id: currentUser.id },
        data: { failedLoginAttempts: attempts, lockedUntil },
      });
      return { attempts, locked: lockedUntil !== null };
    });
    if (!result) return;

    await safeLogAudit({
      userId: currentUser.id,
      action: reason === "2FA_INVALIDO" ? "LOGIN_2FA_FAILED" : "LOGIN_FAILED",
      entity: "User",
      metadata: { email, ...result, reason },
      ipAddress: ip,
    });
  }

  if (!(await verifyPassword(password, user.passwordHash))) {
    await registerFailure("PASSWORD_INVALIDO");
    return jsonError("Credenciales inválidas", 401);
  }

  if (user.twoFactorEnabled) {
    if (!totp) {
      return NextResponse.json({ requires2FA: true });
    }
    let valid = false;
    if (user.twoFactorSecret) {
      try {
        valid = verifyTotp(decryptSecret(user.twoFactorSecret), totp);
      } catch {
        valid = false;
      }
    }
    if (!valid) {
      await registerFailure("2FA_INVALIDO");
      return jsonError("Código 2FA inválido", 401);
    }
  }

  await prisma.user.update({
    where: { id: user.id },
    data: { failedLoginAttempts: 0, lockedUntil: null },
  });

  const token = await signSessionToken({
    sub: user.id,
    email: user.email,
    name: user.name,
    role: user.role,
    sessionVersion: user.sessionVersion,
  });
  await setSessionCookie(token);

  await safeLogAudit({
    userId: user.id,
    action: "LOGIN_SUCCESS",
    entity: "User",
    metadata: { email },
    ipAddress: ip,
  });

  return NextResponse.json({
    ok: true,
    user: { id: user.id, name: user.name, email: user.email, role: user.role },
  });
}
