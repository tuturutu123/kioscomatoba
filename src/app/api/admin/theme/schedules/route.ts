import { NextResponse, type NextRequest } from "next/server";
import { auditAdmin, readAdminJson, requireAdmin } from "@/lib/admin-api";
import { scheduleSchema } from "@/lib/admin-validation";
import { prisma } from "@/lib/prisma";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

export async function POST(request: NextRequest) {
  const auth = await requireAdmin(request);
  if (!auth.ok) return auth.response;

  const body = await readAdminJson(scheduleSchema, request);
  if (!body.ok) return body.response;
  const input = body.data;

  const config = await prisma.themeConfig.findFirst();
  if (!config) {
    return NextResponse.json(
      { error: "Primero guardá la configuración de tema" },
      { status: 400 },
    );
  }

  const schedule = await prisma.themeSchedule.create({
    data: {
      themeConfigId: config.id,
      themeKey: input.themeKey,
      startsAt: new Date(input.startsAt),
      endsAt: new Date(input.endsAt),
      bannerText: input.bannerText ?? null,
      active: input.active,
    },
  });

  await auditAdmin({
    user: auth.user,
    ip: auth.ip,
    action: "THEME_SCHEDULE_CREATE",
    entity: "ThemeSchedule",
    entityId: schedule.id,
    metadata: { themeKey: schedule.themeKey },
  });

  return NextResponse.json({ ok: true, schedule }, { status: 201 });
}
