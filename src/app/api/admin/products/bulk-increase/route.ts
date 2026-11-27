import { NextResponse, type NextRequest } from "next/server";
import { auditAdmin, readAdminJson, requireAdmin } from "@/lib/admin-api";
import { bulkIncreaseSchema } from "@/lib/admin-validation";
import { prisma } from "@/lib/prisma";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

type Change = {
  id: string;
  name: string;
  category: string;
  oldPrice: number;
  newPrice: number;
  oldCompareAtPrice: number | null;
  newCompareAtPrice: number | null;
};

function increase(value: number, percent: number, roundToCents: number) {
  const raw = Math.round(value * (1 + percent / 100));
  return roundToCents > 0 ? Math.round(raw / roundToCents) * roundToCents : raw;
}

export async function POST(request: NextRequest) {
  const auth = await requireAdmin(request);
  if (!auth.ok) return auth.response;

  const body = await readAdminJson(bulkIncreaseSchema, request);
  if (!body.ok) return body.response;
  const { scope, categoryId, percent, roundToCents, preview } = body.data;

  const products = await prisma.product.findMany({
    where: {
      isActive: true,
      ...(scope === "category" && categoryId ? { categoryId } : {}),
    },
    include: { category: { select: { name: true } } },
    orderBy: { name: "asc" },
  });

  const changes: Change[] = products.map((product) => {
    const newPrice = increase(product.price, percent, roundToCents);
    const newCompareAtPrice =
      product.compareAtPrice === null
        ? null
        : increase(product.compareAtPrice, percent, roundToCents);
    return {
      id: product.id,
      name: product.name,
      category: product.category.name,
      oldPrice: product.price,
      newPrice,
      oldCompareAtPrice: product.compareAtPrice,
      newCompareAtPrice:
        newCompareAtPrice !== null && newCompareAtPrice > newPrice
          ? newCompareAtPrice
          : null,
    };
  });

  if (preview) {
    return NextResponse.json({
      ok: true,
      preview: true,
      count: changes.length,
      changes,
    });
  }

  const result = await prisma.$transaction(async (tx) => {
    let updated = 0;
    for (const change of changes) {
      await tx.product.update({
        where: { id: change.id },
        data: {
          price: change.newPrice,
          compareAtPrice: change.newCompareAtPrice,
        },
      });
      updated += 1;
    }
    return updated;
  });

  await auditAdmin({
    user: auth.user,
    ip: auth.ip,
    action: "PRODUCT_BULK_INCREASE",
    entity: "Product",
    metadata: {
      scope,
      categoryId: categoryId ?? null,
      percent,
      roundToCents,
      affected: result,
    },
  });

  return NextResponse.json({ ok: true, preview: false, count: result, changes });
}
