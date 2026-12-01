import { NextResponse, type NextRequest } from "next/server";
import {
  auditAdmin,
  isUniqueConstraintError,
  readAdminJson,
  requireAdmin,
} from "@/lib/admin-api";
import { productPatchSchema } from "@/lib/admin-validation";
import { prisma } from "@/lib/prisma";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

type Context = { params: Promise<{ id: string }> };

export async function PATCH(request: NextRequest, context: Context) {
  const auth = await requireAdmin(request);
  if (!auth.ok) return auth.response;

  const { id } = await context.params;
  const body = await readAdminJson(productPatchSchema, request);
  if (!body.ok) return body.response;
  const input = body.data;

  const current = await prisma.product.findUnique({ where: { id } });
  if (!current) {
    return NextResponse.json({ error: "Producto inexistente" }, { status: 404 });
  }
  if (input.categoryId) {
    const category = await prisma.category.findUnique({ where: { id: input.categoryId } });
    if (!category) {
      return NextResponse.json({ error: "Categoría inexistente" }, { status: 400 });
    }
  }
  if (input.barcode && input.barcode !== current.barcode) {
    const clash = await prisma.product.findUnique({ where: { barcode: input.barcode } });
    if (clash && clash.id !== id) {
      return NextResponse.json(
        { error: `El código ${input.barcode} ya pertenece a "${clash.name}"` },
        { status: 409 },
      );
    }
  }

  try {
    const product = await prisma.product.update({
      where: { id },
      data: {
        name: input.name,
        barcode: input.barcode,
        description: input.description,
        price: input.price,
        compareAtPrice: input.compareAtPrice,
        stock: input.stock,
        imageUrl: input.imageUrl,
        categoryId: input.categoryId,
        isActive: input.isActive,
        isFeatured: input.isFeatured,
        isOffer: input.isOffer,
      },
    });

    const changedPrice = input.price !== undefined && input.price !== current.price;
    if (changedPrice || input.stock !== undefined) {
      await auditAdmin({
        user: auth.user,
        ip: auth.ip,
        action: changedPrice ? "PRODUCT_PRICE_UPDATE" : "PRODUCT_STOCK_UPDATE",
        entity: "Product",
        entityId: id,
        metadata: {
          name: product.name,
          ...(changedPrice ? { from: current.price, to: product.price } : {}),
          ...(input.stock !== undefined ? { stock: product.stock } : {}),
        },
      });
    }

    return NextResponse.json({ ok: true, product });
  } catch (error) {
    if (isUniqueConstraintError(error)) {
      return NextResponse.json(
        { error: `El código ${input.barcode} ya pertenece a otro producto` },
        { status: 409 },
      );
    }
    throw error;
  }
}

/** Baja lógica: nunca borramos productos con historial de pedidos. */
export async function DELETE(request: NextRequest, context: Context) {
  const auth = await requireAdmin(request);
  if (!auth.ok) return auth.response;

  const { id } = await context.params;
  const product = await prisma.product.update({
    where: { id },
    data: { isActive: false },
  });

  await auditAdmin({
    user: auth.user,
    ip: auth.ip,
    action: "PRODUCT_DEACTIVATE",
    entity: "Product",
    entityId: id,
    metadata: { name: product.name },
  });

  return NextResponse.json({ ok: true });
}
