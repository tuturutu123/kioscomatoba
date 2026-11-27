import { ComboManager } from "@/components/admin/combo-manager";
import { prisma } from "@/lib/prisma";

export const dynamic = "force-dynamic";

export default async function AdminCombosPage() {
  const [combos, products] = await Promise.all([
    prisma.combo.findMany({
      orderBy: { createdAt: "desc" },
      include: { items: { include: { product: { select: { name: true } } } } },
    }),
    prisma.product.findMany({
      where: { isActive: true },
      orderBy: { name: "asc" },
      select: { id: true, name: true },
    }),
  ]);

  return (
    <ComboManager
      combos={combos.map((combo) => ({
        id: combo.id,
        name: combo.name,
        description: combo.description,
        price: combo.price,
        compareAtPrice: combo.compareAtPrice,
        badgeText: combo.badgeText,
        imageUrl: combo.imageUrl,
        isActive: combo.isActive,
        isFeatured: combo.isFeatured,
        startsAt: combo.startsAt?.toISOString() ?? null,
        endsAt: combo.endsAt?.toISOString() ?? null,
        items: combo.items.map((item) => ({
          productId: item.productId,
          productName: item.product.name,
          quantity: item.quantity,
        })),
      }))}
      products={products}
    />
  );
}
