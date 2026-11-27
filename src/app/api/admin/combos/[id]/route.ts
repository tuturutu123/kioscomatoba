import { NextResponse, type NextRequest } from "next/server";
import { auditAdmin, readAdminJson, requireAdmin } from "@/lib/admin-api";
import { comboSchema } from "@/lib/admin-validation";
import { prisma } from "@/lib/prisma";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

type Context = { params: Promise<{ id: string }> };

export async function PATCH(request: NextRequest, context: Context) {
  const auth = await requireAdmin(request);
  if (!auth.ok) return auth.response;

  const { id } = await context.params;
  const body = await readAdminJson(comboSchema, request);
  if (!body.ok) return body.response;
  const input = body.data;

  const ids = input.items.map((item) => item.productId);
  const count = await prisma.product.count({ where: { id: { in: ids } } });
  if (count !== new Set(ids).size) {
    return NextResponse.json({ error: "Uno de los productos no existe" }, { status: 400 });
  }

  const combo = await prisma.$transaction(async (tx) => {
    const updated = await tx.combo.update({
      where: { id },
      data: {
        name: input.name,
        description: input.description ?? null,
        price: input.price,
        compareAtPrice: input.compareAtPrice ?? null,
        imageUrl: input.imageUrl ?? null,
        badgeText: input.badgeText ?? null,
        isActive: input.isActive,
        isFeatured: input.isFeatured,
        startsAt: input.startsAt ? new Date(input.startsAt) : null,
        endsAt: input.endsAt ? new Date(input.endsAt) : null,
      },
    });
    await tx.comboItem.deleteMany({ where: { comboId: id } });
    await tx.comboItem.createMany({
      data: input.items.map((item) => ({
        comboId: id,
        productId: item.productId,
        quantity: item.quantity,
      })),
    });
    return updated;
  });

  await auditAdmin({
    user: auth.user,
    ip: auth.ip,
    action: "COMBO_UPDATE",
    entity: "Combo",
    entityId: id,
    metadata: { name: combo.name, price: combo.price },
  });

  return NextResponse.json({ ok: true, combo });
}

export async function DELETE(request: NextRequest, context: Context) {
  const auth = await requireAdmin(request);
  if (!auth.ok) return auth.response;

  const { id } = await context.params;
  await prisma.combo.update({ where: { id }, data: { isActive: false } });

  await auditAdmin({
    user: auth.user,
    ip: auth.ip,
    action: "COMBO_DEACTIVATE",
    entity: "Combo",
    entityId: id,
  });

  return NextResponse.json({ ok: true });
}
