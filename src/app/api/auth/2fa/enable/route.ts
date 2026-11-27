import { NextResponse, type NextRequest } from "next/server";
import { authorize } from "@/lib/auth";
import { getClientIp, jsonError, parseJson } from "@/lib/http";
import { totpSchema } from "@/lib/validation";
import { prisma } from "@/lib/prisma";
import { decryptSecret } from "@/lib/crypto";
import { verifyTotp } from "@/lib/totp";
import { safeLogAudit } from "@/lib/audit";

export const runtime = "nodejs";

export async function POST(request: NextRequest) {
  const auth = await authorize();
  if (!auth.ok) return jsonError(auth.error, auth.status);

  const body = await parseJson(totpSchema, request);
  if (!body.ok) return jsonError(body.error, 400);

  const user = await prisma.user.findUnique({
    where: { id: auth.user.sub },
    select: { twoFactorSecret: true },
  });
  if (!user?.twoFactorSecret) return jsonError("Primero generá el secreto 2FA", 400);

  let valid = false;
  try {
    valid = verifyTotp(decryptSecret(user.twoFactorSecret), body.data.token);
  } catch {
    valid = false;
  }
  if (!valid) return jsonError("Código 2FA inválido", 400);

  await prisma.user.update({
    where: { id: auth.user.sub },
    data: { twoFactorEnabled: true, sessionVersion: { increment: 1 } },
  });
  await safeLogAudit({
    userId: auth.user.sub,
    action: "TOTP_ENABLED",
    entity: "User",
    entityId: auth.user.sub,
    ipAddress: getClientIp(request),
  });

  return NextResponse.json({ ok: true });
}
