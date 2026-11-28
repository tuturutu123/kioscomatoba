import { execFileSync } from "node:child_process";
import {
  test as base,
  expect,
  type APIRequestContext,
  type Page,
} from "@playwright/test";

const BASE_URL = `http://127.0.0.1:${process.env.E2E_PORT ?? 3005}`;

// Creado por scripts/e2e-db.mjs en `prepare` y borrado en `clean`.
export const QA_ADMIN_EMAIL = "qa-e2e-2026@invalid.test";
export const QA_ADMIN_PASSWORD = "QAE2EPassword2026!";
const collected = new WeakMap<Page, string[]>();

// Los 4xx esperados (400 de validación de upload, 401 de login inválido,
// 429 del rate limit) los registra Chrome como console.error; no son fallos
// de la aplicación.
const EXPECTED_4XX = /Failed to load resource: the server responded with a status of (400|401|403|429)/;

/** IP sintética estable por test: cada caso tiene su propio bucket de rate limit. */
function ipForTest(title: string): string {
  let hash = 0;
  for (const char of title) hash = (hash * 31 + char.charCodeAt(0)) >>> 0;
  // >>> evita valores negativos: `127.10.-68.4` no es una IP válida y
  // getClientIp() la descartaría, agrupando todos los tests en "unknown".
  return `127.10.${(hash >>> 8) % 256}.${hash % 256}`;
}

function headersForTest(title: string) {
  const ip = ipForTest(title);
  return { "cf-connecting-ip": ip, "x-forwarded-for": ip };
}

/** Falla automáticamente ante pageerror, console.error o HTTP >= 500 propio. */
function watchErrors(page: Page): string[] {
  const errors: string[] = [];
  page.on("pageerror", (error) => errors.push(`pageerror: ${error.message}`));
  page.on("console", (message) => {
    if (message.type() !== "error") return;
    if (EXPECTED_4XX.test(message.text())) return;
    errors.push(`console.error: ${message.text()}`);
  });
  page.on("response", (response) => {
    if (response.status() >= 500 && response.url().startsWith(BASE_URL)) {
      errors.push(`HTTP ${response.status()}: ${response.url()}`);
    }
  });
  return errors;
}

// `APIRequestContext` no permite cambiar headers después de creado: se crea
// uno por test con la misma IP sintética que usa el contexto del navegador.
export const test = base.extend<{ request: APIRequestContext }>({
  request: async ({ playwright }, provide, testInfo) => {
    const context = await playwright.request.newContext({
      baseURL: BASE_URL,
      extraHTTPHeaders: headersForTest(testInfo.title),
    });
    await provide(context);
    await context.dispose();
  },
});

test.beforeEach(async ({ page }, testInfo) => {
  // El rate limiter de cuenta es global al email: sin esto, los tests que
  // inician sesión con el admin QA agotan el límite de 5 intentos / 15 min.
  execFileSync(process.execPath, ["scripts/e2e-db.mjs", "reset-login"], {
    cwd: process.cwd(),
    stdio: "pipe",
  });
  await page.context().setExtraHTTPHeaders(headersForTest(testInfo.title));
  collected.set(page, watchErrors(page));
});

test.afterEach(async ({ page }) => {
  const errors = collected.get(page) ?? [];
  expect(
    errors,
    `La página emitió errores de consola / CSP / hidratación:\n${errors.join("\n")}`,
  ).toEqual([]);
});

export function browserErrors(page: Page): string[] {
  return collected.get(page) ?? [];
}

export async function expectNoHorizontalOverflow(page: Page) {
  const metrics = await page.evaluate(() => ({
    scrollWidth: document.documentElement.scrollWidth,
    innerWidth: window.innerWidth,
  }));
  expect(
    metrics.scrollWidth,
    `Overflow horizontal: ${metrics.scrollWidth}px > ${metrics.innerWidth}px`,
  ).toBeLessThanOrEqual(metrics.innerWidth);
}

export { expect };
