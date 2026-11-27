import { SignJWT, jwtVerify } from "jose";
import { z } from "zod";
import { getServerEnv } from "@/lib/env";

export const SESSION_COOKIE = "matoba_session";
export const SESSION_MAX_AGE_SECONDS = 60 * 60 * 8; // 8 horas

export type Role = "ADMIN" | "STAFF";

export type SessionPayload = {
  sub: string;
  email: string;
  name: string;
  role: Role;
  sessionVersion: number;
};

const payloadSchema = z
  .object({
    sub: z.string().min(1),
    email: z.string().email(),
    name: z.string().min(1),
    role: z.enum(["ADMIN", "STAFF"]),
    sessionVersion: z.number().int().nonnegative(),
    // jose agrega estas claims estándar al verificar el JWT.
    iat: z.number().optional(),
    exp: z.number().optional(),
  })
  .strict();

function secretKey(): Uint8Array {
  return new TextEncoder().encode(getServerEnv().AUTH_SECRET);
}

export async function signSessionToken(payload: SessionPayload) {
  return new SignJWT({ ...payload })
    .setProtectedHeader({ alg: "HS256" })
    .setSubject(payload.sub)
    .setIssuedAt()
    .setExpirationTime(`${SESSION_MAX_AGE_SECONDS}s`)
    .sign(secretKey());
}

export async function verifySessionToken(
  token: string | undefined,
): Promise<SessionPayload | null> {
  if (!token) return null;
  try {
    const { payload } = await jwtVerify(token, secretKey(), {
      algorithms: ["HS256"],
    });
    const parsed = payloadSchema.safeParse(payload);
    return parsed.success ? parsed.data : null;
  } catch {
    return null;
  }
}

export const sessionCookieOptions = {
  httpOnly: true,
  secure: process.env.NODE_ENV === "production",
  sameSite: "lax" as const,
  path: "/",
  maxAge: SESSION_MAX_AGE_SECONDS,
};
