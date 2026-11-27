import { NextResponse, type NextRequest } from "next/server";
import { authorize, clearSessionCookie } from "@/lib/auth";
import { getClientIp } from "@/lib/http";
import { safeLogAudit } from "@/lib/audit";

export const runtime = "nodejs";

export async function POST(request: NextRequest) {
  const auth = await authorize();
  await clearSessionCookie();
  if (auth.ok) {
    await safeLogAudit({
      userId: auth.user.sub,
      action: "LOGOUT",
      entity: "User",
      ipAddress: getClientIp(request),
    });
  }
  return NextResponse.json({ ok: true });
}
