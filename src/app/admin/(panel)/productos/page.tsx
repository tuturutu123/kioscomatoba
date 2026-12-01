import { ProductManager } from "@/components/admin/product-manager";
import { prisma } from "@/lib/prisma";

export const dynamic = "force-dynamic";

export default async function AdminProductsPage() {
  const [products, categories] = await Promise.all([
    prisma.product.findMany({
      orderBy: [{ isActive: "desc" }, { name: "asc" }],
      include: { category: { select: { id: true, name: true } } },
    }),
    prisma.category.findMany({
      orderBy: { sortOrder: "asc" },
      select: { id: true, name: true },
    }),
  ]);

  return (
    <ProductManager
      products={products.map((product) => ({
        id: product.id,
        name: product.name,
        slug: product.slug,
        barcode: product.barcode,
        description: product.description,
        price: product.price,
        compareAtPrice: product.compareAtPrice,
        stock: product.stock,
        imageUrl: product.imageUrl,
        isActive: product.isActive,
        isFeatured: product.isFeatured,
        isOffer: product.isOffer,
        category: product.category,
      }))}
      categories={categories}
    />
  );
}
