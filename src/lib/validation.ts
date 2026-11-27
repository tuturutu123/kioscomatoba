import { z } from "zod";

export const loginSchema = z
  .object({
    email: z.string().email().max(255),
    password: z.string().min(8).max(128),
    totp: z.string().regex(/^\d{6}$/).optional(),
    // Honeypot: campo oculto que un bot rellena. Debe venir vacío o ausente.
    website: z.string().max(200).optional(),
  })
  .strict();

export const totpSchema = z
  .object({
    token: z.string().regex(/^\d{6}$/),
  })
  .strict();

export const orderSchema = z
  .object({
    customerName: z.string().trim().min(2).max(120),
    customerPhone: z
      .string()
      .trim()
      .min(7)
      .max(25)
      .regex(/^[0-9+()\s-]+$/, "Teléfono inválido"),
    deliveryType: z.enum(["delivery", "pickup"]),
    paymentMethod: z.enum(["EFECTIVO", "TRANSFERENCIA"]).optional(),
    address: z.string().trim().min(4).max(300).optional(),
    notes: z.string().trim().max(1000).optional(),
    // Honeypot anti-bot: los humanos nunca lo completan.
    company: z.string().max(200).optional(),
    // Aceptación expresa de términos y tratamiento de datos para el pedido (Ley 25.326).
    acceptedTerms: z.literal(true, {
      error: "Debés aceptar los términos y la política de privacidad",
    }),
    cart: z
      .array(
        z
          .object({
            kind: z.enum(["product", "combo"]),
            id: z.string().min(1).max(60),
            quantity: z.number().int().min(1).max(99),
          })
          .strict(),
      )
      .min(1)
      .max(50)
      .optional(),
  })
  .strict()
  .superRefine((data, ctx) => {
    if (data.deliveryType === "delivery" && !data.address) {
      ctx.addIssue({
        code: "custom",
        path: ["address"],
        message: "La dirección es obligatoria para delivery",
      });
    }
  });

export const ORDER_RATE_LIMIT = { limit: 10, windowMs: 10 * 60 * 1000 };

export const LOGIN_RATE_LIMIT = { limit: 5, windowMs: 15 * 60 * 1000 };
// Segundo bucket por cuenta: evita evadir el límite rotando X-Forwarded-For.
export const LOGIN_ACCOUNT_RATE_LIMIT = { limit: 5, windowMs: 15 * 60 * 1000 };
export const MAX_FAILED_ATTEMPTS = 5;
export const LOCK_DURATION_MS = 15 * 60 * 1000;
