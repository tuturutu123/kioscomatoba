<!-- BEGIN:nextjs-agent-rules -->

## This is NOT the Next.js you know

This version has breaking changes — APIs, conventions, and file structure may all differ from your training data. Read the relevant guide in `node_modules/next/dist/docs/` (resolved from this file's directory; in monorepos the `next` package may not be visible from the repo root) before writing any code. Heed deprecation notices.

This block is written and re-added by `next dev` — verify at `node_modules/next/dist/server/lib/generate-agent-files.js`. Removing it from a diff only re-creates the uncommitted change; committing it with your work keeps the tree clean.

<!-- END:nextjs-agent-rules -->

## Setup y verificación

- `prisma.config.ts` lanza si falta `DATABASE_URL`, incluso para `generate`/build; CI y Dockerfile usan una URL ficticia. Copiar `.env.example` a `.env` con valores reales antes de cualquier comando Prisma.
- `npm ci` dispara `postinstall` → `prisma generate`. El cliente se genera en `src/generated/prisma` (gitignorado) y se importa como `@/generated/prisma/client`; tras tocar `prisma/schema.prisma`, correr `npm run db:generate`.
- CI (`npm run verify`): lint → `next typegen && tsc --noEmit` → Vitest → build → audit. No usar `tsc` suelto: sin `next typegen` faltan tipos de rutas.
- Test puntual: `npx vitest run tests/unit/<archivo>.test.ts` (o `-t "nombre"`). E2E puntual: `npm run build && npx playwright test tests/e2e/<archivo>.spec.ts --project=desktop` (o `--project=mobile-390`).
- CI no corre E2E: necesita PostgreSQL y R2 reales.

## E2E: no obvias

- Playwright sirve `.next/standalone/server.js` en `:3005` vía `scripts/e2e-server.mjs` (copia `public/` y `.next/static` al standalone). Nunca usar `next dev` para E2E: comparte `.next` con el build.
- `global-setup` crea datos QA con `node scripts/e2e-db.mjs prepare` (admin efímero `qa-e2e-2026@invalid.test`); `global-teardown` restaura `StoreConfig`/`ThemeConfig` y borra datos `QA-*` y uploads. Sin paralelismo (`workers: 1`).
- Las fixtures inyectan IP sintética por test (`cf-connecting-ip` + `x-forwarded-for`) y fallan ante `pageerror`, `console.error` y HTTP ≥500; filtran 400/401/403/429 esperados. `mobile-390` solo corre `public-store.spec.ts`.

## Invariantes de código

- Precios en centavos ARS (`Int`). `POST /api/orders` recibe solo IDs/cantidades: recalcula totales y descuenta stock (combos incluidos) dentro de `$transaction`. Nunca fiarse de precios del cliente.
- Zod `.strict()` en endpoints; honeypot en login/pedidos; rate limit con UPSERT atómico en `RateLimitHit` y falla cerrado en producción si la DB falla.
- Doble guardia: en Next 16 es `src/proxy.ts` (no `middleware.ts`) el que pone el nonce CSP y protege `/admin`, `/api/admin`; además `authorize()` en cada handler consulta DB (`active`, `role`, `sessionVersion`). `/admin/usuarios` y `/api/admin/users` son solo `ADMIN`.
- IP del cliente solo desde headers si `TRUST_CLOUDFLARE`/`TRUST_PROXY` están activos; si no, `unknown` (bucket compartido). Sin las cinco `R2_*`, el upload responde `503`; `R2_PUBLIC_URL` y `NEXT_PUBLIC_R2_PUBLIC_URL` deben tener el mismo host (se allowlistea al compilar en `next.config.ts`).
- `getServerEnv()` valida en forma diferida y rechaza valores de ejemplo: no dejar placeholders de `.env.example` en `.env`.

## Datos y deploy

- No hay registro público: el único admin lo crea `npm run db:seed`. El seed exige `getSeedEnv()`, reescribe la contraseña e incrementa `sessionVersion` (revoca sesiones); no ejecutarlo sobre datos reales sin decisión explícita. No inventar razón social, CUIT ni WhatsApp: se cargan en `/admin/configuracion`.
- `npm run deploy:check` es preflight de solo lectura (variables, R2, DB, admin y datos pendientes). `/api/health` hace `SELECT 1` (200/503) y está fuera del proxy de auth.
- `output: "standalone"`: `npm run start:prod` sirve `.next/standalone/server.js` respetando `PORT`. `db:migrate` es interactivo (dev) y `db:deploy` es para producción. En `docker compose`, el servicio `migrate` corre antes que la app y el seed nunca es automático.
