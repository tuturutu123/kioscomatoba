import { NextResponse, type NextRequest } from "next/server";
import { auditAdmin, readAdminJson, requireAdmin, slugify } from "@/lib/admin-api";
import { categorySchema } from "@/lib/admin-validation";
import { prisma } from "@/lib/prisma";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

export async function POST(request: NextRequest) {
  const auth = await requireAdmin(request);
  if (!auth.ok) return auth.response;

  const body = await readAdminJson(categorySchema, request);
  if (!body.ok) return body.response;
  const input = body.data;

  const slug = `${slugify(input.name) || "categoria"}-${crypto.randomUUID().slice(0, 6)}`;
  const category = await prisma.category.create({
    data: {
      name: input.name,
      slug,
      imageUrl: input.imageUrl ?? null,
      sortOrder: input.sortOrder,
      active: input.active,
    },
  });

  await auditAdmin({
    user: auth.user,
    ip: auth.ip,
    action: "CATEGORY_CREATE",
    entity: "Category",
    entityId: category.id,
    metadata: { name: category.name },
  });

  return NextResponse.json({ ok: true, category }, { status: 201 });
}
