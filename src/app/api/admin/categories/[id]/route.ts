import { NextResponse, type NextRequest } from "next/server";
import { auditAdmin, readAdminJson, requireAdmin } from "@/lib/admin-api";
import { categorySchema } from "@/lib/admin-validation";
import { prisma } from "@/lib/prisma";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

export async function PATCH(request: NextRequest, context: { params: Promise<{ id: string }> }) {
  const auth = await requireAdmin(request);
  if (!auth.ok) return auth.response;

  const { id } = await context.params;
  const body = await readAdminJson(categorySchema, request);
  if (!body.ok) return body.response;
  const input = body.data;

  const category = await prisma.category.update({
    where: { id },
    data: {
      name: input.name,
      imageUrl: input.imageUrl ?? null,
      sortOrder: input.sortOrder,
      active: input.active,
    },
  });

  await auditAdmin({
    user: auth.user,
    ip: auth.ip,
    action: "CATEGORY_UPDATE",
    entity: "Category",
    entityId: id,
    metadata: { name: category.name, active: category.active },
  });

  return NextResponse.json({ ok: true, category });
}
