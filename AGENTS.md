<!-- BEGIN:nextjs-agent-rules -->

## This is NOT the Next.js you know

This version has breaking changes — APIs, conventions, and file structure may all differ from your training data. Read the relevant guide in `node_modules/next/dist/docs/` (resolved from this file's directory; in monorepos the `next` package may not be visible from the repo root) before writing any code. Heed deprecation notices.

This block is written and re-added by `next dev` — verify at `node_modules/next/dist/server/lib/generate-agent-files.js`. Removing it from a diff only re-creates the uncommitted change; committing it with your work keeps the tree clean.

<!-- END:nextjs-agent-rules -->

## Setup y verificación

- Node 22 (CI y Docker). En un clon nuevo creá `.env` desde `.env.example` **antes** de `npm install`/`npm ci`: `postinstall` corre `prisma generate` y `prisma.config.ts` lanza si falta `DATABASE_URL`. El build también la necesita (CI/Docker usan una ficticia).
- Secuencia local: `npm install` → `npm run db:deploy` (o `db:migrate` en dev) → `npm run db:seed` → `npm run dev`.
- `.env.example` trae placeholders; `getServerEnv()` los rechaza en runtime y `getSeedEnv()` exige además `WHATSAPP_NUMBER`, `ADMIN_EMAIL` y `ADMIN_PASSWORD`.
- El cliente Prisma se genera en `src/generated/prisma` (gitignorado) y se importa como `@/generated/prisma/client`. En la app usá `prisma` desde `@/lib/prisma` (reintenta fallos transitorios; no instancies `PrismaClient`). Tras tocar el schema: `npm run db:generate` + migración.
- CI (`npm run verify`): lint → `next typegen && tsc --noEmit` → Vitest → build → audit. No uses `tsc` suelto: sin `next typegen` faltan tipos de rutas.
- Test puntual: `npx vitest run tests/unit/<archivo>.test.ts` (o `-t "nombre"`). Vitest solo recolecta `tests/unit/**/*.test.ts`: un `.spec.ts` ahí no corre. `tests/unit/setup.ts` inyecta env ficticio y no hay DB.
- E2E puntual: `npm run build && npx playwright test tests/e2e/<archivo>.spec.ts --project=desktop` (o `--project=mobile-390`). Necesita PostgreSQL y R2 reales; CI no los corre.
- `npm run start:prod` es `node server.js`: sirve desde `.next/standalone` o dentro de la imagen Docker, no desde la raíz del repo.

## E2E: no obvias

- Playwright sirve `.next/standalone/server.js` en `:3005` (`E2E_PORT`) vía `scripts/e2e-server.mjs`, que copia `public/` y `.next/static` al standalone. Nunca uses `next dev`: comparte `.next` con el build.
- `global-setup` corre `node scripts/e2e-db.mjs prepare` (admin efímero `qa-e2e-2026@invalid.test`); `global-teardown` restaura `StoreConfig`/`ThemeConfig` y borra datos `QA-*` y uploads. Sin paralelismo (`workers: 1`).
- Importá `test`/`expect` desde `tests/e2e/fixtures.ts`, no desde `@playwright/test`: inyecta IP sintética por test, resetea el rate limit de login y falla ante `pageerror`, `console.error` y HTTP ≥500 (filtra 400/401/403/429 esperados). `mobile-390` solo corre `public-store.spec.ts`.

## Invariantes de código

- Precios en centavos ARS (`Int`). `POST /api/orders` recibe solo IDs/cantidades: recalcula totales y descuenta stock (combos incluidos) dentro de `$transaction`. Nunca confiar en precios del cliente.
- Zod `.strict()` en endpoints; honeypot `website` (login) y `company` (pedidos); rate limit con UPSERT atómico en `RateLimitHit` y falla cerrado en producción si la DB falla.
- Doble guardia: en Next 16 `src/proxy.ts` (no `middleware.ts`) pone el nonce CSP y protege `/admin`, `/api/admin`; además cada handler llama `authorize()`. Para endpoints admin nuevos usá `requireAdmin()`/`readAdminJson()` de `src/lib/admin-api.ts` y auditá con `auditAdmin()`. `/admin/usuarios` y `/api/admin/users` son solo `ADMIN`.
- La CSP se arma a mano en `src/proxy.ts` (`connect-src 'self'`, allowlist de imágenes): un origen externo nuevo (API, fuente, imagen) hay que agregarlo ahí y, para `next/image`, en `next.config.ts`.
- Códigos de barras: únicos, normalizados sin espacios/guiones y limitados a EAN-8/UPC-A/EAN-13 (`src/lib/barcode.ts`). El import CSV hace upsert por `barcode` (`src/lib/product-import.ts`); la consulta a Open Food Facts es opcional y nunca debe bloquear el alta.
- IP del cliente solo desde headers si `TRUST_CLOUDFLARE`/`TRUST_PROXY` están activos; si no, `unknown` (bucket compartido).
- Uploads: en producción sin las cinco `R2_*` responde `503`; en desarrollo cae a `public/uploads` (gitignorado). `R2_PUBLIC_URL` y `NEXT_PUBLIC_R2_PUBLIC_URL` deben tener el mismo host (se allowlistea al compilar en `next.config.ts`).

## Datos y deploy

- No hay registro público: el único admin lo crea `npm run db:seed`. El seed hace upsert de catálogo/config, reescribe la contraseña e incrementa `sessionVersion` (revoca sesiones); no lo corras sobre datos reales sin decisión explícita. No inventar razón social, CUIT ni WhatsApp: se cargan en `/admin/configuracion`.
- `npm run deploy:check` es preflight de solo lectura (variables, R2, DB, admin y datos pendientes). `/api/health` hace `SELECT 1` (200/503) y está fuera del proxy de auth.
- `output: "standalone"`: el Dockerfile copia `server.js`, `.next`, `public` y corre como usuario no-root. En `docker compose`, `migrate` corre antes que la app y el seed nunca es automático. `db:migrate` es interactivo (dev) y `db:deploy` es para producción.
