import { beforeEach, describe, expect, it, vi } from "vitest";

vi.mock("@/lib/prisma", () => ({
  prisma: {
    themeConfig: { findFirst: vi.fn() },
    themeSchedule: { findMany: vi.fn() },
  },
}));

import { prisma } from "@/lib/prisma";
import { getResolvedTheme } from "@/lib/theme";

const findFirst = vi.mocked(prisma.themeConfig.findFirst);
const findMany = vi.mocked(prisma.themeSchedule.findMany);

const config = {
  id: "theme-config-matoba",
  activeTheme: "navidad" as const,
  autoScheduleEnabled: false,
  topBannerText: "Banner del admin",
  updatedAt: new Date(),
};

beforeEach(() => {
  findFirst.mockReset();
  findMany.mockReset();
});

describe("getResolvedTheme", () => {
  it("usa el fallback cuando no hay configuración", async () => {
    findFirst.mockResolvedValue(null);
    await expect(getResolvedTheme()).resolves.toMatchObject({
      theme: "default",
      scheduled: false,
    });
  });

  it("respeta el tema guardado sin consultar schedules", async () => {
    findFirst.mockResolvedValue(config as never);
    await expect(getResolvedTheme()).resolves.toMatchObject({
      theme: "navidad",
      bannerText: "Banner del admin",
      scheduled: false,
    });
    expect(findMany).not.toHaveBeenCalled();
  });

  it("aplica un schedule activo (regresión del fix P2023 en standalone)", async () => {
    const now = Date.now();
    findFirst.mockResolvedValue({ ...config, autoScheduleEnabled: true } as never);
    findMany.mockResolvedValue([
      {
        id: "s1",
        themeConfigId: config.id,
        themeKey: "halloween",
        startsAt: new Date(now - 60_000),
        endsAt: new Date(now + 60_000),
        bannerText: "Feliz Halloween",
        active: true,
      },
    ] as never);
    await expect(getResolvedTheme()).resolves.toEqual({
      theme: "halloween",
      bannerText: "Feliz Halloween",
      scheduled: true,
    });
  });

  it("sin schedule vigente mantiene el tema guardado", async () => {
    const now = Date.now();
    findFirst.mockResolvedValue({ ...config, autoScheduleEnabled: true } as never);
    findMany.mockResolvedValue([
      {
        id: "s1",
        themeConfigId: config.id,
        themeKey: "halloween",
        startsAt: new Date(now - 120_000),
        endsAt: new Date(now - 60_000),
        bannerText: null,
        active: true,
      },
    ] as never);
    await expect(getResolvedTheme()).resolves.toEqual({
      theme: "navidad",
      bannerText: "Banner del admin",
      scheduled: false,
    });
  });
});
