import { NextResponse, type NextRequest } from "next/server";
import { auditAdmin, readAdminJson, requireAdmin, slugify } from "@/lib/admin-api";
import { comboSchema } from "@/lib/admin-validation";
import { prisma } from "@/lib/prisma";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

export async function POST(request: NextRequest) {
  const auth = await requireAdmin(request);
  if (!auth.ok) return auth.response;

  const body = await readAdminJson(comboSchema, request);
  if (!body.ok) return body.response;
  const input = body.data;

  const ids = input.items.map((item) => item.productId);
  const count = await prisma.product.count({ where: { id: { in: ids } } });
  if (count !== new Set(ids).size) {
    return NextResponse.json({ error: "Uno de los productos no existe" }, { status: 400 });
  }

  const slug = `${slugify(input.name) || "combo"}-${crypto.randomUUID().slice(0, 6)}`;
  const combo = await prisma.combo.create({
    data: {
      name: input.name,
      slug,
      description: input.description ?? null,
      price: input.price,
      compareAtPrice: input.compareAtPrice ?? null,
      imageUrl: input.imageUrl ?? null,
      badgeText: input.badgeText ?? null,
      isActive: input.isActive,
      isFeatured: input.isFeatured,
      startsAt: input.startsAt ? new Date(input.startsAt) : null,
      endsAt: input.endsAt ? new Date(input.endsAt) : null,
      items: {
        create: input.items.map((item) => ({
          productId: item.productId,
          quantity: item.quantity,
        })),
      },
    },
  });

  await auditAdmin({
    user: auth.user,
    ip: auth.ip,
    action: "COMBO_CREATE",
    entity: "Combo",
    entityId: combo.id,
    metadata: { name: combo.name, price: combo.price },
  });

  return NextResponse.json({ ok: true, combo }, { status: 201 });
}
