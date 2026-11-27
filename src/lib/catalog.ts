import { prisma } from "@/lib/prisma";

export async function getStoreConfig() {
  return prisma.storeConfig.findFirst();
}

export async function getCategoriesWithCounts() {
  return prisma.category.findMany({
    where: { active: true },
    orderBy: { sortOrder: "asc" },
    include: {
      _count: { select: { products: { where: { isActive: true } } } },
    },
  });
}

export async function getActiveCombos() {
  const now = new Date();
  return prisma.combo.findMany({
    where: {
      isActive: true,
      AND: [
        { OR: [{ startsAt: null }, { startsAt: { lte: now } }] },
        { OR: [{ endsAt: null }, { endsAt: { gte: now } }] },
      ],
    },
    orderBy: [{ isFeatured: "desc" }, { createdAt: "desc" }],
  });
}

export async function getFeaturedProducts(limit = 8) {
  return prisma.product.findMany({
    where: { isActive: true, isFeatured: true },
    include: { category: { select: { name: true, slug: true } } },
    orderBy: { updatedAt: "desc" },
    take: limit,
  });
}

type ProductFilters = {
  category?: string;
  onlyOffers?: boolean;
  query?: string;
  sort?: "price_asc" | "price_desc" | "newest";
};

export async function getProducts(filters: ProductFilters) {
  const where = {
    isActive: true,
    ...(filters.category ? { category: { slug: filters.category } } : {}),
    ...(filters.onlyOffers ? { isOffer: true } : {}),
    ...(filters.query
      ? {
          OR: [
            { name: { contains: filters.query, mode: "insensitive" as const } },
            { description: { contains: filters.query, mode: "insensitive" as const } },
          ],
        }
      : {}),
  };

  const orderBy =
    filters.sort === "price_asc"
      ? { price: "asc" as const }
      : filters.sort === "price_desc"
        ? { price: "desc" as const }
        : { updatedAt: "desc" as const };

  return prisma.product.findMany({
    where,
    include: { category: { select: { name: true, slug: true } } },
    orderBy,
  });
}
