import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";

export const dynamic = "force-dynamic";
export const runtime = "nodejs";

const NO_STORE = "no-store, no-cache, must-revalidate";

/** Healthcheck para Railway, Coolify, Dokploy y balanceadores: sin caché y sin auth. */
export async function GET() {
  try {
    await prisma.$queryRawUnsafe("SELECT 1");
    return NextResponse.json(
      { status: "ok", database: "up" },
      { status: 200, headers: { "Cache-Control": NO_STORE } },
    );
  } catch (error) {
    console.error("[health] PostgreSQL no disponible", error);
    return NextResponse.json(
      { status: "error", database: "down" },
      { status: 503, headers: { "Cache-Control": NO_STORE } },
    );
  }
}
