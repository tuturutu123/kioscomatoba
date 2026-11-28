/**
 * Preflight de publicación: valida variables, conecta a PostgreSQL y avisa qué
 * datos de negocio faltan completar en /admin/configuracion.
 * Nunca imprime secretos y nunca modifica la base.
 *
 *   npm run deploy:check
 */
import "dotenv/config";
import pg from "pg";

const failures = [];
const warnings = [];
const passed = [];

const fail = (message) => failures.push(message);
const warn = (message) => warnings.push(message);
const ok = (message) => passed.push(message);
const present = (value) => Boolean(value && String(value).trim());

const databaseUrl = process.env.DATABASE_URL ?? "";
if (!/^postgres(ql)?:\/\//.test(databaseUrl)) {
  fail("DATABASE_URL debe ser una URL postgres:// o postgresql:// real");
} else {
  ok("DATABASE_URL con esquema PostgreSQL");
}

const authSecret = process.env.AUTH_SECRET ?? "";
if (authSecret.length < 32) fail("AUTH_SECRET debe tener al menos 32 caracteres");
else ok("AUTH_SECRET con longitud suficiente");

let r2CredentialsComplete = true;
for (const key of [
  "R2_ACCOUNT_ID",
  "R2_BUCKET_NAME",
  "R2_ACCESS_KEY_ID",
  "R2_SECRET_ACCESS_KEY",
]) {
  if (!present(process.env[key])) {
    fail(`Falta ${key} (Cloudflare R2)`);
    r2CredentialsComplete = false;
  }
}
if (r2CredentialsComplete) ok("Credenciales R2 presentes");

function httpsUrl(value) {
  try {
    const url = new URL(value ?? "");
    return url.protocol === "https:" ? url : null;
  } catch {
    return null;
  }
}

const r2Url = httpsUrl(process.env.R2_PUBLIC_URL);
const publicR2Url = httpsUrl(process.env.NEXT_PUBLIC_R2_PUBLIC_URL);
if (!r2Url) fail("R2_PUBLIC_URL debe ser HTTPS");
if (!publicR2Url) fail("NEXT_PUBLIC_R2_PUBLIC_URL debe ser HTTPS");
if (r2Url && publicR2Url && r2Url.host !== publicR2Url.host) {
  fail("R2_PUBLIC_URL y NEXT_PUBLIC_R2_PUBLIC_URL apuntan a hosts distintos");
}
if (r2Url && publicR2Url && r2Url.host === publicR2Url.host) {
  ok(`Origen público de imágenes: ${r2Url.host}`);
}

const siteUrl = process.env.NEXT_PUBLIC_SITE_URL;
if (!present(siteUrl)) {
  warn("NEXT_PUBLIC_SITE_URL no definido: canonical/OG usarán localhost");
} else if (!httpsUrl(siteUrl) && !siteUrl.startsWith("http://localhost")) {
  fail("NEXT_PUBLIC_SITE_URL debe usar HTTPS (o http://localhost en desarrollo)");
}

const whatsapp = process.env.WHATSAPP_NUMBER ?? "";
if (!/^\d{8,15}$/.test(whatsapp)) fail("WHATSAPP_NUMBER debe tener entre 8 y 15 dígitos");
if (process.env.TRUST_CLOUDFLARE !== "1" && process.env.TRUST_PROXY !== "1") {
  warn("Sin TRUST_CLOUDFLARE/TRUST_PROXY: la auditoría registrará IP 'unknown'");
}

let pool;
try {
  pool = new pg.Pool({ connectionString: databaseUrl, connectionTimeoutMillis: 8_000 });

  const [{ rows: storeRows }, { rows: productRows }, { rows: adminRows }] = await Promise.all([
    pool.query('SELECT * FROM "StoreConfig" ORDER BY "id" LIMIT 1'),
    pool.query('SELECT COUNT(*)::int AS total FROM "Product" WHERE "isActive" = true'),
    pool.query('SELECT COUNT(*)::int AS total FROM "User" WHERE "role" = \'ADMIN\' AND "active" = true'),
  ]);

  const store = storeRows[0];
  if (!store) warn('Sin fila en StoreConfig: completá /admin/configuracion');
  else {
    const pending = [];
    if (!present(store.legalName)) pending.push("razón social");
    if (!present(store.cuit)) pending.push("CUIT");
    if (!present(store.supportEmail)) pending.push("email de atención");
    if (!present(store.deliveryHours)) pending.push("horarios de delivery");
    if (!present(store.transferAlias)) pending.push("alias de transferencia");
    if (!present(store.whatsappNumber)) pending.push("WhatsApp");
    if (!present(store.instagramUrl)) pending.push("Instagram");
    if (!present(store.commercialEmail)) pending.push("Gmail comercial");
    if (!present(store.googleReviewUrl)) pending.push("link de reseñas de Google Maps");
    if (pending.length) {
      warn(`Datos de negocio pendientes en /admin/configuracion: ${pending.join(", ")}`);
    } else {
      ok("Datos de negocio completos en StoreConfig");
    }
    if (
      present(store.whatsappNumber) &&
      store.whatsappNumber.replace(/\D/g, "") !== whatsapp
    ) {
      warn("WHATSAPP_NUMBER y StoreConfig.whatsappNumber difieren");
    }
  }

  if (Number(productRows[0]?.total ?? 0) === 0) {
    warn('Catálogo vacío: ejecutá npm run db:seed UNA sola vez antes de publicar');
  } else {
    ok(`${productRows[0].total} productos activos`);
  }

  if (Number(adminRows[0]?.total ?? 0) === 0) {
    fail('No hay usuario ADMIN activo: ejecutá npm run db:seed con ADMIN_EMAIL/ADMIN_PASSWORD');
  } else {
    ok("Usuario ADMIN activo");
  }
} catch (error) {
  fail(`No se pudo consultar PostgreSQL: ${error?.message ?? error}`);
} finally {
  await pool?.end();
}

for (const message of passed) console.log(`✅ ${message}`);
for (const message of warnings) console.log(`⚠️  ${message}`);
for (const message of failures) console.log(`❌ ${message}`);
console.log(
  `\nResultado: ${passed.length} OK · ${warnings.length} advertencia(s) · ${failures.length} bloqueante(s)`,
);

if (failures.length) process.exitCode = 1;
