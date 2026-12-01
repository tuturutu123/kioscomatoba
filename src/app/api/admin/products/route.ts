import { NextResponse, type NextRequest } from "next/server";
import {
  auditAdmin,
  isUniqueConstraintError,
  readAdminJson,
  requireAdmin,
  slugify,
} from "@/lib/admin-api";
import { productCreateSchema } from "@/lib/admin-validation";
import { prisma } from "@/lib/prisma";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

export async function POST(request: NextRequest) {
  const auth = await requireAdmin(request);
  if (!auth.ok) return auth.response;

  const body = await readAdminJson(productCreateSchema, request);
  if (!body.ok) return body.response;
  const input = body.data;
  const barcode = input.barcode ?? null;

  const category = await prisma.category.findUnique({ where: { id: input.categoryId } });
  if (!category) {
    return NextResponse.json({ error: "Categoría inexistente" }, { status: 400 });
  }

  if (barcode) {
    const clash = await prisma.product.findUnique({ where: { barcode } });
    if (clash) {
      return NextResponse.json(
        { error: `El código ${barcode} ya pertenece a "${clash.name}"` },
        { status: 409 },
      );
    }
  }

  const base = slugify(input.name) || "producto";
  const slug = `${base}-${crypto.randomUUID().slice(0, 6)}`;

  try {
    const product = await prisma.product.create({
      data: {
        name: input.name,
        slug,
        barcode,
        categoryId: input.categoryId,
        price: input.price,
        compareAtPrice: input.compareAtPrice,
        stock: input.stock,
        description: input.description,
        imageUrl: input.imageUrl,
        isFeatured: input.isFeatured,
        isOffer: input.isOffer,
      },
    });

    await auditAdmin({
      user: auth.user,
      ip: auth.ip,
      action: "PRODUCT_CREATE",
      entity: "Product",
      entityId: product.id,
      metadata: { name: product.name, price: product.price, barcode: product.barcode },
    });

    return NextResponse.json({ ok: true, product }, { status: 201 });
  } catch (error) {
    if (isUniqueConstraintError(error)) {
      return NextResponse.json(
        { error: `El código ${barcode} ya pertenece a otro producto` },
        { status: 409 },
      );
    }
    throw error;
  }
}
