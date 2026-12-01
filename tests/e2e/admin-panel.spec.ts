import "dotenv/config";
import { execFileSync } from "node:child_process";
import { readFile } from "node:fs/promises";
import os from "node:os";
import path from "node:path";
import { DeleteObjectCommand, S3Client } from "@aws-sdk/client-s3";
import {
  expect,
  expectNoHorizontalOverflow,
  QA_ADMIN_EMAIL,
  QA_ADMIN_PASSWORD,
  test,
} from "./fixtures";

const EMAIL = QA_ADMIN_EMAIL;
const PASSWORD = QA_ADMIN_PASSWORD;
const STATE_FILE = path.join(os.tmpdir(), "matoba-qa-state.json");
const PNG_1PX = Buffer.from(
  "iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAQAAAC1HAwCAAAAC0lEQVR42mP8/x8AAusB9Y9Z6AAAAAASUVORK5CYII=",
  "base64",
);

let r2ObjectToDelete: string | null = null;

test.afterEach(async () => {
  if (!r2ObjectToDelete) return;
  const client = new S3Client({
    region: "auto",
    endpoint: `https://${process.env.R2_ACCOUNT_ID}.r2.cloudflarestorage.com`,
    forcePathStyle: true,
    credentials: {
      accessKeyId: process.env.R2_ACCESS_KEY_ID!,
      secretAccessKey: process.env.R2_SECRET_ACCESS_KEY!,
    },
  });
  await client.send(
    new DeleteObjectCommand({ Bucket: process.env.R2_BUCKET_NAME!, Key: r2ObjectToDelete }),
  );
  r2ObjectToDelete = null;
});

async function login(page: import("@playwright/test").Page) {
  await page.goto("/admin");
  await expect(page).toHaveURL(/\/admin\/login$/);
  await page.getByLabel("Email").fill(EMAIL);
  await page.getByLabel("Contraseña").fill(PASSWORD);
  await page.getByRole("button", { name: "Ingresar" }).click();
  await expect(page).toHaveURL(/\/admin$/);
}

test("sin sesión no se accede al panel ni a la API admin", async ({ page, request }) => {
  const response = await request.get("/api/admin/products");
  expect(response.status()).toBe(401);
  await expect(response.json()).resolves.toEqual({ error: "No autorizado" });

  await page.goto("/admin");
  await expect(page).toHaveURL(/\/admin\/login$/);
});

test("login fallido muestra error controlado sin bloquear al admin real", async ({ page }) => {
  await page.goto("/admin/login");
  await page.getByLabel("Email").fill("qa-e2e-2026@invalid.test");
  await page.getByLabel("Contraseña").fill("PasswordInvalida123!");
  await page.getByRole("button", { name: "Ingresar" }).click();
  await expect(page.getByText("Credenciales inválidas")).toBeVisible();
});

test("login válido setea cookie HttpOnly y el logout revoca la sesión", async ({
  page,
  context,
  request,
}) => {
  await login(page);
  const cookie = (await context.cookies()).find((item) => /session/i.test(item.name));
  expect(cookie?.httpOnly, "La cookie de sesión debe ser HttpOnly").toBe(true);
  await expect(page.getByRole("heading", { level: 1 }).first()).toBeVisible();
  await expectNoHorizontalOverflow(page);

  expect((await request.post("/api/auth/logout")).ok()).toBe(true);
  expect((await request.get("/api/admin/products")).status()).toBe(401);
});

test("CRUD de producto, upload validado y reflejo en el catálogo", async ({ page }) => {
  await login(page);
  await page.goto("/admin/productos");
  await page.getByRole("button", { name: "Nuevo producto" }).click();
  const form = page.locator("form").filter({ hasText: "Nuevo producto" }).last();

  await form.getByLabel("Nombre").fill("QA-E2E-Creado");
  await form.getByLabel("Stock").fill("10");
  await form.getByLabel("Precio ($)").fill("12.50");

  const fileInput = form.locator('input[type="file"]');
  await fileInput.setInputFiles({
    name: "malicioso.svg",
    mimeType: "image/svg+xml",
    buffer: Buffer.from('<svg xmlns="http://www.w3.org/2000/svg"></svg>'),
  });
  await expect(page.getByText("Solo se permiten JPG, PNG y WebP")).toBeVisible();

  // Con R2 configurado el upload real debe devolver la URL pública.
  await fileInput.setInputFiles({ name: "valida.png", mimeType: "image/png", buffer: PNG_1PX });
  const imageUrlText = form.locator("span.truncate");
  await expect(imageUrlText).toHaveText(
    /^https:\/\/pub-[\w-]+\.r2\.dev\/productos\/[\w-]+\.png$/,
  );
  r2ObjectToDelete = new URL((await imageUrlText.innerText()).trim()).pathname.replace(/^\/+/, "");

  await form.getByRole("button", { name: "Crear producto" }).click();
  await expect(page.getByText("Producto creado")).toBeVisible();

  const priceInput = page.getByLabel("Precio de QA-E2E-Creado");
  await priceInput.fill("15.50");
  await page.getByLabel("Guardar precio y stock de QA-E2E-Creado").click();
  await expect(page.getByText("QA-E2E-Creado actualizado")).toBeVisible();

  await page.goto("/catalogo");
  await page.getByRole("searchbox", { name: "Buscar productos" }).first().fill("QA-E2E-Creado");
  const card = page.getByRole("article").filter({ hasText: "QA-E2E-Creado" });
  await expect(card).toBeVisible();
  await expect(card).toContainText(/\$\s*16\b/);

  await page.goto("/admin/productos");
  page.once("dialog", (dialog) => dialog.accept());
  await page.getByRole("button", { name: "Dar de baja QA-E2E-Creado" }).click();
  await expect(page.getByText("QA-E2E-Creado dado de baja")).toBeVisible();
});

test("escanear el código de barras abre la edición rápida del producto", async ({ page }) => {
  await login(page);
  await page.goto("/admin/productos");

  // Código único por corrida para no chocar con un alta de QA anterior.
  const barcode = `779${String(Date.now()).slice(-9)}0`.slice(0, 13);

  await page.getByRole("button", { name: "Nuevo producto" }).click();
  const createForm = page.locator("form").filter({ hasText: "Nuevo producto" }).last();
  await createForm.getByLabel("Nombre").fill("QA-E2E-Escaneado");
  await createForm.getByLabel("Código de barras").fill(barcode);
  await createForm.getByLabel("Stock").fill("7");
  await createForm.getByLabel("Precio ($)").fill("9.99");
  await createForm.getByRole("button", { name: "Crear producto" }).click();
  await expect(page.getByText("Producto creado")).toBeVisible();
  await expect(page.getByText(`#${barcode}`)).toBeVisible();

  await page.getByRole("button", { name: "Escanear código de barras" }).click();
  const scannerInput = page.getByLabel("Código escaneado");
  await scannerInput.fill(barcode);
  await scannerInput.press("Enter");

  const editForm = page.locator("form").filter({ hasText: "Edición rápida" }).last();
  await expect(editForm).toBeVisible();
  await expect(editForm.getByLabel("Nombre")).toHaveValue("QA-E2E-Escaneado");
  await expect(editForm.getByLabel("Código de barras")).toHaveValue(barcode);
  await editForm.getByRole("button", { name: "Cerrar" }).click();
  await expect(editForm).toHaveCount(0);
});

test("importar el CSV de Stop crea y actualiza productos por código", async ({ page }) => {
  await login(page);
  await page.goto("/admin/productos");

  const barcode = `779${String(Date.now()).slice(-9)}1`.slice(0, 13);
  const csv = [
    "codigo;nombre;precio;categoria;stock",
    `${barcode};QA-E2E-Importado;1234,50;QA Categoría E2E;5`,
  ].join("\n");

  async function importCsv() {
    await page.getByRole("button", { name: "Importar CSV (Stop)" }).click();
    const form = page.locator("form").filter({ hasText: "Importar CSV (Stop)" }).last();
    await form.locator('input[type="file"]').setInputFiles({
      name: "productos.csv",
      mimeType: "text/csv",
      buffer: Buffer.from(csv, "utf8"),
    });
    await form.getByRole("button", { name: "Importar productos" }).click();
    return form;
  }

  const createdForm = await importCsv();
  await expect(createdForm.getByText("1 creados · 0 actualizados · 0 omitidos")).toBeVisible();
  await createdForm.getByRole("button", { name: "Cerrar" }).click();

  await page.getByPlaceholder("Buscar por nombre o código de barras...").fill(barcode);
  await expect(page.getByText(`#${barcode}`)).toBeVisible();

  const updatedForm = await importCsv();
  await expect(updatedForm.getByText("0 creados · 1 actualizados · 0 omitidos")).toBeVisible();
  await updatedForm.getByRole("button", { name: "Cerrar" }).click();
});

test("cambio de estado de pedido queda en auditoría", async ({ page, request }) => {
  // El pedido se crea acá para que el test no dependa del orden de los specs.
  const { qa } = JSON.parse(await readFile(STATE_FILE, "utf8"));
  const created = await request.post("/api/orders", {
    data: {
      customerName: "QA-E2E Cliente",
      customerPhone: "3531234567",
      deliveryType: "delivery",
      address: "Calle QA 123, Villa María",
      acceptedTerms: true,
      cart: [{ kind: "product", id: qa.productId, quantity: 1 }],
    },
  });
  expect(created.status(), await created.text()).toBe(200);

  await login(page);
  await page.goto("/admin/pedidos");
  const card = page.locator("div.surface-card").filter({ hasText: "QA-E2E Cliente" }).first();
  await expect(card).toBeVisible();
  const number = (await card.locator("p").first().innerText()).trim();
  expect(number).toMatch(/^MTB-[0-9A-F]{8}$/);
  const status = card.getByLabel(`Estado de ${number}`);
  await status.selectOption("PREPARING");
  await expect(status).toHaveValue("PREPARING");

  await page.goto("/admin/auditoria");
  const auditRow = page.locator("tbody tr").filter({ hasText: number });
  await expect(auditRow).toContainText("Estado de pedido");
  await expect(auditRow).toContainText("PREPARING");
});

test("festividad cambia el tema público y se restaura", async ({ page }) => {
  await login(page);
  await page.goto("/");
  const original = (await page.locator("html").getAttribute("data-theme")) ?? "default";

  await page.goto("/admin/festividades");
  const manual = page.locator("form").filter({ has: page.getByRole("heading", { name: "Tema manual" }) });
  await manual.getByLabel("Estilo activo").selectOption("navidad");
  await expect(manual.getByLabel("Estilo activo")).toHaveValue("navidad");
  await page.getByRole("button", { name: "Guardar tema" }).click();
  await expect(page.getByText("Tema guardado")).toBeVisible();

  await page.goto("/");
  await expect(page.locator("html")).toHaveAttribute("data-theme", "navidad");

  await page.goto("/admin/festividades");
  await manual.getByLabel("Estilo activo").selectOption(original);
  await expect(manual.getByLabel("Estilo activo")).toHaveValue(original);
  await page.getByRole("button", { name: "Guardar tema" }).click();
  await expect(page.getByText("Tema guardado")).toBeVisible();
  await page.goto("/");
  await expect(page.locator("html")).toHaveAttribute("data-theme", original);
});

test("guardar el propio usuario no invalida la sesión ni rompe la auditoría", async ({ page }) => {
  await login(page);
  await page.goto("/admin/usuarios");

  await page.getByLabel(`Nombre de ${EMAIL}`).fill("QA E2E Admin Guardado");
  await page.getByRole("button", { name: `Guardar ${EMAIL}` }).click();
  await expect(page.getByText("Usuario actualizado")).toBeVisible();

  // La causa del bug: antes este PATCH incrementaba sessionVersion y la
  // navegación siguiente al panel mostraba "No autorizado" en texto plano.
  await page.goto("/admin/auditoria");
  await expect(page.getByRole("heading", { name: "Auditoría" })).toBeVisible();
  await expect(page.getByText("No autorizado")).toHaveCount(0);
  await expect(page.locator("tbody tr").first()).toBeVisible();
});

test("sesión revocada vuelve al login con aviso, sin texto crudo", async ({ page }) => {
  await login(page);
  execFileSync(process.execPath, ["scripts/e2e-db.mjs", "expire-session"], {
    cwd: process.cwd(),
    stdio: "inherit",
  });

  await page.goto("/admin/auditoria");
  await expect(page).toHaveURL(/\/admin\/login$/);
  await expect(page.getByRole("heading", { name: "Panel administrativo" })).toBeVisible();
  await expect(page.getByText("No autorizado")).toHaveCount(0);
});
