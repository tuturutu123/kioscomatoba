# Kiosco Matoba 24HS

Catálogo web + panel administrativo para el kiosco de **Bv. Sarmiento 1898 (esquina Ituzaingó), Villa María, Córdoba (X5900)** — prefijo `353`.

La especificación completa está en [`SPEC.md`](./SPEC.md). El texto listo para enviarle a Mirna está en [`PROPUESTA_MIRNA.md`](./PROPUESTA_MIRNA.md). El resumen para presupuesto, dominio, servidores, costos de deploy y marco legal está en [`RESUMEN_Y_COSTOS.md`](./RESUMEN_Y_COSTOS.md).

## Estado

- [x] **Fase 1 — Base y seguridad:** Prisma 7 + PostgreSQL, seed realista, headers de seguridad, CSP con nonce, login con cookies HttpOnly, rate limiting atómico en PostgreSQL, bloqueo por intentos fallidos, 2FA TOTP opcional, revocación de sesiones y `AuditLog`.
- [x] **Fase 2 — Tienda pública:** tema nocturno permanente con variables CSS y schedules desactivados; home, catálogo con buscador/filtros, combos, carrito persistido, checkout dentro del drawer y `POST /api/orders` transaccional (stock atómico, `MTB-XXXX`, link `wa.me`).
- [x] **Fase 3 — Panel administrativo:** dashboard con KPIs, ABM de productos/categorías/combos, edición inline de precio y stock, aumentos masivos con previsualización, pedidos (con devolución de stock al cancelar), festividades, configuración, auditoría, usuarios y carga de imágenes validada.
- [x] **Fase 4 — Cierre de producción:** validación de entorno, uploads en Vercel Blob, service worker sin caché privada, páginas de error/SEO, `theme-color` por festividad, guard estricto de `/admin/usuarios` y QA HTTP sobre datos reales.
- [x] **Fase 5 — Marco legal:** contratos de adhesión, privacidad, cookies, botón de arrepentimiento y aviso de uso de IA publicados y enlazados desde el footer, el hero y el checkout; datos del proveedor editables en `/admin/configuracion`.
- [ ] **Pendiente para el deploy:** reemplazar los valores de desarrollo por los datos reales de Mirna (razón social, CUIT, email de atención, WhatsApp, alias, delivery, catálogo final) y aprovisionar PostgreSQL administrada + `BLOB_READ_WRITE_TOKEN` + dominio.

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
| `DATABASE_URL` | URL de PostgreSQL (usar pooler en serverless) |
| `DATABASE_POOL_MAX` | Conexiones por instancia; default `3` |
| `AUTH_SECRET` | Firma JWT y cifrado 2FA; mínimo 32 caracteres, generarlo aleatorio |
| `ADMIN_EMAIL` / `ADMIN_PASSWORD` / `ADMIN_NAME` | Admin inicial creado por el seed |
| `RATE_LIMIT_STORE` | `db` (recomendado) o `memory` (solo Node/Docker persistente) |
| `WHATSAPP_NUMBER` | Número que recibe los pedidos (`549353…`) |
| `STORE_ADDRESS` / `STORE_MAPS_URL` | Dirección y mapa reales |
| `TRANSFER_ALIAS` / `DELIVERY_FEE_CENTS` / `DELIVERY_HOURS` | Datos del checkout y horarios informados |
| `LEGAL_NAME` / `LEGAL_CUIT` / `SUPPORT_EMAIL` | Razón social, CUIT (11 dígitos) y correo de atención; también editables en `/admin/configuracion` |
| `BLOB_READ_WRITE_TOKEN` | Obligatorio en producción para subir imágenes |
| `NEXT_PUBLIC_SITE_URL` | Dominio público para canonical, sitemap, robots y Open Graph |

## Comandos útiles

| Comando | Uso |
| --- | --- |
| `npm run typecheck` | `next typegen && tsc --noEmit` |
| `npm run lint` | ESLint (config plana de Next 16) |
| `npm run build` | Build de producción |
| `npm run db:generate` | Regenerar Prisma Client tras cambiar el schema |
| `npm run db:migrate` | Migración de desarrollo interactiva |
| `npm run db:deploy` | Aplicar migraciones en producción |
| `npm run db:studio` | Explorar la base de datos |
| `npm audit --audit-level=high` | Auditoría de dependencias |

> Si el PostgreSQL embebido de desarrollo corta conexiones (`P1017` / `Server has closed the connection`), `src/lib/prisma.ts` reintenta y recrea el pool. Para reiniciar el servicio: `npx prisma dev stop matoba` y luego `npx prisma dev --detach --name matoba` (los datos se conservan; si se usa `rm`, correr `npm run db:seed`).

## Seguridad implementada

- Sesión JWT HS256 en cookie `HttpOnly` + `Secure` (producción) + `SameSite=Lax`; contraseñas con bcrypt coste 12.
- `sessionVersion` en `User`: cambiar rol/contraseña/estado o activar 2FA revoca las sesiones existentes, incluido `/api/auth/session` (consulta DB, no solo el JWT).
- `src/proxy.ts` protege `/admin/*` (incluido `/admin/usuarios`) y `/api/admin/*`; cada handler vuelve a validar sesión y rol contra PostgreSQL. La página y el API de usuarios exigen rol `ADMIN`.
- Zod `.strict()` en todos los endpoints; honeypot en login y pedidos; rate limit 5/15 min por IP+email **y por cuenta** en login (segundo bucket evita evasión rotando `X-Forwarded-For`) y 10/10 min por IP en pedidos, con UPSERT atómico en `RateLimitHit`. En producción falla cerrado si la DB no responde.
- Los fallos de-password y de TOTP cuentan para el bloqueo de 15 min tras 5 intentos.
- 2FA TOTP opcional con el secreto cifrado AES-256-GCM en la DB.
- CSP con nonce por request, HSTS en producción, `X-Frame-Options: DENY`, `nosniff`, `Referrer-Policy`, `Permissions-Policy`, `Cache-Control: no-store` para `/admin/*` y `must-revalidate` para `/sw.js`.
- Auditoría de login, bloqueos, cambios de stock/precio, aumentos masivos, configuración y 2FA en `AuditLog`.
- Imágenes remotas: allowlist HTTPS en componentes y validación de `imageUrl` en el panel. Las subidas se validan por MIME + magic bytes (JPG/PNG/WebP, ≤2 MB), se guardan con nombre UUID y se rechazan SVG/HTML.

> En producción los uploads usan Vercel Blob (`put()`), porque el filesystem es de solo lectura. Sin `BLOB_READ_WRITE_TOKEN`, el endpoint responde `503`; el fallback a `public/uploads` existe solo en desarrollo y está ignorado por Git.

> Los precios se guardan en **centavos ARS** (`Int`). El servidor recalcula siempre los totales y descuenta/reintegra stock dentro de transacciones; el navegador nunca envía precios de confianza.

## Service worker y SEO

- El service worker solo se registra en rutas públicas, ignora `/admin`, `/api` y `_next`, no cachea respuestas `private`/`no-store` y sirve `offline.html` cuando no hay red.
- `robots.ts`, `sitemap.ts`, `manifest.ts`, `opengraph-image`, `icon.svg`, metadata completa y `theme-color` dinámico por festividad.
- Páginas `error.tsx`, `global-error.tsx` y `not-found.tsx` para fallos y rutas inexistentes.

## Documentos legales

- `/terminos` (contratos de adhesión, Ley 24.240 y Res. 270/2020), `/privacidad` (Ley 25.326), `/cookies`, `/arrepentimiento` (Disposición 954/2025) y `/ia` (transparencia por uso de IA). Todos tienen botón de guardar/imprimir, están en el sitemap y se enlazan desde el footer; el botón de arrepentimiento también está en el hero.
- El checkout exige aceptación expresa de términos y privacidad (`acceptedTerms: true`), validada en servidor.
- **Antes de publicar:** completar razón social, CUIT y email de atención en `/admin/configuracion`, inscribir la base de datos en la AAIP y validar los textos con abogado/contador. El marco implementado reduce riesgos pero no reemplaza esa revisión.
