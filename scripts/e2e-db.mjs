/**
 * Helper de base de datos para la suite E2E.
 * Uso: node scripts/e2e-db.mjs [inspect|prepare|clean]
 *
 * `prepare` guarda el estado original de StoreConfig/ThemeConfig en un archivo
 * temporal y crea datos QA deterministas. `clean` borra SOLO esos datos y
 * restaura el estado original, para no tocar el catálogo real de Mirna.
 */
import "dotenv/config";
import { randomUUID } from "node:crypto";
import { readFile, writeFile, unlink } from "node:fs/promises";
import path from "node:path";
import os from "node:os";
import pg from "pg";

const STATE_FILE = path.join(os.tmpdir(), "matoba-qa-state.json");
const SLUG_PREFIX = "qa-e2e-";
const EMAIL_TOKEN = "qa-e2e-2026@invalid.test";

const pool = new pg.Pool({
  connectionString: process.env.DATABASE_URL,
  max: 2,
  connectionTimeoutMillis: 10_000,
});

async function snapshot() {
  const store = await pool.query('SELECT * FROM "StoreConfig" ORDER BY "id" LIMIT 1');
  const theme = await pool.query('SELECT * FROM "ThemeConfig" ORDER BY "id" LIMIT 1');
  // Los IDs previos permiten borrar TODO lo creado por la corrida, incluso
  // audit logs con IP "unknown" si no se confía en los headers del proxy.
  const audit = await pool.query('SELECT "id" FROM "AuditLog"');
  const rates = await pool.query('SELECT "id" FROM "RateLimitHit"');
  return {
    store: store.rows[0] ?? null,
    theme: theme.rows[0] ?? null,
    auditIds: audit.rows.map((row) => row.id),
    rateLimitIds: rates.rows.map((row) => row.id),
  };
}

async function restore(state) {
  if (state?.store) {
    const s = state.store;
    await pool.query(
      `UPDATE "StoreConfig" SET "maintenanceMode"=$1, "deliveryEnabled"=$2,
       "deliveryFee"=$3, "whatsappNumber"=$4, "address"=$5, "mapsUrl"=$6,
       "transferAlias"=$7, "deliveryHours"=$8, "legalName"=$9, "cuit"=$10,
       "supportEmail"=$11, "updatedAt"=now() WHERE "id"=$12`,
      [
        s.maintenanceMode, s.deliveryEnabled, s.deliveryFee, s.whatsappNumber,
        s.address, s.mapsUrl, s.transferAlias, s.deliveryHours, s.legalName,
        s.cuit, s.supportEmail, s.id,
      ],
    );
  }
  if (state?.theme) {
    const t = state.theme;
    await pool.query(
      `UPDATE "ThemeConfig" SET "activeTheme"=$1, "autoScheduleEnabled"=$2,
       "topBannerText"=$3, "updatedAt"=now() WHERE "id"=$4`,
      [t.activeTheme, t.autoScheduleEnabled, t.topBannerText, t.id],
    );
  }
}

async function prepare() {
  const state = await snapshot();

  // Cada corrida empieza con contadores limpios: el rate limiter es persistente.
  await pool.query('DELETE FROM "RateLimitHit" WHERE "bucket" IN ($1,$2,$3)', [
    "login",
    "login-account",
    "orders",
  ]);

  let category = (
    await pool.query('SELECT "id" FROM "Category" WHERE "slug"=$1', [`${SLUG_PREFIX}categoria`])
  ).rows[0];
  if (!category) {
    category = (
      await pool.query(
        'INSERT INTO "Category" ("id","name","slug","active","sortOrder") VALUES ($1,$2,$3,true,999) RETURNING "id"',
        [randomUUID(), "QA Categoría E2E", `${SLUG_PREFIX}categoria`],
      )
    ).rows[0];
  }

  await pool.query(
    `INSERT INTO "Product" ("id","name","slug","description","price","stock","imageUrl",
      "categoryId","isActive","isFeatured","isOffer","updatedAt")
     VALUES ($1,$2,$3,$4,1500,50,NULL,$5,true,false,false,now())
     ON CONFLICT ("slug") DO UPDATE SET "name"=EXCLUDED."name", "price"=EXCLUDED."price",
       "stock"=50, "isActive"=true, "categoryId"=EXCLUDED."categoryId", "updatedAt"=now()`,
    [randomUUID(), "QA-E2E-Producto", `${SLUG_PREFIX}producto`, "Producto temporal de QA", category.id],
  );
  const product = (
    await pool.query('SELECT "id" FROM "Product" WHERE "slug"=$1', [`${SLUG_PREFIX}producto`])
  ).rows[0];

  await pool.query(
    `INSERT INTO "Combo" ("id","name","slug","description","price","isActive","isFeatured","updatedAt")
     VALUES ($1,$2,$3,$4,2500,true,false,now())
     ON CONFLICT ("slug") DO UPDATE SET "name"=EXCLUDED."name", "price"=EXCLUDED."price",
       "isActive"=true, "updatedAt"=now()`,
    [randomUUID(), "QA-E2E-Combo", `${SLUG_PREFIX}combo`, "Combo temporal de QA"],
  );
  const combo = (
    await pool.query('SELECT "id" FROM "Combo" WHERE "slug"=$1', [`${SLUG_PREFIX}combo`])
  ).rows[0];
  await pool.query(
    `INSERT INTO "ComboItem" ("id","comboId","productId","quantity") VALUES ($1,$2,$3,1)
     ON CONFLICT ("comboId","productId") DO UPDATE SET "quantity"=1`,
    [randomUUID(), combo.id, product.id],
  );

  const existingStore = (await pool.query('SELECT "id" FROM "StoreConfig" LIMIT 1')).rows[0];
  if (!existingStore) {
    await pool.query(
      `INSERT INTO "StoreConfig" ("id","whatsappNumber","address","deliveryEnabled","maintenanceMode","updatedAt")
       VALUES ($1,$2,$3,true,false,now())`,
      [randomUUID(), process.env.WHATSAPP_NUMBER || "5493531234567",
       process.env.STORE_ADDRESS || "Bv. Sarmiento 1898, Villa María"],
    );
  } else {
    await pool.query(
      'UPDATE "StoreConfig" SET "maintenanceMode"=false, "deliveryEnabled"=true WHERE "id"=$1',
      [existingStore.id],
    );
  }
  state.qa = {
    productId: product.id,
    comboId: combo.id,
    categoryId: category.id,
  };
  await writeFile(STATE_FILE, JSON.stringify(state), "utf8");
  console.log("QA prepare: datos deterministas listos");
}

async function clean() {
  await pool.query(
    `DELETE FROM "OrderItem" WHERE "orderId" IN
     (SELECT "id" FROM "Order" WHERE "customerName" ILIKE 'QA-E2E%')`,
  );
  await pool.query('DELETE FROM "Order" WHERE "customerName" ILIKE $1', ["QA-E2E%"]);
  await pool.query(
    `DELETE FROM "ComboItem" WHERE "comboId" IN
       (SELECT "id" FROM "Combo" WHERE "slug" LIKE $1)
     OR "productId" IN (SELECT "id" FROM "Product" WHERE "slug" LIKE $1)`,
    [`${SLUG_PREFIX}%`],
  );
  await pool.query('DELETE FROM "Combo" WHERE "slug" LIKE $1', [`${SLUG_PREFIX}%`]);
  await pool.query('DELETE FROM "Product" WHERE "slug" LIKE $1', [`${SLUG_PREFIX}%`]);
  await pool.query('DELETE FROM "Category" WHERE "slug" LIKE $1', [`${SLUG_PREFIX}%`]);
  await pool.query('DELETE FROM "RateLimitHit" WHERE "key" ILIKE $1', [`%${EMAIL_TOKEN}%`]);
  // El rate limiter agrupa las IPs no confiables en "unknown" (falla cerrado).
  await pool.query('DELETE FROM "RateLimitHit" WHERE "bucket"=$1 AND "key"=$2', ["orders", "unknown"]);
  // IPs sintéticas usadas por la fixture de Playwright (TRUST_CLOUDFLARE=1).
  await pool.query('DELETE FROM "RateLimitHit" WHERE "key" LIKE $1 OR "key" ILIKE $2', [
    "127.10.%",
    "%unknown%",
  ]);
  await pool.query(
    `DELETE FROM "AuditLog" WHERE COALESCE("metadata"::text,'') ILIKE $1
     OR COALESCE("metadata"::text,'') ILIKE $2
     OR COALESCE("entityId",'') ILIKE $3
     OR COALESCE("ipAddress",'') LIKE '127.10.%'`,
    [`%${SLUG_PREFIX}%`, "%QA-E2E%", `%${SLUG_PREFIX}%`],
  );

  let state = null;
  try {
    state = JSON.parse(await readFile(STATE_FILE, "utf8"));
  } catch {
    // Sin estado previo: solo se borraron los datos QA.
  }
  if (state?.auditIds) {
    await pool.query('DELETE FROM "AuditLog" WHERE NOT ("id" = ANY($1::text[]))', [
      state.auditIds,
    ]);
  }
  if (state?.rateLimitIds) {
    await pool.query('DELETE FROM "RateLimitHit" WHERE NOT ("id" = ANY($1::text[]))', [
      state.rateLimitIds,
    ]);
  }
  await restore(state);
  await unlink(STATE_FILE).catch(() => {});
  console.log("QA clean: datos de prueba borrados y estado original restaurado");
}

async function inspect() {
  const tables = [
    "Category", "Product", "Combo", "Order", "User", "AuditLog", "RateLimitHit",
  ];
  for (const table of tables) {
    const result = await pool.query(`SELECT count(*)::int AS n FROM "${table}"`);
    console.log(`${table}: ${result.rows[0].n}`);
  }
  const store = await pool.query(
    'SELECT "maintenanceMode","deliveryEnabled","deliveryFee" FROM "StoreConfig" LIMIT 1',
  );
  console.log("StoreConfig:", JSON.stringify(store.rows[0] ?? null));
  const admin = await pool.query(
    'SELECT "email","role","twoFactorEnabled","active" FROM "User" ORDER BY "createdAt" LIMIT 1',
  );
  console.log("Admin:", JSON.stringify(admin.rows[0] ?? null));
  const themes = await pool.query(
    'SELECT "id","activeTheme","autoScheduleEnabled","updatedAt" FROM "ThemeConfig" ORDER BY "updatedAt" DESC',
  );
  console.log("ThemeConfig:", JSON.stringify(themes.rows));
}

const command = process.argv[2] ?? "inspect";
try {
  if (command === "prepare") await prepare();
  else if (command === "clean") await clean();
  else await inspect();
} finally {
  await pool.end();
}
