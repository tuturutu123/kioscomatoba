import { NextResponse, type NextRequest } from "next/server";
import { auditAdmin, readAdminJson, requireAdmin } from "@/lib/admin-api";
import { themeUpdateSchema } from "@/lib/admin-validation";
import { prisma } from "@/lib/prisma";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

export async function PATCH(request: NextRequest) {
  const auth = await requireAdmin(request);
  if (!auth.ok) return auth.response;

  const body = await readAdminJson(themeUpdateSchema, request);
  if (!body.ok) return body.response;
  const input = body.data;

  const current = await prisma.themeConfig.findFirst();
  const config = current
    ? await prisma.themeConfig.update({
        where: { id: current.id },
        data: {
          activeTheme: input.activeTheme,
          autoScheduleEnabled: input.autoScheduleEnabled,
          topBannerText: input.topBannerText,
        },
      })
    : await prisma.themeConfig.create({
        data: {
          id: "theme-config-matoba",
          activeTheme: input.activeTheme,
          autoScheduleEnabled: input.autoScheduleEnabled,
          topBannerText: input.topBannerText,
        },
      });

  await auditAdmin({
    user: auth.user,
    ip: auth.ip,
    action: "THEME_UPDATE",
    entity: "ThemeConfig",
    entityId: config.id,
    metadata: {
      activeTheme: config.activeTheme,
      autoScheduleEnabled: config.autoScheduleEnabled,
    },
  });

  return NextResponse.json({ ok: true, config });
}
