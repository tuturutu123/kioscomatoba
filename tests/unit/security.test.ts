import { describe, expect, it, vi } from "vitest";
import { authenticator } from "otplib";

vi.mock("@/lib/prisma", () => ({ prisma: {} }));

import { decryptSecret, encryptSecret } from "@/lib/crypto";
import { hashPassword, verifyPassword, verifyPasswordDummy } from "@/lib/password";
import { rateLimit } from "@/lib/rate-limit";
import {
  SESSION_MAX_AGE_SECONDS,
  signSessionToken,
  verifySessionToken,
} from "@/lib/session-token";
import { generateTotpSecret, totpKeyUri, verifyTotp } from "@/lib/totp";

const session = {
  sub: "user-1",
  email: "mirna@kioscomatoba.com.ar",
  name: "Mirna",
  role: "ADMIN" as const,
  sessionVersion: 1,
};

describe("crypto", () => {
  it("cifra y descifra secretos TOTP con AES-GCM", () => {
    const payload = encryptSecret("JBSWY3DPEHPK3PXP");
    expect(payload.split(".")).toHaveLength(3);
    expect(decryptSecret(payload)).toBe("JBSWY3DPEHPK3PXP");
  });

  it("detecta manipulación del ciphertext", () => {
    const payload = encryptSecret("JBSWY3DPEHPK3PXP");
    const [iv, tag, data] = payload.split(".");
    expect(() => decryptSecret(`${iv}.${tag}.${data}X`)).toThrow();
    expect(() => decryptSecret("roto")).toThrow("formato inválido");
  });
});

describe("session-token", () => {
  it("firma y verifica tokens válidos", async () => {
    const token = await signSessionToken(session);
    await expect(verifySessionToken(token)).resolves.toMatchObject(session);
    expect(SESSION_MAX_AGE_SECONDS).toBe(8 * 60 * 60);
  });

  it("rechaza tokens alterados, vacíos y payloads inválidos", async () => {
    const token = await signSessionToken(session);
    await expect(verifySessionToken(`${token}x`)).resolves.toBeNull();
    await expect(verifySessionToken(undefined)).resolves.toBeNull();
    const invalid = await signSessionToken({ ...session, role: "SUPER" as never });
    await expect(verifySessionToken(invalid)).resolves.toBeNull();
  });
});

describe("password", () => {
  it(
    "verifica hashes bcrypt y la comparación dummy",
    async () => {
      const hash = await hashPassword("PasswordSeguro123!");
      await expect(verifyPassword("PasswordSeguro123!", hash)).resolves.toBe(true);
      await expect(verifyPassword("otra", hash)).resolves.toBe(false);
      await expect(verifyPasswordDummy("cualquiera")).resolves.toBe(false);
    },
    20_000,
  );
});

describe("totp", () => {
  it("valida códigos de la app authenticator", () => {
    const secret = generateTotpSecret();
    expect(totpKeyUri(secret, "mirna@kioscomatoba.com.ar")).toContain("Kiosco%20Matoba%2024HS");
    expect(verifyTotp(secret, authenticator.generate(secret))).toBe(true);
    expect(verifyTotp(secret, "1234567")).toBe(false);
  });
});

describe("rateLimit", () => {
  it("permite hasta el límite, bloquea y se reinicia tras la ventana", () => {
    const key = `unit-${Date.now()}`;
    const now = 1_000_000;
    expect(rateLimit(key, 2, 10_000, now)).toMatchObject({ allowed: true, remaining: 1 });
    expect(rateLimit(key, 2, 10_000, now + 1)).toMatchObject({ allowed: true, remaining: 0 });
    expect(rateLimit(key, 2, 10_000, now + 2)).toMatchObject({ allowed: false, remaining: 0 });
    expect(rateLimit(key, 2, 10_000, now + 11_000)).toMatchObject({ allowed: true, remaining: 1 });
  });
});
