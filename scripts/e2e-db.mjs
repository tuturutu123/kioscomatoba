/**
 * Helper de base de datos para la suite E2E.
 * Uso: node scripts/e2e-db.mjs [inspect|prepare|clean|expire-session|reset-login]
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
import { hash } from "bcryptjs";
import pg from "pg";

const STATE_FILE = path.join(os.tmpdir(), "matoba-qa-state.json");
const SLUG_PREFIX = "qa-e2e-";
const EMAIL_TOKEN = "qa-e2e-2026@invalid.test";
// Admin determinista de QA: la suite NO depende de las credenciales reales del local.
const QA_ADMIN_PASSWORD = "QAE2EPassword2026!";

const pool = new pg.Pool({
  connectionString: process.env.DATABASE_URL,
  max: 2,
  connectionTimeoutMillis: 10_000,
});

// El PostgreSQL embebido de desarrollo puede cerrar sockets al reiniciar.
// Reintentamos solo errores de conexión; las consultas de QA son idempotentes.
const rawQuery = pool.query.bind(pool);
function isTransient(error) {
  return /Connection terminated unexpectedly|Server has closed the connection|ECONNRESET|ECONNREFUSED|EPIPE/i.test(
    error?.message ?? "",
  );
}
async function query(...args) {
  for (let attempt = 0; attempt < 4; attempt += 1) {
    try {
      return await rawQuery(...args);
    } catch (error) {
      if (attempt === 3 || !isTransient(error)) throw error;
      await new Promise((resolve) => setTimeout(resolve, 300 * (attempt + 1)));
    }
  }
}

async function snapshot() {
  const store = await query('SELECT * FROM "StoreConfig" ORDER BY "id" LIMIT 1');
  const theme = await query('SELECT * FROM "ThemeConfig" ORDER BY "id" LIMIT 1');
  // Los IDs previos permiten borrar TODO lo creado por la corrida, incluso
  // audit logs con IP "unknown" si no se confía en los headers del proxy.
  const audit = await query('SELECT "id" FROM "AuditLog"');
  const rates = await query('SELECT "id" FROM "RateLimitHit"');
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
    await query(
      `UPDATE "StoreConfig" SET "maintenanceMode"=$1, "deliveryEnabled"=$2,
       "deliveryFee"=$3, "whatsappNumber"=$4, "address"=$5, "mapsUrl"=$6,
       "transferAlias"=$7, "deliveryHours"=$8, "legalName"=$9, "cuit"=$10,
       "supportEmail"=$11, "instagramUrl"=$12, "commercialEmail"=$13,
       "googleReviewUrl"=$14, "updatedAt"=now() WHERE "id"=$15`,
      [
        s.maintenanceMode, s.deliveryEnabled, s.deliveryFee, s.whatsappNumber,
        s.address, s.mapsUrl, s.transferAlias, s.deliveryHours, s.legalName,
        s.cuit, s.supportEmail, s.instagramUrl, s.commercialEmail, s.googleReviewUrl, s.id,
      ],
    );
  }
  if (state?.theme) {
    const t = state.theme;
    await query(
      `UPDATE "ThemeConfig" SET "activeTheme"=$1, "autoScheduleEnabled"=$2,
       "topBannerText"=$3, "updatedAt"=now() WHERE "id"=$4`,
      [t.activeTheme, t.autoScheduleEnabled, t.topBannerText, t.id],
    );
  }
}

async function prepare() {
  const state = await snapshot();

  // Cada corrida empieza con contadores limpios: el rate limiter es persistente.
  await query('DELETE FROM "RateLimitHit" WHERE "bucket" IN ($1,$2,$3)', [
    "login",
    "login-account",
    "orders",
  ]);

  let category = (
    await query('SELECT "id" FROM "Category" WHERE "slug"=$1', [`${SLUG_PREFIX}categoria`])
  ).rows[0];
  if (!category) {
    category = (
      await query(
        'INSERT INTO "Category" ("id","name","slug","active","sortOrder") VALUES ($1,$2,$3,true,999) RETURNING "id"',
        [randomUUID(), "QA Categoría E2E", `${SLUG_PREFIX}categoria`],
      )
    ).rows[0];
  }

  await query(
    `INSERT INTO "Product" ("id","name","slug","description","price","stock","imageUrl",
      "categoryId","isActive","isFeatured","isOffer","updatedAt")
     VALUES ($1,$2,$3,$4,1500,50,NULL,$5,true,false,false,now())
     ON CONFLICT ("slug") DO UPDATE SET "name"=EXCLUDED."name", "price"=EXCLUDED."price",
       "stock"=50, "isActive"=true, "categoryId"=EXCLUDED."categoryId", "updatedAt"=now()`,
    [randomUUID(), "QA-E2E-Producto", `${SLUG_PREFIX}producto`, "Producto temporal de QA", category.id],
  );
  const product = (
    await query('SELECT "id" FROM "Product" WHERE "slug"=$1', [`${SLUG_PREFIX}producto`])
  ).rows[0];

  await query(
    `INSERT INTO "Combo" ("id","name","slug","description","price","isActive","isFeatured","updatedAt")
     VALUES ($1,$2,$3,$4,2500,true,false,now())
     ON CONFLICT ("slug") DO UPDATE SET "name"=EXCLUDED."name", "price"=EXCLUDED."price",
       "isActive"=true, "updatedAt"=now()`,
    [randomUUID(), "QA-E2E-Combo", `${SLUG_PREFIX}combo`, "Combo temporal de QA"],
  );
  const combo = (
    await query('SELECT "id" FROM "Combo" WHERE "slug"=$1', [`${SLUG_PREFIX}combo`])
  ).rows[0];
  await query(
    `INSERT INTO "ComboItem" ("id","comboId","productId","quantity") VALUES ($1,$2,$3,1)
     ON CONFLICT ("comboId","productId") DO UPDATE SET "quantity"=1`,
    [randomUUID(), combo.id, product.id],
  );

  const existingStore = (await query('SELECT "id" FROM "StoreConfig" LIMIT 1')).rows[0];
  if (!existingStore) {
    await query(
      `INSERT INTO "StoreConfig" ("id","whatsappNumber","address","deliveryEnabled","maintenanceMode","updatedAt")
       VALUES ($1,$2,$3,true,false,now())`,
      [randomUUID(), process.env.WHATSAPP_NUMBER || "5493531234567",
       process.env.STORE_ADDRESS || "Bv. Sarmiento 1898, Villa María"],
    );
  } else {
    await query(
      'UPDATE "StoreConfig" SET "maintenanceMode"=false, "deliveryEnabled"=true WHERE "id"=$1',
      [existingStore.id],
    );
  }
  // Admin efímero: así el QA funciona aunque las credenciales del local se
  // cambien para una demo. Se borra en `clean`.
  await query(
    `INSERT INTO "User" ("id","name","email","passwordHash","role","active","sessionVersion","failedLoginAttempts","updatedAt")
     VALUES ($1,$2,$3,$4,'ADMIN',true,0,0,now())
     ON CONFLICT ("email") DO UPDATE SET "name"=EXCLUDED."name",
       "passwordHash"=EXCLUDED."passwordHash", "role"='ADMIN', "active"=true,
       "failedLoginAttempts"=0, "lockedUntil"=NULL, "updatedAt"=now()`,
    [randomUUID(), "QA E2E Admin", EMAIL_TOKEN, await hash(QA_ADMIN_PASSWORD, 12)],
  );

  state.qa = {
    productId: product.id,
    comboId: combo.id,
    categoryId: category.id,
    adminEmail: EMAIL_TOKEN,
  };
  await writeFile(STATE_FILE, JSON.stringify(state), "utf8");
  console.log("QA prepare: datos deterministas listos");
}

async function clean() {
  await query('DELETE FROM "AuditLog" WHERE "userId" IN (SELECT "id" FROM "User" WHERE "email"=$1)', [EMAIL_TOKEN]);
  await query('DELETE FROM "User" WHERE "email"=$1', [EMAIL_TOKEN]);
  await query(
    `DELETE FROM "OrderItem" WHERE "orderId" IN
     (SELECT "id" FROM "Order" WHERE "customerName" ILIKE 'QA-E2E%')`,
  );
  await query('DELETE FROM "Order" WHERE "customerName" ILIKE $1', ["QA-E2E%"]);
  // Por slug Y por nombre: si una corrida se corta a mitad, puede quedar un
  // QA-* con el slug modificado por un test. El prefijo es sufijo estable.
  const qaName = "QA-%";
  const qaSlug = `${SLUG_PREFIX}%`;
  await query(
    `DELETE FROM "ComboItem" WHERE "comboId" IN
       (SELECT "id" FROM "Combo" WHERE "name" ILIKE $1 OR "slug" LIKE $2)
     OR "productId" IN (SELECT "id" FROM "Product" WHERE "name" ILIKE $1 OR "slug" LIKE $2)`,
    [qaName, qaSlug],
  );
  await query('DELETE FROM "Combo" WHERE "name" ILIKE $1 OR "slug" LIKE $2', [qaName, qaSlug]);
  await query('DELETE FROM "Product" WHERE "name" ILIKE $1 OR "slug" LIKE $2', [qaName, qaSlug]);
  await query('DELETE FROM "Category" WHERE "name" ILIKE $1 OR "slug" LIKE $2', [qaName, qaSlug]);
  await query('DELETE FROM "RateLimitHit" WHERE "key" ILIKE $1', [`%${EMAIL_TOKEN}%`]);
  // El rate limiter agrupa las IPs no confiables en "unknown" (falla cerrado).
  await query('DELETE FROM "RateLimitHit" WHERE "bucket"=$1 AND "key"=$2', ["orders", "unknown"]);
  // IPs sintéticas usadas por la fixture de Playwright (TRUST_CLOUDFLARE=1).
  await query('DELETE FROM "RateLimitHit" WHERE "key" LIKE $1 OR "key" ILIKE $2', [
    "127.10.%",
    "%unknown%",
  ]);
  await query(
    `DELETE FROM "AuditLog" WHERE COALESCE("metadata"::text,'') ILIKE $1
     OR COALESCE("metadata"::text,'') ILIKE $2
     OR COALESCE("entityId",'') ILIKE $3
     OR COALESCE("metadata"::text,'') ILIKE $4
     OR COALESCE("ipAddress",'') LIKE '127.10.%'`,
    [`%${SLUG_PREFIX}%`, "%QA-E2E%", `%${SLUG_PREFIX}%`, `%${EMAIL_TOKEN}%`],
  );

  let state = null;
  try {
    state = JSON.parse(await readFile(STATE_FILE, "utf8"));
  } catch {
    // Sin estado previo: solo se borraron los datos QA.
  }
  if (state?.auditIds) {
    await query('DELETE FROM "AuditLog" WHERE NOT ("id" = ANY($1::text[]))', [
      state.auditIds,
    ]);
  }
  if (state?.rateLimitIds) {
    await query('DELETE FROM "RateLimitHit" WHERE NOT ("id" = ANY($1::text[]))', [
      state.rateLimitIds,
    ]);
  }
  await restore(state);
  await unlink(STATE_FILE).catch(() => {});
  console.log("QA clean: datos de prueba borrados y estado original restaurado");
}

/** Cada test arranca con contadores de login limpios (o se bloquearía el admin QA). */
async function resetLoginLimits() {
  await query('DELETE FROM "RateLimitHit" WHERE "bucket" IN ($1,$2)', [
    "login",
    "login-account",
  ]);
}

/** Fuerza una sesión vencida del admin QA para probar la recuperación del panel. */
async function expireSession() {
  const result = await query(
    'UPDATE "User" SET "sessionVersion"="sessionVersion"+1 WHERE "email"=$1 RETURNING "id"',
    [EMAIL_TOKEN],
  );
  if (!result.rows[0]) throw new Error("No existe el admin QA; corré prepare primero");
  console.log("Sesión QA expirada: sessionVersion incrementado");
}

async function inspect() {
  const tables = [
    "Category", "Product", "Combo", "Order", "User", "AuditLog", "RateLimitHit",
  ];
  for (const table of tables) {
    const result = await query(`SELECT count(*)::int AS n FROM "${table}"`);
    console.log(`${table}: ${result.rows[0].n}`);
  }
  const store = await query(
    'SELECT "maintenanceMode","deliveryEnabled","deliveryFee" FROM "StoreConfig" LIMIT 1',
  );
  console.log("StoreConfig:", JSON.stringify(store.rows[0] ?? null));
  const admin = await query(
    'SELECT "email","role","twoFactorEnabled","active" FROM "User" ORDER BY "createdAt" LIMIT 1',
  );
  console.log("Admin:", JSON.stringify(admin.rows[0] ?? null));
  const themes = await query(
    'SELECT "id","activeTheme","autoScheduleEnabled","updatedAt" FROM "ThemeConfig" ORDER BY "updatedAt" DESC',
  );
  console.log("ThemeConfig:", JSON.stringify(themes.rows));
}

const command = process.argv[2] ?? "inspect";
try {
  if (command === "prepare") await prepare();
  else if (command === "clean") await clean();
  else if (command === "expire-session") await expireSession();
  else if (command === "reset-login") await resetLoginLimits();
  else await inspect();
} finally {
  await pool.end();
}
