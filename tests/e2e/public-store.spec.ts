import { expect, expectNoHorizontalOverflow, test } from "./fixtures";

const LEGAL_ROUTES = [
  "/terminos",
  "/privacidad",
  "/cookies",
  "/arrepentimiento",
  "/ia",
  "/sitemap.xml",
  "/robots.txt",
];

const ALCOHOL_NOTICE = "Beber con moderación. Prohibida su venta a menores de 18 años.";

async function openCart(page: import("@playwright/test").Page) {
  const dialog = page.getByRole("dialog", { name: "Carrito y checkout" });
  // Agregar un producto abre el drawer de forma asíncrona: esperamos un instante
  // antes de decidir que hay que clicar el botón, si no el overlay intercepta el click.
  await dialog.waitFor({ state: "visible", timeout: 1_500 }).catch(() => {});
  if (!(await dialog.isVisible())) {
    await page.getByRole("button", { name: /Abrir carrito|Carrito,/ }).first().click();
  }
  await expect(dialog).toBeVisible();
  return dialog;
}

const searchBox = (page: import("@playwright/test").Page) =>
  page.getByRole("searchbox", { name: "Buscar productos" }).first();

test("rutas públicas, healthcheck y documentos legales sin errores", async ({ page }) => {
  for (const route of ["/", "/catalogo", ...LEGAL_ROUTES, "/api/health"]) {
    const response = await page.goto(route, { waitUntil: "domcontentloaded" });
    expect(response?.status(), `HTTP de ${route}`).toBe(200);
    if (route === "/api/health") {
      await expect(page.locator("body")).toContainText('"database":"up"');
    } else {
      await expectNoHorizontalOverflow(page);
    }
  }

  await page.goto("/catalogo");
  await expect(page.getByRole("note")).toContainText(ALCOHOL_NOTICE);
  await expect(page.getByRole("heading", { name: "Catálogo" })).toBeVisible();
});

test("búsqueda, combo y persistencia del carrito", async ({ page }) => {
  await page.goto("/");
  const combo = page.getByRole("article").filter({ hasText: "QA-E2E-Combo" });
  await expect(combo).toBeVisible();
  await combo.getByRole("button", { name: "Agregar" }).click();

  await page.goto("/catalogo");
  await searchBox(page).fill("QA-E2E-Producto");
  await expect(page.getByText(/^1 producto$/)).toBeVisible();
  await page.getByRole("button", { name: "Agregar" }).first().click();

  let dialog = await openCart(page);
  await expect(dialog.getByText("QA-E2E-Producto")).toBeVisible();
  await expect(dialog.getByText("QA-E2E-Combo")).toBeVisible();

  await page.reload();
  dialog = await openCart(page);
  await expect(dialog.getByText("QA-E2E-Producto")).toBeVisible();
  await expect(dialog.getByText("QA-E2E-Combo")).toBeVisible();
  await expectNoHorizontalOverflow(page);
});

test("carrusel de combos se desplaza con las flechas", async ({ page }) => {
  await page.goto("/");
  const track = page.getByRole("region", { name: "Combos promocionales" });
  await expect(track).toBeVisible();
  await expect(page.getByRole("button", { name: "Ver más combos" })).toBeEnabled();

  await page.getByRole("button", { name: "Ver más combos" }).click();
  await expect.poll(() => track.evaluate((el) => el.scrollLeft)).toBeGreaterThan(0);
  await expect(page.getByRole("button", { name: "Ver combos anteriores" })).toBeEnabled();

  await page.getByRole("button", { name: "Ver combos anteriores" }).click();
  await expect.poll(() => track.evaluate((el) => el.scrollLeft)).toBe(0);
  await expectNoHorizontalOverflow(page);
});

test("checkout rechaza términos no aceptados y confirma un pedido válido", async ({ page }) => {
  await page.goto("/catalogo");
  await searchBox(page).fill("QA-E2E-Producto");
  await page.getByRole("button", { name: "Agregar" }).first().click();
  await openCart(page);
  await page.getByRole("button", { name: "Continuar con el pedido" }).click();

  const dialog = page.getByRole("dialog", { name: "Carrito y checkout" });
  await dialog.getByLabel("Tu nombre *").fill("QA-E2E Cliente");
  await dialog.getByLabel("Teléfono / WhatsApp *").fill("3531234567");
  await dialog.getByLabel("Dirección de entrega *").fill("Calle QA 123, Villa María");
  await expect(dialog.getByRole("note")).toContainText(ALCOHOL_NOTICE);

  const submit = dialog.getByRole("button", { name: "Confirmar y abrir WhatsApp" });
  await submit.click();
  // El checkbox `required` evita el envío: seguimos en el formulario.
  await expect(submit).toBeVisible();

  await dialog.getByRole("checkbox").check();
  await submit.click();
  const success = page.getByText(/Pedido MTB-[0-9A-F]{8}/);
  await expect(success).toBeVisible();
  const waLink = page.getByRole("link", { name: "Enviar pedido por WhatsApp" });
  await expect(waLink).toHaveAttribute("href", /^https:\/\/wa\.me\/\d+\?text=/);
  await expectNoHorizontalOverflow(page);
});
