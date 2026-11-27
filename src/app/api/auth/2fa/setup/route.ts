import { NextResponse, type NextRequest } from "next/server";
import { authorize } from "@/lib/auth";
import { getClientIp, jsonError } from "@/lib/http";
import { prisma } from "@/lib/prisma";
import { encryptSecret } from "@/lib/crypto";
import { generateTotpSecret, totpKeyUri } from "@/lib/totp";
import { safeLogAudit } from "@/lib/audit";

export const runtime = "nodejs";

export async function POST(request: NextRequest) {
  const auth = await authorize();
  if (!auth.ok) return jsonError(auth.error, auth.status);

  const secret = generateTotpSecret();
  await prisma.user.update({
    where: { id: auth.user.sub },
    data: {
      twoFactorSecret: encryptSecret(secret),
      twoFactorEnabled: false,
    },
  });
  await safeLogAudit({
    userId: auth.user.sub,
    action: "TOTP_SETUP",
    entity: "User",
    entityId: auth.user.sub,
    ipAddress: getClientIp(request),
  });

  return NextResponse.json({
    secret,
    otpauthUri: totpKeyUri(secret, auth.user.email),
  });
}
