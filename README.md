# Kiosco Matoba 24HS

Catálogo web + panel administrativo para el kiosco de **Bv. Sarmiento 1898 (esquina Ituzaingó), Villa María, Córdoba (X5900)** — prefijo `353`.

La especificación completa está en [`SPEC.md`](./SPEC.md). El texto listo para enviarle a Mirna está en [`PROPUESTA_MIRNA.md`](./PROPUESTA_MIRNA.md). El resumen para presupuesto, dominio, servidores, costos de deploy y marco legal está en [`RESUMEN_Y_COSTOS.md`](./RESUMEN_Y_COSTOS.md).

## Estado

- [x] **Fase 1 — Base y seguridad:** Prisma 7 + PostgreSQL, seed realista, headers de seguridad, CSP con nonce, login con cookies HttpOnly, rate limiting atómico en PostgreSQL, bloqueo por intentos fallidos, 2FA TOTP opcional, revocación de sesiones y `AuditLog`.
- [x] **Fase 2 — Tienda pública:** tema nocturno permanente con variables CSS y schedules desactivados; home, catálogo con buscador/filtros, combos, carrito persistido, checkout dentro del drawer y `POST /api/orders` transaccional (stock atómico, `MTB-XXXX`, link `wa.me`).
- [x] **Fase 3 — Panel administrativo:** dashboard con KPIs, ABM de productos/categorías/combos, edición inline de precio y stock, aumentos masivos con previsualización, pedidos (con devolución de stock al cancelar), festividades, configuración, auditoría, usuarios y carga de imágenes validada. Incluye códigos de barras EAN-8/UPC-A/EAN-13 con escáner USB o cámara e importación CSV del sistema de gestión (Stop).
- [x] **Fase 4 — Cierre de producción:** validación de entorno, uploads en Cloudflare R2, service worker sin caché privada, páginas de error/SEO, `theme-color` por festividad, guard estricto de `/admin/usuarios` y QA HTTP sobre datos reales.
- [x] **Fase 5 — Marco legal:** contratos de adhesión, privacidad, cookies, botón de arrepentimiento y aviso de uso de IA publicados y enlazados desde el footer, el hero y el checkout; datos del proveedor editables en `/admin/configuracion`.
- [x] **Fase 6 — Deploy portable:** `output: "standalone"`, Dockerfile multi-stage no-root con `PORT` dinámico, `docker-compose.yml` con PostgreSQL y migraciones one-shot, healthcheck `/api/health`, IP real detrás de Cloudflare y allowlist de imágenes R2.
- [x] **Fase 7 — QA y cierre:** 56 tests unitarios (Vitest) + 22 E2E (Playwright) contra el build `standalone`, limpieza determinista y `npm run deploy:check` como preflight.
- [ ] **Pendiente para el deploy (datos, no código):** completar en `/admin/configuracion` la razón social, CUIT, email de atención, WhatsApp, alias, horarios/costo de delivery y catálogo final con precios reales; aprovisionar PostgreSQL + Cloudflare R2 + dominio en Railway o VPS. `npm run deploy:check` lista lo que falta sin inventar valores.

## Puesta en marcha

```bash
npm install                       # genera Prisma Client automáticamente
cp .env.example .env              # completar DATABASE_URL, AUTH_SECRET y ADMIN_*
npm run db:deploy                 # aplicar migraciones (o npm run db:migrate en desarrollo)
npm run db:seed                   # productos, combos, configs y admin inicial
npm run dev
```

- Tienda: http://localhost:3000
- Panel: http://localhost:3000/admin (el admin se crea **solo** con `npm run db:seed`; no hay registro público)
- `npm run db:seed` valida el entorno antes de escribir y actualiza la contraseña del admin + `sessionVersion`, por lo que invalida sesiones anteriores.

### Variables de entorno

`src/lib/env.ts` valida el entorno del servidor de forma diferida (`getServerEnv()`). Rechaza `AUTH_SECRET` corto o con valores de ejemplo y exige `DATABASE_URL` PostgreSQL. `getSeedEnv()` exige además `WHATSAPP_NUMBER`, `ADMIN_EMAIL` y `ADMIN_PASSWORD`.

| Variable | Uso |
| --- | --- |
| `DATABASE_URL` | URL de PostgreSQL; `DATABASE_POOL_MAX` limita conexiones por instancia (default `3`) |
| `POSTGRES_USER` / `POSTGRES_PASSWORD` / `POSTGRES_DB` / `APP_PORT` | Solo para el `docker-compose.yml` de referencia |
| `AUTH_SECRET` | Firma JWT y cifrado 2FA; mínimo 32 caracteres, generarlo aleatorio |
| `ADMIN_EMAIL` / `ADMIN_PASSWORD` / `ADMIN_NAME` | Admin inicial creado por el seed |
| `RATE_LIMIT_STORE` | `db` (recomendado) o `memory` (una sola instancia persistente) |
| `TRUST_CLOUDFLARE` / `TRUST_PROXY` | `1` para usar `cf-connecting-ip` / `x-forwarded-for` como IP real; sin ellos se usa `unknown` (falla cerrado) |
| `R2_ACCOUNT_ID` / `R2_ACCESS_KEY_ID` / `R2_SECRET_ACCESS_KEY` / `R2_BUCKET_NAME` / `R2_PUBLIC_URL` | Cloudflare R2; **obligatorias en producción** para subir imágenes |
| `NEXT_PUBLIC_R2_PUBLIC_URL` | Mismo valor que `R2_PUBLIC_URL`; lo necesita el carrito en el navegador |
| `WHATSAPP_NUMBER` | Número que recibe los pedidos (`549353…`) |
| `STORE_ADDRESS` / `STORE_MAPS_URL` | Dirección y mapa reales |
| `INSTAGRAM_URL` / `COMMERCIAL_EMAIL` / `GOOGLE_REVIEW_URL` | Enlaces del pie (Instagram, Gmail comercial, Maps) y CTA de reseña 5 estrellas tras la compra; también editables en `/admin/configuracion` |
| `TRANSFER_ALIAS` / `DELIVERY_FEE_CENTS` / `DELIVERY_HOURS` | Datos del checkout y horarios informados |
| `LEGAL_NAME` / `LEGAL_CUIT` / `SUPPORT_EMAIL` | Razón social, CUIT (11 dígitos) y correo de atención; también editables en `/admin/configuracion` |
| `NEXT_PUBLIC_SITE_URL` | Dominio público para canonical, sitemap, robots y Open Graph |

Los enlaces de contacto se cargan en `/admin/configuracion` → **Redes, contacto y reseñas** (no se inventan valores). Con `GOOGLE_REVIEW_URL` cargado, el checkout ofrece "Puntuanos 5 estrellas" al confirmar y `/admin/pedidos` tiene un botón **Pedir reseña** que abre WhatsApp con el mensaje prearmado para el cliente. El envío automático sin intervención requeriría WhatsApp Business API; acá queda como enlace `wa.me`, igual que el resto del flujo.

## Códigos de barras e importación CSV

En `/admin/productos`:

- **Escanear código de barras** abre un buscador con dos modos: el lector USB queda enfocado y busca al presionar `Enter`, o se usa la cámara trasera del celular (`facingMode: environment`) con `@zxing/browser`. Si el código ya existe abre la edición rápida; si no, abre el alta con el código precargado y, cuando hay internet, sugiere nombre/marca desde Open Food Facts (timeout 2,5 s, nunca bloquea el alta).
- **Importar CSV (Stop)** acepta archivos `.csv` con separador `;` o `,` en UTF-8 o Latin-1. Reconoce columnas flexibles (`codigo`/`barcode`/`ean`, `nombre`/`descripcion`, `precio`/`precio_venta`, `categoria`/`rubro`, `stock`). Si el código existe actualiza precio y stock; si no, crea el producto en la categoría indicada o en **General**. Devuelve el resumen `{ created, updated, skipped, errors }`.
- Los códigos se normalizan (sin espacios ni guiones), son únicos y se validan como EAN-8, UPC-A (12) o EAN-13; un código repetido responde `409` con el nombre del producto que ya lo usa. El buscador del panel también filtra por código.

## Deploy portable (Railway / Coolify / Dokploy)

El `Dockerfile` compila con Node 22 Alpine y genera `output: "standalone"`. Corre como usuario `nextjs` (no-root), escucha en `HOSTNAME=0.0.0.0` y respeta el `PORT` que inyecta la plataforma. El healthcheck del contenedor usa `/api/health`.

```bash
docker build -t kioscomatoba .
docker run --rm -p 3000:3000 --env-file .env kioscomatoba        # local
docker compose up -d --build                                     # VPS (DB + migrate + app)
npm run db:deploy                                                # migraciones ( Railway: railway run npm run db:deploy )
npm run db:seed                                                  # SOLO una vez: catálogo, config y admin inicial
npm run start:prod                                               # sirve .next/standalone/server.js
```

En VPS, `docker compose up -d --build` levanta PostgreSQL 16 con volumen persistente, ejecuta las migraciones en un servicio `migrate` one-shot y recién después arranca la app. El seed **nunca** corre automáticamente.

`GET /api/health` consulta `SELECT 1` en PostgreSQL: devuelve `200` con `{"status":"ok","database":"up"}` o `503` si la DB no responde. Está fuera del proxy de autenticación y envía `Cache-Control: no-store`.

Los pasos completos de DNS en Cloudflare, variables obligatorias y creación del admin están en [`RESUMEN_Y_COSTOS.md`](./RESUMEN_Y_COSTOS.md#5-paso-a-paso-para-publicar).

## Comandos útiles

| Comando | Uso |
| --- | --- |
| `npm run verify` | Lint + tipos + 56 tests unitarios + build + auditoría en un solo comando (lo que corre CI) |
| `npm run typecheck` | `next typegen && tsc --noEmit` |
| `npm run lint` | ESLint (config plana de Next 16) |
| `npm run build` | Build de producción |
| `npm test` | 56 tests unitarios (Vitest, lógica pura y regresiones de seguridad) |
| `npm run test:e2e` | 22 tests E2E (Playwright) contra `.next/standalone`, desktop + móvil 390×844 |
| `npm run deploy:check` | Preflight: variables, R2, DB, admin y datos de negocio pendientes |
| `npm run db:generate` | Regenerar Prisma Client tras cambiar el schema |
| `npm run db:migrate` | Migración de desarrollo interactiva |
| `npm run db:deploy` | Aplicar migraciones en producción |
| `npm run db:seed` | Crear/actualizar catálogo, configuración y admin (solo una vez) |
| `npm run start:prod` | Servir el build `standalone` (`node server.js`) |
| `npm run db:studio` | Explorar la base de datos |
| `npm audit --audit-level=high` | Auditoría de dependencias |

### QA

- **CI:** `.github/workflows/ci.yml` corre `npm run verify` en cada push/PR a `main` con Node 22 y una `DATABASE_URL` ficticia solo para generar Prisma y compilar. El E2E queda manual porque necesita DB y R2 reales.
- **Unitario:** `npm test` (Vitest, entorno Node, sin DB). Cubre importes, URLs permitidas, IP detrás de proxy, esquemas Zod, normalización de códigos de barras, parser/upsert del CSV, sesiones/cifrado/2FA/rate limit, resolución de tema y textos legales.
- **E2E:** `npm run build && npm run test:e2e`. La suite usa `scripts/e2e-server.mjs` para servir `.next/standalone/server.js` en el puerto 3005 (nunca `next dev`), inyecta IPs sintéticas por test y falla ante `pageerror`, `console.error`, HTTP ≥ 500 u overflow horizontal en móvil. `global-teardown` restaura DB, tema y `public/uploads`.
- **Estabilidad visual:** las tarjetas usan un fade-in de opacidad único (sin `animation-timeline: view()` ni transforms animados) para que el hover no pelee con la animación y ninguna tarjeta quede invisible al scrollear rápido o volver atrás. Se eliminaron `content-visibility` y el halo estático heredado del cursor.

> Si el PostgreSQL embebido de desarrollo corta conexiones (`P1017` / `Server has closed the connection`), `src/lib/prisma.ts` reintenta y recrea el pool. Para reiniciar el servicio: `npx prisma dev stop matoba` y luego `npx prisma dev --detach --name matoba` (los datos se conservan; si se usa `rm`, correr `npm run db:seed`).

## Seguridad implementada

- Sesión JWT HS256 en cookie `HttpOnly` + `Secure` (producción) + `SameSite=Lax`; contraseñas con bcrypt coste 12.
- `sessionVersion` en `User`: cambiar rol/contraseña/estado o activar 2FA revoca las sesiones existentes, incluido `/api/auth/session` (consulta DB, no solo el JWT).
- `src/proxy.ts` protege `/admin/*` (incluido `/admin/usuarios`) y `/api/admin/*`; cada handler vuelve a validar sesión y rol contra PostgreSQL. La página y el API de usuarios exigen rol `ADMIN`.
- Zod `.strict()` en todos los endpoints; honeypot en login y pedidos; rate limit 5/15 min por IP+email **y por cuenta** en login (segundo bucket evita evasión rotando `X-Forwarded-For`) y 10/10 min por IP en pedidos, con UPSERT atómico en `RateLimitHit`. En producción falla cerrado si la DB no responde.
- Los fallos de-password y de TOTP cuentan para el bloqueo de 15 min tras 5 intentos.
- 2FA TOTP opcional con el secreto cifrado AES-256-GCM en la DB.
- CSP con nonce por request, HSTS en producción, `X-Frame-Options: DENY`, `nosniff`, `Referrer-Policy`, `Permissions-Policy` (cámara habilitada solo para el mismo origen, necesaria para el escáner; micrófono/geolocalización/pagos/USB bloqueados), `Cache-Control: no-store` para `/admin/*` y `must-revalidate` para `/sw.js`.
- Auditoría de login, bloqueos, cambios de stock/precio, aumentos masivos, configuración y 2FA en `AuditLog`.
- Imágenes remotas: allowlist HTTPS en componentes y validación de `imageUrl` en el panel. Las subidas se validan por MIME + magic bytes (JPG/PNG/WebP, ≤2 MB), se guardan con nombre UUID en Cloudflare R2 y se rechazan SVG/HTML.
- La IP del cliente se toma de `cf-connecting-ip` o `x-forwarded-for` solo cuando el operador activa `TRUST_CLOUDFLARE` / `TRUST_PROXY`; se valida que sea una IP real para evitar spoofing trivial.

> En producción los uploads usan `@aws-sdk/client-s3` contra Cloudflare R2 (`endpoint https://<account>.r2.cloudflarestorage.com`, `region auto`). Sin las cinco variables `R2_*`, el endpoint responde `503`; el fallback a `public/uploads` existe solo en desarrollo y está ignorado por Git.

> Los precios se guardan en **centavos ARS** (`Int`). El servidor recalcula siempre los totales y descuenta/reintegra stock dentro de transacciones; el navegador nunca envía precios de confianza.

## Service worker y SEO

- El service worker solo se registra en rutas públicas, ignora `/admin`, `/api` y `_next`, no cachea respuestas `private`/`no-store` y sirve `offline.html` cuando no hay red.
- `robots.ts`, `sitemap.ts`, `manifest.ts`, `opengraph-image`, `icon.svg`, metadata completa y `theme-color` dinámico por festividad.
- Páginas `error.tsx`, `global-error.tsx` y `not-found.tsx` para fallos y rutas inexistentes.

## Documentos legales

- `/terminos` (contratos de adhesión, Ley 24.240 y Res. 270/2020), `/privacidad` (Ley 25.326), `/cookies`, `/arrepentimiento` (Disposición 954/2025) y `/ia` (transparencia por uso de IA). Todos tienen botón de guardar/imprimir, están en el sitemap y se enlazan desde el footer; el botón de arrepentimiento también está en el hero.
- El checkout exige aceptación expresa de términos y privacidad (`acceptedTerms: true`), validada en servidor.
- **Antes de publicar:** completar razón social, CUIT y email de atención en `/admin/configuracion`, inscribir la base de datos en la AAIP y validar los textos con abogado/contador. El marco implementado reduce riesgos pero no reemplaza esa revisión.
