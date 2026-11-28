import { prisma } from "@/lib/prisma";
import { type ThemeKey } from "@/lib/theme-keys";

export { THEME_KEYS, type ThemeKey } from "@/lib/theme-keys";

export type ResolvedTheme = {
  theme: ThemeKey;
  bannerText: string;
  scheduled: boolean;
};

const FALLBACK: ResolvedTheme = {
  theme: "default",
  bannerText: "Abierto 24hs · Delivery en Villa María",
  scheduled: false,
};

/**
 * Resuelve el tema en el servidor. Por defecto el estilo nocturno de Matoba
 * es permanente: solo se aplica otro tema si el admin activó programación
 * y la fecha actual cae dentro de un schedule activo.
 */
export async function getResolvedTheme(): Promise<ResolvedTheme> {
  try {
    // Dos consultas simples: el include anidado de Prisma 7 con adapter-pg
    // puede deserializar mal la relación en el build standalone.
    const config = await prisma.themeConfig.findFirst({
      orderBy: { updatedAt: "desc" },
    });
    if (!config) return FALLBACK;

    const bannerText = config.topBannerText ?? FALLBACK.bannerText;

    if (config.autoScheduleEnabled) {
      const now = new Date();
      const schedules = await prisma.themeSchedule.findMany({
        where: { themeConfigId: config.id, active: true },
        orderBy: { startsAt: "asc" },
      });
      const match = schedules.find(
        (schedule) => schedule.startsAt <= now && schedule.endsAt >= now,
      );
      if (match) {
        return {
          theme: match.themeKey,
          bannerText: match.bannerText ?? bannerText,
          scheduled: true,
        };
      }
    }

    return { theme: config.activeTheme, bannerText, scheduled: false };
  } catch (error) {
    console.error("[theme] no se pudo resolver el tema; uso default", error);
    return FALLBACK;
  }
}
