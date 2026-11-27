import { FestivalManager } from "@/components/admin/festival-manager";
import { prisma } from "@/lib/prisma";
import type { ThemeKey } from "@/lib/theme-keys";

export const dynamic = "force-dynamic";

export default async function AdminFestivalPage() {
  const config = await prisma.themeConfig.findFirst({
    include: { schedules: { orderBy: { startsAt: "asc" } } },
    orderBy: { updatedAt: "desc" },
  });

  return (
    <FestivalManager
      activeTheme={(config?.activeTheme ?? "default") as ThemeKey}
      autoScheduleEnabled={config?.autoScheduleEnabled ?? false}
      bannerText={config?.topBannerText ?? null}
      schedules={(config?.schedules ?? []).map((schedule) => ({
        id: schedule.id,
        themeKey: schedule.themeKey as ThemeKey,
        startsAt: schedule.startsAt.toISOString(),
        endsAt: schedule.endsAt.toISOString(),
        bannerText: schedule.bannerText,
        active: schedule.active,
      }))}
    />
  );
}
