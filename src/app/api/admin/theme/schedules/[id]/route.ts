import { NextResponse, type NextRequest } from "next/server";
import { auditAdmin, readAdminJson, requireAdmin } from "@/lib/admin-api";
import { scheduleSchema } from "@/lib/admin-validation";
import { prisma } from "@/lib/prisma";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

type Context = { params: Promise<{ id: string }> };

export async function PATCH(request: NextRequest, context: Context) {
  const auth = await requireAdmin(request);
  if (!auth.ok) return auth.response;

  const { id } = await context.params;
  const body = await readAdminJson(scheduleSchema, request);
  if (!body.ok) return body.response;
  const input = body.data;

  const schedule = await prisma.themeSchedule.update({
    where: { id },
    data: {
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
    action: "THEME_SCHEDULE_UPDATE",
    entity: "ThemeSchedule",
    entityId: id,
    metadata: { themeKey: schedule.themeKey, active: schedule.active },
  });

  return NextResponse.json({ ok: true, schedule });
}

export async function DELETE(request: NextRequest, context: Context) {
  const auth = await requireAdmin(request);
  if (!auth.ok) return auth.response;

  const { id } = await context.params;
  await prisma.themeSchedule.delete({ where: { id } });

  await auditAdmin({
    user: auth.user,
    ip: auth.ip,
    action: "THEME_SCHEDULE_DELETE",
    entity: "ThemeSchedule",
    entityId: id,
  });

  return NextResponse.json({ ok: true });
}
