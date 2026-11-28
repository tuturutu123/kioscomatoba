# SPEC: Plataforma Web + Panel Admin — Kiosco Matoba 24HS

## 1. Contexto del negocio (datos reales — NO usar los mockups de Villa Mercedes)
- **Nombre:** Kiosco Matoba (24HS)
- **Dirección real:** Bv. Sarmiento 1898 (esquina Ituzaingó), Villa María, Córdoba, Argentina — CP X5900
- **Prefijo telefónico correcto:** `353` (los mockups de referencia decían `266` / Villa Mercedes: **ignorar**)
- **Instagram:** @kiosco.matoba
- **Responsable:** Mirna. Hoy toma pedidos por WhatsApp y necesita velocidad, no relleno administrativo.
- **Rubros:** Bebidas con/sin alcohol, packs de latas, combos de bebidas, snacks y golosinas, cigarrillos/otros, productos para el hogar.
- **Objetivo:** catálogo mobile-first rápido con carrito que genera pedidos en DB y los envía formateados a WhatsApp (delivery o retiro), administrado desde un panel seguro y operativo.

## 2. Stack técnico
- **Next.js 16** (App Router) + **TypeScript strict**. En Next 16 el archivo de intercepción se llama `proxy.ts` (antes `middleware.ts`).
- **Tailwind CSS v4** + CSS Custom Properties para temas en caliente.
- **Prisma ORM 7** + PostgreSQL mediante `@prisma/adapter-pg` (cliente generado en `src/generated/prisma`, configurado en `prisma.config.ts`).
- **Zod 4** para validación estricta (`.strict()`) en cliente y servidor.
- **Auth:** JWT HS256 (`jose`) en cookie `HttpOnly` + `bcryptjs` coste 12 + TOTP 2FA opcional (`otplib`), con cifrado AES-256-GCM del secreto 2FA.
- **Lucide React** para iconografía.
- **Imágenes:** Cloudflare R2 vía `@aws-sdk/client-s3` en producción (cinco variables `R2_*` obligatorias), fallback local solo en desarrollo; permite HTTPS de dominios autorizados en `imageUrl`.
- **Deploy:** Next.js `output: "standalone"` + Dockerfile multi-stage (Node 22 Alpine, no-root, `PORT` dinámico) para Railway o VPS con Coolify/Dokploy; PostgreSQL en contenedor o administrado; healthcheck `/api/health`.

## 3. Diseño e identidad visual
### Tema base `default` — Matoba Nocturno Neón
Estética urbana nocturna 24hs inspirada en los flyers reales del local, con paleta propia:
- Fondo hero/header: `#0B0A14` / `#131122`
- Acentos neón violeta/magenta: `#A855F7` / `#EC4899`
- Detalles ámbar/amarillo para ofertas: `#FACC15`
- Cuerpo de catálogo: alto contraste, precios muy legibles en celular.

### Motor de temas por festividades
`data-theme` en `<html>` + variables CSS: `--bg-hero`, `--accent-primary`, `--accent-secondary`, `--badge-promo`, `--banner-bg`, tipografía decorativa secundaria. `generateViewport()` ajusta el `theme-color` del navegador según el tema resuelto.

Temas: `default`, `navidad`, `ano_nuevo`, `halloween`, `san_valentin`, `mundial`, `dia_amigo`, `primavera`. Cada festividad cambia **sobre la base nocturna**, no la reemplaza por un diseño ajeno.

Decoraciones sutiles opcionales en CSS puro (nieve en Navidad, guirnaldas/bandera en Mundial) y filtro destacado "Combos de la fecha".

Activación **manual** o **programada** por rango `startsAt`/`endsAt` desde el panel; al vencer vuelve automáticamente al tema base. `autoScheduleEnabled` nace `false` y solo puede activarlo un admin. El panel valida que `endsAt > startsAt`.

## 4. Modelos de datos (Prisma)
Convención: **`price` y `compareAtPrice` se guardan en centavos ARS** (`Int`). El servidor los formatea al mostrarlos.

- **User**: id, name, email (unique), passwordHash, role `ADMIN|STAFF`, twoFactorEnabled, twoFactorSecret (cifrado), failedLoginAttempts, lockedUntil, active, sessionVersion (revoca tokens al cambiar), createdAt, updatedAt.
- **Category**: id, name, slug (unique), imageUrl?, sortOrder, active.
- **Product**: id, name, slug (unique), description?, price, compareAtPrice?, stock, imageUrl?, categoryId, isActive, isFeatured, isOffer, createdAt, updatedAt.
- **Combo**: id, name, slug (unique), description?, price, compareAtPrice?, imageUrl?, badgeText?, isActive, isFeatured, startsAt?, endsAt?, items → ComboItem.
- **ComboItem**: id, comboId, productId, quantity.
- **Order**: id, orderNumber (unique, `MTB-XXXX` derivado de UUID), customerName, customerPhone, deliveryType `DELIVERY|PICKUP`, address?, notes?, paymentMethod `EFECTIVO|TRANSFERENCIA`, subtotal, deliveryFee, total, status `PENDING|PREPARING|ON_THE_WAY|DELIVERED|CANCELLED`, createdAt, updatedAt.
- **OrderItem**: id, orderId, productId?, comboId?, titleSnapshot, unitPriceSnapshot, quantity (precios snapshot, nunca recalculables hacia atrás).
- **ThemeConfig**: id, activeTheme, autoScheduleEnabled, topBannerText?, schedules → ThemeSchedule[], updatedAt.
- **ThemeSchedule**: id, themeConfigId, themeKey, startsAt, endsAt, bannerText?, active.
- **StoreConfig**: id, whatsappNumber, address, mapsUrl?, deliveryFee, deliveryEnabled, deliveryHours?, transferAlias?, maintenanceMode, legalName?, cuit?, supportEmail?, updatedAt (datos legales visibles en las páginas públicas).
- **RateLimitHit**: id, bucket, key, count, expiresAt; `@@unique([bucket, key])` para UPSERT atómico.
- **AuditLog**: id, userId?, action, entity, entityId?, metadata (Json), ipAddress?, createdAt.

Índices en slug/email/orderNumber y en búsquedas frecuentes (categoría+activo, estado+fecha, auditoría por fecha).

## 5. Vistas y funcionalidades
### Tienda pública (`/`, `/catalogo`, `/combos`)
- Top bar dinámica según tema/festividad; navbar sticky con logo, links, WhatsApp y carrito con contador.
- Hero 24HS nocturno: badge "Abierto 24hs", CTAs "Ver Catálogo", "Combos de Bebidas", "Cómo llegar" (Google Maps con dirección real), barra de datos rápidos.
- Categorías con contador de productos activos; combos con precio anterior tachado, % de ahorro y vigencia.
- Destacados + catálogo con filtros por categoría, ofertas y orden por precio; badge "Sin stock"/"Más vendido"; selector `- 1 +`; botón deshabilitado sin stock.
- Carrito lateral persistido en `localStorage` (`useSyncExternalStore`), checkout dentro del mismo drawer y success sin cerrarlo: conserva el resumen y el link `wa.me`.
- Checkout envía **solo IDs y cantidades** a `POST /api/orders`; el servidor recalcula precios desde DB, guarda el pedido con `orderNumber` y devuelve el link `https://wa.me/...` con el detalle prolijo. Opciones: delivery/retiro, dirección, pago Efectivo/Transferencia, honeypot anti-bot. No se promete reserva de stock.
- Botón flotante de WhatsApp en rutas públicas y footer con mapa/ubicación reales.
- Acceso directo desde el primer acceso al **Botón de arrepentimiento** (`/arrepentimiento`) y, en el footer, a términos, privacidad, cookies y aviso de IA. Checkout con casilla de aceptación expresa de términos/privacidad validada en servidor.

### Panel administrativo (`/admin`)
- Login en `/admin/login`. **Sin registro público**: el admin inicial se crea solo desde `seed` con variables de entorno.
- Sidebar: Dashboard, Productos, Categorías, Combos/Promos, Pedidos, Festividades/Estilos, Configuración, Auditoría/Usuarios.
- Dashboard: KPIs (productos, activos, sin stock, en oferta, pedidos del día, tema activo).
- Productos: búsqueda, filtros, **edición inline de precio y stock**, toggles, modal ABM y **aumento masivo por categoría con previsualización** (comparten la misma regla de cálculo).
- Combos: ABM con productos incluidos y vigencia.
- Pedidos: cambio de estado en 1 clic, detalle y botón "Contactar por WhatsApp"; al cancelar se devuelve el stock descontado.
- Festividades: preview visual, selector manual, barra superior y programación por fechas validadas.
- Configuración: WhatsApp de pedidos, costo de envío, horarios, alias, estado de delivery, modo mantenimiento (bloquea `POST /api/orders`) y datos legales (razón social, CUIT, email de atención).
- Usuarios: alta, cambio de nombre/rol/contraseña y baja lógica; **solo ADMIN** (proxy + `authorize(["ADMIN"])` + API). Nunca se puede dejar el sistema sin un ADMIN activo.
- Auditoría: tabla de solo lectura con etiquetas legibles para todos los eventos, incluidos login/2FA.

## 6. Requisitos estrictos de seguridad
1. **Proxy + verificación en servidor:** `src/proxy.ts` protege `/admin/:path*` (incluido `/admin/usuarios`) y `/api/admin/:path*`; además cada Route Handler valida sesión y rol contra DB, incluido `/api/auth/session`. Nunca confiar solo en el proxy, en el JWT ni en la UI.
2. **Zod `.strict()`** en el 100% de los endpoints, rechazando campos extra (también en cada línea del carrito).
3. **Integridad de precios:** `POST /api/orders` ignora precios del cliente; recalcula dentro de transacción y descuenta stock con combinaciones de productos/combos.
4. **Rate limiting:** login 5/15 min por IP+email **y por cuenta global** (evita evadirlo rotando `X-Forwarded-For`) y pedidos 10/10 min por IP. UPSERT atómico en `RateLimitHit` (`RATE_LIMIT_STORE="db"`); en producción falla cerrado si la DB no responde. El límite de login se consume antes del honeypot; los fallos de password y TOTP cuentan para el lockout de 15 min tras 5 intentos, con `FOR UPDATE` para no perder incrementos concurrentes.
5. **Headers:** CSP **con nonce por request** (generado en `proxy.ts`), HSTS en producción, `X-Frame-Options: DENY`, `X-Content-Type-Options: nosniff`, `Referrer-Policy: strict-origin-when-cross-origin`, `Permissions-Policy`, `Cache-Control: no-store` en `/admin/*`.
6. **Uploads:** endpoint autenticado, ≤2 MB, MIME `jpeg|png|webp`, verificación de magic bytes (incluido `WEBP`), UUID para el nombre, SVG/HTML prohibidos. Cloudflare R2 (S3) en producción; sin las variables `R2_*`, `503`. La IP se resuelve solo desde headers confiables (`cf-connecting-ip` / `x-forwarded-for` con `TRUST_*`).
7. **Sin vulnerabilidades básicas:** cero `dangerouslySetInnerHTML`, cero SQL raw concatenado, secretos solo en `.env` validados por Zod (`.env.example` sin placeholders aceptados), cookies `HttpOnly`/`Secure` en prod/`SameSite=Lax`.
8. **Auditoría:** login ok/fallo/bloqueo/límite, 2FA, cambios de precio, aumentos masivos, cambios de tema, configuración, usuarios y pedidos → `AuditLog` con usuario, acción, IP y timestamp.
9. **Service worker:** solo rutas públicas; ignora `/admin`, `/api` y `_next`; nunca cachea respuestas `private`/`no-store`; fallback real `offline.html`.

## 7. Orden de ejecución por fases
1. **[x] Base y seguridad:** schema, seed, env validado, headers, auth (cookie + rate limit + lockout + 2FA + `sessionVersion`), `AuditLog`.
2. **[x] Motor de temas + tienda pública:** tema `default` nocturno permanente, schedules off, home, catálogo, combos, carrito persistido y checkout transaccional.
3. **[x] Panel admin:** KPIs, ABM, aumentos masivos con preview, combos, pedidos con restock, festividades, configuración, auditoría, usuarios y uploads seguros.
4. **[x] Auditoría final y cierre:** QA HTTP sobre datos reales, corrección de hallazgos (guard de usuarios, sesiones revocables, rate limit atómico, uploads serverless, SW, SEO/error pages, env), `npm run lint`, `npm run typecheck`, `npm run build` y `npm audit` limpios.
5. **[x] Marco legal:** páginas `/terminos`, `/privacidad`, `/cookies`, `/arrepentimiento` e `/ia`, aceptación en checkout y campos legales en `StoreConfig`; trámites externos (AAIP, abogado/contador) quedan documentados en `RESUMEN_Y_COSTOS.md`.

## 8. Puesta en producción (checklist)
- [ ] PostgreSQL (administrado o contenedor) con `npm run db:deploy`; `/api/health` en verde.
- [ ] `AUTH_SECRET` aleatorio, `ADMIN_PASSWORD` seguro y seed ejecutado con datos finales.
- [ ] WhatsApp real `549353…`, alias de transferencia, costo/horarios de delivery y catálogo definitivo.
- [ ] Las cinco variables `R2_*`, `NEXT_PUBLIC_R2_PUBLIC_URL` y `NEXT_PUBLIC_SITE_URL` configuradas; `TRUST_CLOUDFLARE`/`TRUST_PROXY` según el proxy.
- [ ] `npm run test:e2e` en verde contra build de producción (consola sin errores, sin overflow mobile).
- [ ] Dominio, HTTPS y variables de entorno cargadas en la plataforma.
- [ ] Smoke test de pedido real (delivery + retiro) y verificación del mensaje en WhatsApp.
- [ ] Datos legales reales cargados, base inscripta en AAIP y textos revisados por abogado/contador.
- [ ] Revisar `RESUMEN_Y_COSTOS.md` para dominio, proveedores, estimación mensual y pasos de deploy.
