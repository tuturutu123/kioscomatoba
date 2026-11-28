import "dotenv/config";
import { hash } from "bcryptjs";
import { PrismaPg } from "@prisma/adapter-pg";
import { PrismaClient } from "../src/generated/prisma/client";
import { getSeedEnv } from "../src/lib/env";

const connectionString = process.env.DATABASE_URL;
if (!connectionString) throw new Error("DATABASE_URL no configurada");

const prisma = new PrismaClient({
  adapter: new PrismaPg({ connectionString }),
});

const STORE_ID = "store-config-matoba";
const THEME_ID = "theme-config-matoba";

const categories = [
  { slug: "bebidas-con-alcohol", name: "Bebidas con alcohol", sortOrder: 1 },
  { slug: "bebidas-sin-alcohol", name: "Bebidas sin alcohol", sortOrder: 2 },
  { slug: "packs-de-latas", name: "Packs de latas", sortOrder: 3 },
  { slug: "snacks-y-golosinas", name: "Snacks y golosinas", sortOrder: 4 },
  { slug: "cigarrillos-y-otros", name: "Cigarrillos y otros", sortOrder: 5 },
  { slug: "productos-para-el-hogar", name: "Productos para el hogar", sortOrder: 6 },
];

type SeedProduct = {
  slug: string;
  name: string;
  categorySlug: string;
  price: number; // centavos ARS
  compareAtPrice?: number;
  stock: number;
  isFeatured?: boolean;
  isOffer?: boolean;
  description?: string;
};

const products: SeedProduct[] = [
  { slug: "fernet-branca-750", name: "Fernet Branca 750 ml", categorySlug: "bebidas-con-alcohol", price: 990000, compareAtPrice: 1150000, stock: 24, isFeatured: true, isOffer: true },
  { slug: "fernet-branca-1000", name: "Fernet Branca 1 L", categorySlug: "bebidas-con-alcohol", price: 1290000, stock: 12, isFeatured: true },
  { slug: "fernet-1515-750", name: "Fernet 1515 750 ml", categorySlug: "bebidas-con-alcohol", price: 870000, stock: 18 },
  { slug: "vodka-smirnoff-750", name: "Vodka Smirnoff 750 ml", categorySlug: "bebidas-con-alcohol", price: 1350000, stock: 10 },
  { slug: "gin-tanqueray-750", name: "Gin Tanqueray 750 ml", categorySlug: "bebidas-con-alcohol", price: 1790000, stock: 6 },
  { slug: "coca-cola-500", name: "Coca-Cola 500 ml", categorySlug: "bebidas-sin-alcohol", price: 290000, stock: 60, isFeatured: true },
  { slug: "coca-cola-1500", name: "Coca-Cola 1,5 L", categorySlug: "bebidas-sin-alcohol", price: 540000, stock: 30, isFeatured: true },
  { slug: "coca-cola-zero-500", name: "Coca-Cola Zero 500 ml", categorySlug: "bebidas-sin-alcohol", price: 290000, stock: 48 },
  { slug: "sprite-500", name: "Sprite 500 ml", categorySlug: "bebidas-sin-alcohol", price: 270000, stock: 36 },
  { slug: "fanta-500", name: "Fanta 500 ml", categorySlug: "bebidas-sin-alcohol", price: 270000, stock: 30 },
  { slug: "agua-mineral-500", name: "Agua mineral 500 ml", categorySlug: "bebidas-sin-alcohol", price: 180000, stock: 72 },
  { slug: "jugo-naranja-1l", name: "Jugo de naranja 1 L", categorySlug: "bebidas-sin-alcohol", price: 390000, stock: 18 },
  { slug: "pack-6-schneider", name: "Pack 6 latas Schneider", categorySlug: "packs-de-latas", price: 990000, compareAtPrice: 1140000, stock: 20, isFeatured: true, isOffer: true },
  { slug: "pack-12-schneider", name: "Pack 12 latas Schneider", categorySlug: "packs-de-latas", price: 1850000, stock: 12, isFeatured: true },
  { slug: "pack-6-brahma", name: "Pack 6 latas Brahma", categorySlug: "packs-de-latas", price: 890000, stock: 24 },
  { slug: "pack-12-brahma", name: "Pack 12 latas Brahma", categorySlug: "packs-de-latas", price: 1690000, compareAtPrice: 1890000, stock: 10, isOffer: true },
  { slug: "pack-6-stella", name: "Pack 6 latas Stella Artois", categorySlug: "packs-de-latas", price: 1190000, stock: 14 },
  { slug: "papas-fritas-100", name: "Papas fritas clásicas 100 g", categorySlug: "snacks-y-golosinas", price: 210000, stock: 40, isFeatured: true },
  { slug: "papas-rusticas-100", name: "Papas rústicas 100 g", categorySlug: "snacks-y-golosinas", price: 220000, stock: 32 },
  { slug: "alfajores-chocolinas", name: "Alfajores Chocolinas x 6", categorySlug: "snacks-y-golosinas", price: 340000, stock: 20 },
  { slug: "chocolate-tableta", name: "Chocolate tableta 90 g", categorySlug: "snacks-y-golosinas", price: 190000, stock: 28 },
  { slug: "golosinas-surtidas", name: "Golosinas surtidas", categorySlug: "snacks-y-golosinas", price: 150000, stock: 50 },
  { slug: "marlboro-caja", name: "Marlboro caja 20", categorySlug: "cigarrillos-y-otros", price: 780000, stock: 16 },
  { slug: "philip-morris-caja", name: "Philip Morris caja 20", categorySlug: "cigarrillos-y-otros", price: 760000, stock: 14 },
  { slug: "encendedor", name: "Encendedor descartable", categorySlug: "cigarrillos-y-otros", price: 120000, stock: 30 },
  { slug: "detergente-lima", name: "Detergente limón 1 L", categorySlug: "productos-para-el-hogar", price: 450000, stock: 15 },
  { slug: "lavandina-1l", name: "Lavandina 1 L", categorySlug: "productos-para-el-hogar", price: 260000, stock: 22 },
  { slug: "papel-higienico-4", name: "Papel higiénico x 4", categorySlug: "productos-para-el-hogar", price: 520000, stock: 18 },
];

const combos = [
  {
    slug: "combo-fernet-coca",
    name: "Combo Fernet + Coca",
    description: "Fernet Branca 750 ml + Coca-Cola 1,5 L. El clásico para compartir.",
    price: 1400000,
    compareAtPrice: 1530000,
    badgeText: "El más pedido",
    isFeatured: true,
    items: [{ slug: "fernet-branca-750", quantity: 1 }, { slug: "coca-cola-1500", quantity: 1 }],
  },
  {
    slug: "combo-latas-noche",
    name: "Combo Latas de Noche",
    description: "Pack 6 Schneider + papas fritas. Ideal para el after.",
    price: 1160000,
    compareAtPrice: 1290000,
    badgeText: "24hs",
    isFeatured: true,
    items: [{ slug: "pack-6-schneider", quantity: 1 }, { slug: "papas-fritas-100", quantity: 1 }],
  },
  {
    slug: "combo-sin-alcohol",
    name: "Combo Sin Alcohol",
    description: "Dos Coca-Cola 500 ml + golosinas surtidas.",
    price: 650000,
    badgeText: "Para todos",
    isFeatured: false,
    items: [{ slug: "coca-cola-500", quantity: 2 }, { slug: "golosinas-surtidas", quantity: 1 }],
  },
  {
    slug: "combo-doble-fernet",
    name: "Combo Doble Fernet",
    description: "Fernet Branca 1 L + dos Coca-Cola 500 ml.",
    price: 1650000,
    badgeText: "Ahorrás",
    isFeatured: true,
    items: [{ slug: "fernet-branca-1000", quantity: 1 }, { slug: "coca-cola-500", quantity: 2 }],
  },
];

async function main() {
  // Validar todo antes de escribir: un seed incompleto no debe dejar DB a medias.
  const env = getSeedEnv();

  for (const category of categories) {
    await prisma.category.upsert({
      where: { slug: category.slug },
      update: { name: category.name, sortOrder: category.sortOrder, active: true },
      create: category,
    });
  }

  for (const product of products) {
    const category = await prisma.category.findUniqueOrThrow({
      where: { slug: product.categorySlug },
    });
    const data = {
      slug: product.slug,
      name: product.name,
      price: product.price,
      compareAtPrice: product.compareAtPrice,
      stock: product.stock,
      isFeatured: product.isFeatured,
      isOffer: product.isOffer,
      description: product.description,
    };
    await prisma.product.upsert({
      where: { slug: product.slug },
      update: {
        ...data,
        categoryId: category.id,
      },
      create: {
        ...data,
        categoryId: category.id,
      },
    });
  }

  for (const combo of combos) {
    const record = await prisma.combo.upsert({
      where: { slug: combo.slug },
      update: {
        name: combo.name,
        description: combo.description,
        price: combo.price,
        compareAtPrice: combo.compareAtPrice,
        badgeText: combo.badgeText,
        isFeatured: combo.isFeatured,
        isActive: true,
      },
      create: {
        name: combo.name,
        slug: combo.slug,
        description: combo.description,
        price: combo.price,
        compareAtPrice: combo.compareAtPrice,
        badgeText: combo.badgeText,
        isFeatured: combo.isFeatured,
      },
    });
    await prisma.comboItem.deleteMany({ where: { comboId: record.id } });
    for (const item of combo.items) {
      const product = await prisma.product.findUniqueOrThrow({
        where: { slug: item.slug },
      });
      await prisma.comboItem.create({
        data: { comboId: record.id, productId: product.id, quantity: item.quantity },
      });
    }
  }

  const storeData = {
    whatsappNumber: env.WHATSAPP_NUMBER,
    address:
      process.env.STORE_ADDRESS ??
      "Bv. Sarmiento 1898 (esquina Ituzaingó), Villa María, Córdoba X5900",
    mapsUrl: process.env.STORE_MAPS_URL ?? null,
    instagramUrl: process.env.INSTAGRAM_URL || null,
    commercialEmail: process.env.COMMERCIAL_EMAIL || null,
    googleReviewUrl: process.env.GOOGLE_REVIEW_URL || null,
    deliveryFee: Number(process.env.DELIVERY_FEE_CENTS ?? 0),
    deliveryHours: process.env.DELIVERY_HOURS ?? "Abierto 24 horas, todos los días",
    transferAlias: process.env.TRANSFER_ALIAS || null,
    legalName: process.env.LEGAL_NAME || null,
    cuit: process.env.LEGAL_CUIT || null,
    supportEmail: process.env.SUPPORT_EMAIL || null,
  };
  await prisma.storeConfig.upsert({
    where: { id: STORE_ID },
    update: storeData,
    create: {
      id: STORE_ID,
      ...storeData,
      deliveryEnabled: true,
      maintenanceMode: false,
    },
  });

  await prisma.themeConfig.upsert({
    where: { id: THEME_ID },
    update: {
      topBannerText: "Abierto 24hs · Delivery en Villa María",
    },
    create: {
      id: THEME_ID,
      activeTheme: "default",
      autoScheduleEnabled: false,
      topBannerText: "Abierto 24hs · Delivery en Villa María",
    },
  });

  await prisma.themeSchedule.deleteMany({ where: { themeConfigId: THEME_ID } });
  await prisma.themeSchedule.create({
    data: {
      themeConfigId: THEME_ID,
      themeKey: "navidad",
      startsAt: new Date("2026-12-20T00:00:00-03:00"),
      endsAt: new Date("2026-12-27T23:59:59-03:00"),
      bannerText: "Felices fiestas de parte de todo el equipo de Matoba 🎄",
      active: false,
    },
  });

  const adminEmail = env.ADMIN_EMAIL.trim().toLowerCase();
  const passwordHash = await hash(env.ADMIN_PASSWORD, 12);
  await prisma.user.upsert({
    where: { email: adminEmail },
    update: {
      name: process.env.ADMIN_NAME ?? "Mirna",
      role: "ADMIN",
      active: true,
      passwordHash,
      sessionVersion: { increment: 1 },
    },
    create: {
      name: process.env.ADMIN_NAME ?? "Mirna",
      email: adminEmail,
      passwordHash,
      role: "ADMIN",
      active: true,
    },
  });

  const [categoryCount, productCount, comboCount, userCount] = await Promise.all([
    prisma.category.count(),
    prisma.product.count(),
    prisma.combo.count(),
    prisma.user.count(),
  ]);
  console.log(
    `Seed OK → ${categoryCount} categorías, ${productCount} productos, ${comboCount} combos, ${userCount} usuarios.`,
  );
}

main()
  .catch((error) => {
    console.error(error);
    process.exitCode = 1;
  })
  .finally(async () => {
    await prisma.$disconnect();
  });
