import { NextResponse, type NextRequest } from "next/server";
import { auditAdmin, readAdminJson, requireAdmin } from "@/lib/admin-api";
import { orderStatusSchema } from "@/lib/admin-validation";
import { prisma } from "@/lib/prisma";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

export async function PATCH(request: NextRequest, context: { params: Promise<{ id: string }> }) {
  const auth = await requireAdmin(request);
  if (!auth.ok) return auth.response;

  const { id } = await context.params;
  const body = await readAdminJson(orderStatusSchema, request);
  if (!body.ok) return body.response;

  const result = await prisma.$transaction(async (tx) => {
    const current = await tx.order.findUnique({
      where: { id },
      include: { items: true },
    });
    if (!current) return null;

    // Al cancelar se devuelve el stock descontado al crear el pedido.
    if (body.data.status === "CANCELLED" && current.status !== "CANCELLED") {
      const comboIds = current.items
        .filter((item) => item.comboId)
        .map((item) => item.comboId as string);
      const comboItems = comboIds.length
        ? await tx.comboItem.findMany({ where: { comboId: { in: comboIds } } })
        : [];
      const restock = new Map<string, number>();
      for (const item of current.items) {
        if (item.productId) {
          restock.set(
            item.productId,
            (restock.get(item.productId) ?? 0) + item.quantity,
          );
        } else if (item.comboId) {
          for (const component of comboItems.filter((c) => c.comboId === item.comboId)) {
            restock.set(
              component.productId,
              (restock.get(component.productId) ?? 0) +
                component.quantity * item.quantity,
            );
          }
        }
      }
      for (const [productId, quantity] of restock) {
        await tx.product.updateMany({
          where: { id: productId },
          data: { stock: { increment: quantity } },
        });
      }
    }

    const order = await tx.order.update({
      where: { id },
      data: { status: body.data.status },
    });
    return { order, previousStatus: current.status };
  });

  if (!result) {
    return NextResponse.json({ error: "Pedido inexistente" }, { status: 404 });
  }

  await auditAdmin({
    user: auth.user,
    ip: auth.ip,
    action: "ORDER_STATUS_UPDATE",
    entity: "Order",
    entityId: id,
    metadata: {
      orderNumber: result.order.orderNumber,
      from: result.previousStatus,
      to: result.order.status,
      restocked: result.order.status === "CANCELLED" && result.previousStatus !== "CANCELLED",
    },
  });

  return NextResponse.json({ ok: true, order: result.order });
}
