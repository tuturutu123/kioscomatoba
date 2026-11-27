import { z } from "zod";

/**
 * Validación diferida de variables de entorno del servidor.
 * Se llama desde los módulos que las usan, no al importar, para no romper
 * `next build` en entornos donde las variables se inyectan recién en runtime.
 */

const forbidden = [
  "reemplazar",
  "placeholder",
  "cambiar",
  "pegar",
  "aqui",
  "ejemplo",
  "example",
  "tu-dominio",
  "usuario:password",
  "host:5432",
  "0000000",
  "xxxxxxxx",
  "changeme",
  "replace_me",
  "todo hardcoded",
];

function isPlaceholder(value: string): boolean {
  const normalized = value.toLowerCase();
  return forbidden.some((word) => normalized.includes(word));
}

const envSchema = z.object({
  DATABASE_URL: z
    .string()
    .min(1)
    .refine(
      (value) =>
        (value.startsWith("postgresql://") || value.startsWith("postgres://")) &&
        !isPlaceholder(value),
      "DATABASE_URL debe ser una URL real de PostgreSQL",
    ),
  AUTH_SECRET: z
    .string()
    .min(32, "AUTH_SECRET debe tener al menos 32 caracteres")
    .refine(
      (value) => !isPlaceholder(value),
      "AUTH_SECRET parece un valor de ejemplo; generá uno aleatorio",
    ),
  RATE_LIMIT_STORE: z.enum(["db", "memory"]).default("db"),
  WHATSAPP_NUMBER: z
    .string()
    .regex(/^\d{8,15}$/, "WHATSAPP_NUMBER debe tener entre 8 y 15 dígitos")
    .optional(),
  ADMIN_EMAIL: z
    .string()
    .email("ADMIN_EMAIL no es válido")
    .refine(
      (value) => !isPlaceholder(value),
      "ADMIN_EMAIL parece un valor de ejemplo",
    )
    .optional(),
  ADMIN_PASSWORD: z
    .string()
    .min(12, "ADMIN_PASSWORD debe tener al menos 12 caracteres")
    .refine(
      (value) => !isPlaceholder(value),
      "ADMIN_PASSWORD parece un valor de ejemplo; elegí uno seguro",
    )
    .optional(),
  NEXT_PUBLIC_SITE_URL: z
    .string()
    .url("NEXT_PUBLIC_SITE_URL debe ser una URL")
    .refine(
      (value) =>
        !isPlaceholder(value) &&
        (value.startsWith("https://") || value.startsWith("http://localhost")),
      "NEXT_PUBLIC_SITE_URL debe usar HTTPS y un dominio real",
    )
    .optional(),
});

export type ServerEnv = z.infer<typeof envSchema>;

let cached: ServerEnv | null = null;

export function getServerEnv(): ServerEnv {
  if (cached) return cached;
  const parsed = envSchema.safeParse(process.env);
  if (!parsed.success) {
    const details = parsed.error.issues
      .map((issue) => `${issue.path.join(".") || "env"}: ${issue.message}`)
      .join(" | ");
    throw new Error(`Variables de entorno inválidas: ${details}`);
  }
  cached = parsed.data;
  return cached;
}

/** Para el seed: exige además las variables necesarias para crear el admin. */
export function getSeedEnv(): ServerEnv & {
  WHATSAPP_NUMBER: string;
  ADMIN_EMAIL: string;
  ADMIN_PASSWORD: string;
} {
  const base = getServerEnv();
  if (!base.WHATSAPP_NUMBER || !base.ADMIN_EMAIL || !base.ADMIN_PASSWORD) {
    throw new Error(
      "El seed requiere WHATSAPP_NUMBER, ADMIN_EMAIL y ADMIN_PASSWORD válidos",
    );
  }
  return {
    ...base,
    WHATSAPP_NUMBER: base.WHATSAPP_NUMBER,
    ADMIN_EMAIL: base.ADMIN_EMAIL,
    ADMIN_PASSWORD: base.ADMIN_PASSWORD,
  };
}
