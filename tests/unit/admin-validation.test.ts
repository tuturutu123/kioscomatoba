import { describe, expect, it } from "vitest";
import {
  bulkIncreaseSchema,
  comboSchema,
  productCreateSchema,
  productPatchSchema,
  scheduleSchema,
  storeUpdateSchema,
  themeUpdateSchema,
} from "@/lib/admin-validation";

const product = {
  name: "Coca-Cola 2.25 L",
  categoryId: "cat-1",
  price: 350000,
};

const store = {
  whatsappNumber: "5493531234567",
  address: "Bv. Sarmiento 1898, Villa María",
  mapsUrl: "https://maps.google.com/?q=kiosco",
  instagramUrl: "https://www.instagram.com/kioscomatoba",
  commercialEmail: "kioscomatoba@gmail.com",
  googleReviewUrl: "https://maps.app.goo.gl/ejemplo",
  deliveryFee: 0,
  deliveryEnabled: true,
  deliveryHours: "24hs",
  transferAlias: "matoba.alias",
  maintenanceMode: false,
  legalName: "Mirna S.R.L.",
  cuit: "20123456789",
  supportEmail: "hola@kioscomatoba.com.ar",
};

describe("productCreateSchema", () => {
  it("aplica defaults y rechaza imágenes de otros orígenes", () => {
    const parsed = productCreateSchema.parse(product);
    expect(parsed.stock).toBe(0);
    expect(parsed.isFeatured).toBe(false);
    expect(productCreateSchema.safeParse({ ...product, imageUrl: "http://evil.com/x.png" }).success).toBe(
      false,
    );
    expect(
      productCreateSchema.safeParse({ ...product, imageUrl: "https://pub-unit.r2.dev/x.png" }).success,
    ).toBe(true);
  });

  it("rechaza campos extra y precios negativos", () => {
    expect(productCreateSchema.safeParse({ ...product, internalId: "x" }).success).toBe(false);
    expect(productCreateSchema.safeParse({ ...product, price: -1 }).success).toBe(false);
  });

  it("normaliza el código de barras y permite productos sin código", () => {
    expect(productCreateSchema.parse({ ...product, barcode: " 779 1234567890 " }).barcode).toBe(
      "7791234567890",
    );
    expect(productCreateSchema.parse({ ...product, barcode: "" }).barcode).toBeNull();
    expect(productCreateSchema.parse({ ...product, barcode: null }).barcode).toBeNull();
    expect(productCreateSchema.parse(product).barcode).toBeUndefined();
    expect(productCreateSchema.safeParse({ ...product, barcode: "123" }).success).toBe(false);
    expect(productCreateSchema.safeParse({ ...product, barcode: "77912345678A" }).success).toBe(
      false,
    );
  });

  it("un PATCH sin código no borra el existente", () => {
    expect(productPatchSchema.parse({ price: 100 }).barcode).toBeUndefined();
    expect(productPatchSchema.parse({ barcode: "" }).barcode).toBeNull();
  });
});

describe("comboSchema", () => {
  const combo = {
    name: "Combo noche",
    price: 500000,
    items: [{ productId: "p1", quantity: 2 }],
  };

  it("rechaza productos repetidos y rangos de fecha invertidos", () => {
    expect(
      comboSchema.safeParse({ ...combo, items: [combo.items[0], combo.items[0]] }).success,
    ).toBe(false);
    expect(
      comboSchema.safeParse({ ...combo, startsAt: "2026-12-31", endsAt: "2026-12-01" }).success,
    ).toBe(false);
    expect(comboSchema.safeParse(combo).success).toBe(true);
  });
});

describe("storeUpdateSchema", () => {
  it("exige CUIT de 11 dígitos y mapas HTTPS", () => {
    expect(storeUpdateSchema.safeParse(store).success).toBe(true);
    expect(storeUpdateSchema.safeParse({ ...store, cuit: "20-12345678-9" }).success).toBe(false);
    expect(storeUpdateSchema.safeParse({ ...store, mapsUrl: "http://maps.google.com" }).success).toBe(
      false,
    );
  });

  it("valida enlaces de redes y reseñas y el correo comercial", () => {
    expect(
      storeUpdateSchema.safeParse({ ...store, instagramUrl: "http://instagram.com/x" }).success,
    ).toBe(false);
    expect(
      storeUpdateSchema.safeParse({ ...store, googleReviewUrl: "javascript:alert(1)" }).success,
    ).toBe(false);
    expect(storeUpdateSchema.safeParse({ ...store, commercialEmail: "no-es-mail" }).success).toBe(
      false,
    );
  });
});

describe("schemas de configuración", () => {
  it("bulkIncrease requiere categoría cuando el scope es category", () => {
    const base = { scope: "category" as const, percent: 10, roundToCents: 1000, preview: true };
    expect(bulkIncreaseSchema.safeParse(base).success).toBe(false);
    expect(bulkIncreaseSchema.safeParse({ ...base, categoryId: "cat-1" }).success).toBe(true);
  });

  it("schedule y theme validan claves y orden temporal", () => {
    expect(
      scheduleSchema.safeParse({ themeKey: "navidad", startsAt: "2026-12-01", endsAt: "2026-12-25" })
        .success,
    ).toBe(true);
    expect(
      scheduleSchema.safeParse({ themeKey: "inexistente", startsAt: "2026-12-01", endsAt: "2026-12-25" })
        .success,
    ).toBe(false);
    expect(
      themeUpdateSchema.safeParse({
        activeTheme: "default",
        autoScheduleEnabled: false,
        topBannerText: null,
      }).success,
    ).toBe(true);
  });
});
