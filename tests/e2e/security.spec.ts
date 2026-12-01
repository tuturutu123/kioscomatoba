import { readFile } from "node:fs/promises";
import os from "node:os";
import path from "node:path";
import { expect, test } from "./fixtures";

const STATE_FILE = path.join(os.tmpdir(), "matoba-qa-state.json");
const FAKE_EMAIL = "qa-e2e-2026@invalid.test";
const FAKE_PASSWORD = "PasswordInvalida123!";

async function productId(): Promise<string> {
  const state = JSON.parse(await readFile(STATE_FILE, "utf8")) as {
    qa: { productId: string };
  };
  return state.qa.productId;
}

function orderBody(id: string) {
  return {
    customerName: "QA-E2E Seguridad",
    customerPhone: "3531234567",
    deliveryType: "pickup",
    acceptedTerms: true,
    cart: [{ kind: "product", id, quantity: 1 }],
  };
}

test("headers de seguridad reales en el build de producción", async ({ request }) => {
  const response = await request.get("/");
  expect(response.status()).toBe(200);
  const headers = response.headers();
  const csp = headers["content-security-policy"] ?? "";

  expect(csp).toContain("default-src 'self'");
  expect(csp).toMatch(/script-src 'self' 'nonce-[^']+' 'strict-dynamic'/);
  expect(csp).toContain("'unsafe-hashes' 'sha256-zlqnbDt84zf1iSefLU/ImC54isoprH/MRiVZGskwexk='");
  expect(csp).not.toContain("'unsafe-inline'");
  expect(csp).toContain("frame-ancestors 'none'");
  expect(csp).toContain("img-src 'self' blob: data: https://*.r2.dev");
  expect(headers["x-frame-options"]).toBe("DENY");
  expect(headers["x-content-type-options"]).toBe("nosniff");
  expect(headers["referrer-policy"]).toBe("strict-origin-when-cross-origin");
  // La cámara se habilita solo para el mismo origen: la usa el lector de
  // códigos de barras de /admin/productos. El resto sigue bloqueado.
  expect(headers["permissions-policy"]).toContain("camera=(self)");
  expect(headers["permissions-policy"]).toContain("microphone=()");
  expect(headers["strict-transport-security"]).toContain("max-age=");
  expect(headers["x-powered-by"]).toBeUndefined();
});

test("Zod .strict() rechaza campos extra y términos no aceptados", async ({ request }) => {
  const id = await productId();
  const extra = await request.post("/api/orders", {
    data: { ...orderBody(id), price: 1 },
  });
  expect(extra.status()).toBe(400);

  const noTerms = await request.post("/api/orders", {
    data: { ...orderBody(id), acceptedTerms: false },
  });
  expect(noTerms.status()).toBe(400);
});

test("honeypot responde éxito falso sin registrar pedido", async ({ request }) => {
  const id = await productId();
  const response = await request.post("/api/orders", {
    data: { ...orderBody(id), company: "soy-un-bot" },
  });
  expect(response.status()).toBe(200);
  const body = await response.json();
  expect(body.orderNumber).toBe("MTB-BOT");
  expect(body.whatsappUrl).toBe("about:blank");
});

test("rate limit de login bloquea tras 5 intentos con cuenta de prueba", async ({ request }) => {
  let status = 0;
  for (let attempt = 0; attempt < 8; attempt += 1) {
    const response = await request.post("/api/auth/login", {
      data: { email: FAKE_EMAIL, password: FAKE_PASSWORD, website: "" },
    });
    status = response.status();
    if (status === 429) break;
    expect(status, `intento ${attempt + 1}`).toBe(401);
  }
  expect(status).toBe(429);
});
