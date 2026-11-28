import { describe, expect, it } from "vitest";
import { loginSchema, orderSchema } from "@/lib/validation";

const validOrder = {
  customerName: "Cliente QA",
  customerPhone: "3531234567",
  deliveryType: "pickup" as const,
  acceptedTerms: true as const,
  cart: [{ kind: "product" as const, id: "p1", quantity: 1 }],
};

describe("orderSchema", () => {
  it("acepta un pedido mínimo válido", () => {
    expect(orderSchema.safeParse(validOrder).success).toBe(true);
  });

  it("exige aceptación expresa de términos", () => {
    const result = orderSchema.safeParse({ ...validOrder, acceptedTerms: false });
    expect(result.success).toBe(false);
  });

  it("exige dirección cuando el tipo es delivery", () => {
    const result = orderSchema.safeParse({ ...validOrder, deliveryType: "delivery" });
    expect(result.success).toBe(false);
    expect(orderSchema.safeParse({ ...validOrder, deliveryType: "delivery", address: "Calle 1" }).success).toBe(
      true,
    );
  });

  it("rechaza campos extra (.strict) y cantidades inválidas", () => {
    expect(orderSchema.safeParse({ ...validOrder, role: "ADMIN" }).success).toBe(false);
    expect(
      orderSchema.safeParse({
        ...validOrder,
        cart: [{ kind: "product", id: "p1", quantity: 0 }],
      }).success,
    ).toBe(false);
  });
});

describe("loginSchema", () => {
  const valid = { email: "mirna@kioscomatoba.com.ar", password: "PasswordSeguro123!" };

  it("acepta login con TOTP opcional y honeypot vacío", () => {
    expect(loginSchema.safeParse({ ...valid, totp: "123456", website: "" }).success).toBe(true);
  });

  it("rechaza TOTP mal formado y campos extra", () => {
    expect(loginSchema.safeParse({ ...valid, totp: "12a456" }).success).toBe(false);
    expect(loginSchema.safeParse({ ...valid, isAdmin: true }).success).toBe(false);
  });
});
