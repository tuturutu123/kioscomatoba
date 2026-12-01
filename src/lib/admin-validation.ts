import { z } from "zod";
import { THEME_KEYS } from "@/lib/theme-keys";
import { isAllowedImageUrl } from "@/lib/image-url";
import { isValidBarcode, normalizeBarcode } from "@/lib/barcode";

const imageUrl = z
  .string()
  .trim()
  .max(500)
  .refine(isAllowedImageUrl, "URL de imagen no permitida");

/**
 * Vacío o null = producto sin código; si viene, debe ser EAN-8, UPC-A o EAN-13.
 * `undefined` se conserva para que un PATCH parcial no borre el código existente.
 */
const barcode = z
  .union([z.string(), z.null()])
  .optional()
  .transform((value) => {
    if (value === undefined) return undefined;
    if (value === null) return null;
    const normalized = normalizeBarcode(value);
    return normalized === "" ? null : normalized;
  })
  .refine((value) => value === undefined || value === null || isValidBarcode(value), {
    message: "Código de barras inválido: usá EAN-8, UPC-A (12) o EAN-13",
  });

const cents = z.number().int().min(0).max(100_000_000);
const stock = z.number().int().min(0).max(1_000_000);
const shortText = z.string().trim().min(2).max(180);
const externalHttpsUrl = z
  .string()
  .trim()
  .url()
  .max(500)
  .refine((value) => new URL(value).protocol === "https:", "El enlace debe usar HTTPS")
  .nullable();
const dateString = z
  .string()
  .trim()
  .min(4)
  .max(40)
  .refine((value) => !Number.isNaN(Date.parse(value)), "Fecha inválida");

export const productPatchSchema = z
  .object({
    name: shortText.optional(),
    barcode,
    description: z.string().trim().max(1000).nullable().optional(),
    price: cents.optional(),
    compareAtPrice: cents.nullable().optional(),
    stock: stock.optional(),
    imageUrl: imageUrl.nullable().optional(),
    categoryId: z.string().min(1).max(60).optional(),
    isActive: z.boolean().optional(),
    isFeatured: z.boolean().optional(),
    isOffer: z.boolean().optional(),
  })
  .strict();

export const productCreateSchema = z
  .object({
    name: shortText,
    barcode,
    categoryId: z.string().min(1).max(60),
    price: cents,
    compareAtPrice: cents.nullable().optional(),
    stock: stock.default(0),
    description: z.string().trim().max(1000).nullable().optional(),
    imageUrl: imageUrl.nullable().optional(),
    isFeatured: z.boolean().default(false),
    isOffer: z.boolean().default(false),
  })
  .strict();

/** Aumento masivo: preview y aplicación comparten exactamente la misma regla. */
export const bulkIncreaseSchema = z
  .object({
    scope: z.enum(["all", "category"]),
    categoryId: z.string().min(1).max(60).optional(),
    percent: z.number().min(0.1).max(200),
    roundToCents: z.number().int().refine((value) => [0, 1000, 5000].includes(value)),
    preview: z.boolean(),
  })
  .strict()
  .superRefine((data, ctx) => {
    if (data.scope === "category" && !data.categoryId) {
      ctx.addIssue({
        code: "custom",
        path: ["categoryId"],
        message: "Elegí una categoría",
      });
    }
  });

export const categorySchema = z
  .object({
    name: shortText,
    imageUrl: imageUrl.nullable().optional(),
    sortOrder: z.number().int().min(0).max(1000).default(0),
    active: z.boolean().default(true),
  })
  .strict();

export const comboSchema = z
  .object({
    name: shortText,
    description: z.string().trim().max(1000).nullable().optional(),
    price: cents,
    compareAtPrice: cents.nullable().optional(),
    imageUrl: imageUrl.nullable().optional(),
    badgeText: z.string().trim().max(60).nullable().optional(),
    isActive: z.boolean().default(true),
    isFeatured: z.boolean().default(false),
    startsAt: dateString.nullable().optional(),
    endsAt: dateString.nullable().optional(),
    items: z
      .array(
        z
          .object({
            productId: z.string().min(1).max(60),
            quantity: z.number().int().min(1).max(99),
          })
          .strict(),
      )
      .min(1)
      .max(20),
  })
  .strict()
  .superRefine((data, ctx) => {
    const ids = data.items.map((item) => item.productId);
    if (new Set(ids).size !== ids.length) {
      ctx.addIssue({
        code: "custom",
        path: ["items"],
        message: "No repitas productos en el combo",
      });
    }
    if (data.startsAt && data.endsAt && Date.parse(data.startsAt) >= Date.parse(data.endsAt)) {
      ctx.addIssue({
        code: "custom",
        path: ["endsAt"],
        message: "La vigencia debe terminar después de empezar",
      });
    }
  });

export const orderStatusSchema = z
  .object({
    status: z.enum(["PENDING", "PREPARING", "ON_THE_WAY", "DELIVERED", "CANCELLED"]),
  })
  .strict();

export const themeUpdateSchema = z
  .object({
    activeTheme: z.enum(THEME_KEYS),
    autoScheduleEnabled: z.boolean(),
    topBannerText: z.string().trim().max(300).nullable(),
  })
  .strict();

export const scheduleSchema = z
  .object({
    themeKey: z.enum(THEME_KEYS),
    startsAt: dateString,
    endsAt: dateString,
    bannerText: z.string().trim().max(300).nullable().optional(),
    active: z.boolean().default(true),
  })
  .strict()
  .refine((data) => Date.parse(data.startsAt) < Date.parse(data.endsAt), {
    path: ["endsAt"],
    message: "El fin debe ser posterior al inicio",
  });

export const storeUpdateSchema = z
  .object({
    whatsappNumber: z
      .string()
      .trim()
      .regex(/^\d{8,15}$/, "Número inválido (ej: 5493531234567)"),
    address: z.string().trim().min(4).max(300),
    mapsUrl: z
      .string()
      .trim()
      .url()
      .max(500)
      .refine((value) => new URL(value).protocol === "https:", "El mapa debe usar HTTPS")
      .nullable(),
    instagramUrl: externalHttpsUrl,
    commercialEmail: z.string().trim().email().max(255).nullable(),
    googleReviewUrl: externalHttpsUrl,
    deliveryFee: cents,
    deliveryEnabled: z.boolean(),
    deliveryHours: z.string().trim().max(180).nullable(),
    transferAlias: z.string().trim().max(120).nullable(),
    maintenanceMode: z.boolean(),
    legalName: z.string().trim().max(180).nullable(),
    cuit: z
      .string()
      .trim()
      .regex(/^\d{11}$/, "El CUIT debe tener 11 dígitos sin guiones")
      .nullable(),
    supportEmail: z.string().trim().email().max(255).nullable(),
  })
  .strict();

export const userCreateSchema = z
  .object({
    name: shortText,
    email: z.string().trim().email().max(255),
    password: z.string().min(12).max(128),
    role: z.enum(["ADMIN", "STAFF"]),
  })
  .strict();

export const userPatchSchema = z
  .object({
    name: shortText.optional(),
    role: z.enum(["ADMIN", "STAFF"]).optional(),
    active: z.boolean().optional(),
    password: z.string().min(12).max(128).optional(),
  })
  .strict();
