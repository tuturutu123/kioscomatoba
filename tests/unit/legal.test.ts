import { beforeEach, describe, expect, it, vi } from "vitest";

vi.mock("@/lib/catalog", () => ({ getStoreConfig: vi.fn() }));

import { getStoreConfig } from "@/lib/catalog";
import { DEFAULT_ADDRESS, getLegalInfo, legalValue, PENDING_DATA, whatsappLink } from "@/lib/legal";

const getStore = vi.mocked(getStoreConfig);

beforeEach(() => getStore.mockReset());

describe("legal", () => {
  it("muestra un texto explícito cuando falta un dato del proveedor", () => {
    expect(legalValue(null)).toBe(PENDING_DATA);
    expect(legalValue("  ")).toBe(PENDING_DATA);
    expect(legalValue("Mirna S.R.L.")).toBe("Mirna S.R.L.");
  });

  it("construye links de WhatsApp codificados", () => {
    expect(whatsappLink(null, "hola")).toBeNull();
    expect(whatsappLink("5493535551234", "Hola, ¿hay cerveza?")).toBe(
      "https://wa.me/5493535551234?text=Hola%2C%20%C2%BFhay%20cerveza%3F",
    );
  });

  it("normaliza los datos legales y usa la dirección por defecto", async () => {
    getStore.mockResolvedValue({
      legalName: "  Mirna S.R.L. ",
      cuit: " 20123456789 ",
      supportEmail: null,
      whatsappNumber: "549-353-5551234",
      address: null,
      deliveryHours: null,
      updatedAt: new Date("2026-01-01T00:00:00Z"),
    } as never);

    await expect(getLegalInfo()).resolves.toMatchObject({
      legalName: "Mirna S.R.L.",
      cuit: "20123456789",
      address: DEFAULT_ADDRESS,
      email: null,
      whatsapp: "5493535551234",
    });
  });
});
