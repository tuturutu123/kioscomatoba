# Kiosco Matoba 24HS — resumen, costos, URL, servidores y marco legal

Documento de trabajo actualizado el **27 de noviembre de 2026**. Precios en USD sin impuestos salvo indicación; los aranceles y precios de plataformas pueden cambiar: verificar antes de contratar.

## 1. Resumen del proyecto

Tienda online mobile-first + panel administrativo para el kiosco de **Bv. Sarmiento 1898 (esquina Ituzaingó), Villa María, Córdoba X5900**, abierto 24 hs.

**Qué ya funciona**

- Catálogo por categorías, combos, ofertas, buscador, carrito persistido y checkout dentro de un drawer.
- Pedidos registrados en PostgreSQL con número `MTB-XXXX`, recálculo de precios y stock en el servidor, y link `wa.me` con el detalle listo para el local.
- Panel `/admin` con ABM de productos/categorías/combos, aumentos masivos con vista previa, gestión de pedidos con devolución de stock, festividades, configuración, auditoría y usuarios.
- Seguridad: login con JWT en cookie HttpOnly, 2FA opcional, sesiones revocables, Zod estricto, honeypot, rate limit atómico en DB, CSP con nonce, uploads validados en Cloudflare R2.
- Imagen Docker portable (Next.js standalone + Node 22, usuario no-root, `PORT` dinámico), PostgreSQL y `/api/health` para deploys con healthcheck.
- Documentación legal publicada en la web (ver punto 6).

**Qué falta para encenderlo en producción**

Datos reales de Mirna (CUIT, razón social, email de atención, WhatsApp definitivo, alias, costo y horarios de delivery, catálogo final con precios e imágenes), aprovisionar PostgreSQL + R2 + dominio, cargar variables de entorno y ejecutar el smoke test.

## 2. URL recomendada

| Opción | Uso | Costo orientativo |
| --- | --- | --- |
| **`kioscomatoba.com.ar`** | Recomendada: coincide con el email de administración y es fácil de dictar por WhatsApp. | ARS 8.500/año (arancel publicado por NIC Argentina; verificar vigente) |
| `matoba24hs.com.ar` | Alternativa si la anterior está tomada; refuerza el horario 24 hs. | ARS 8.500/año |
| `kioscomatoba.ar` | Más corta, menos buscada como dominio comercial. | ARS 25.500/año |

Registrar en **nic.ar → Trámites a Distancia** con CUIT/CUIL y Clave Fiscal nivel 2 o superior. El titular debe ser **Mirna o su empresa**, nunca quien desarrolló el sitio. Conviene registrar también la variante principal y renovar antes del vencimiento. Verificar disponibilidad en `nic.ar/buscar-dominio`.

Configurar `NEXT_PUBLIC_SITE_URL=https://kioscomatoba.com.ar` para canonical, sitemap, robots y Open Graph. El HTTPS lo termina Cloudflare (proxy en Railway o delante del VPS) o el reverse proxy del VPS con Let's Encrypt.

## 3. Servidores y arquitectura

La arquitectura es **portable**: el mismo `Dockerfile` (Next.js 16 con `output: "standalone"`) corre en Railway, Coolify o Dokploy. No hay dependencias de Vercel.

| Capa | Camino A — rápido | Camino B — escalable |
| --- | --- | --- |
| Web + API | **Railway Hobby** (plan de uso, revisar términos para uso comercial) | **VPS Linux 4 GB** (Hostinger KVM 1/2 u otro proveedor en Sudamérica/Brasil) con **Coolify / Dokploy** |
| Base de datos | PostgreSQL administrado de Railway (mismo proyecto) | PostgreSQL 16 en el VPS (`docker-compose.yml`, volumen persistente) |
| Imágenes | **Cloudflare R2** (S3-compatible) | **Cloudflare R2** (S3-compatible) |
| Dominio / DNS | NIC Argentina + Cloudflare | NIC Argentina + Cloudflare |
| HTTPS / proxy | Cloudflare en modo proxied (nube naranja) | Cloudflare proxied o Caddy/Traefik de Coolify/Dokploy con Let's Encrypt |

`DATABASE_POOL_MAX=3` por instancia es suficiente. En producción los uploads usan `@aws-sdk/client-s3` contra R2; si falta cualquiera de las cinco variables `R2_*`, el endpoint responde `503` (falla cerrado). El fallback a `public/uploads` existe solo en desarrollo.

`TRUST_CLOUDFLARE=1` + `TRUST_PROXY=1` hacen que el rate limiter y la auditoría usen `cf-connecting-ip` real. Sin esas marcas se usa `unknown` para no aceptar IPs falsificables.

## 4. Costos estimados

| Ítem | Camino A (Railway) | Camino B (VPS) | Observaciones |
| --- | --- | --- | --- |
| Dominio `.com.ar` | ARS 8.500 / año | ARS 8.500 / año | Arancel NIC Argentina; puede actualizarse |
| Hosting app + DB | USD 5-8 / mes | USD 6,50-12 / mes | Railway Hobby con crédito incluido; VPS KVM 4 GB en Sudamérica/Brasil |
| Panel de deploy | Incluido | USD 0 (Coolify/Dokploy self-hosted) | La licencia de la comunidad es gratuita; opciones cloud pagan aparte |
| Cloudflare R2 | Gratis hasta 10 GB | Gratis hasta 10 GB | Sin cargo por egreso; se paga solo si se supera el cupo |
| Email corporativo | Según proveedor | Según proveedor | Opcional pero recomendado para el canal de reclamos |
| **Total estimado** | **USD 5-8 / mes + ARS 8.500 / año** | **USD 6,50-12 / mes + ARS 8.500 / año** | Impuestos no incluidos; verificar precios vigentes |

No hay pasarela de pago integrada: el pago se acuerda por WhatsApp (efectivo o transferencia), por lo que **no hay comisión de tarjeta**. Si se agrega Mercado Pago o tarjetas, hay que sumar sus comisiones y revisar los términos del checkout.

## 5. Paso a paso para publicar

### Variables obligatorias (ambos caminos)

`DATABASE_URL`, `AUTH_SECRET`, `RATE_LIMIT_STORE=db`, `TRUST_PROXY=1`, `TRUST_CLOUDFLARE=1` (si Cloudflare va en modo proxied), `R2_ACCOUNT_ID`, `R2_ACCESS_KEY_ID`, `R2_SECRET_ACCESS_KEY`, `R2_BUCKET_NAME`, `R2_PUBLIC_URL`, `NEXT_PUBLIC_R2_PUBLIC_URL` (mismo valor que `R2_PUBLIC_URL`), `NEXT_PUBLIC_SITE_URL`, `WHATSAPP_NUMBER`, `STORE_ADDRESS`, `STORE_MAPS_URL`, `TRANSFER_ALIAS`, `DELIVERY_FEE_CENTS`, `DELIVERY_HOURS`, `LEGAL_NAME`, `LEGAL_CUIT`, `SUPPORT_EMAIL`. El admin inicial se crea con `ADMIN_EMAIL`, `ADMIN_PASSWORD` y `ADMIN_NAME` **solo** durante el seed. La lista comentada está en `.env.example`.

### Camino A — Railway + Cloudflare

1. Registrar `kioscomatoba.com.ar` a nombre de Mirna. Agregar el sitio a Cloudflare y cargar los nameservers que indique Cloudflare en NIC Argentina.
2. En Railway: **New Project → Deploy from GitHub repo** (`tuturutu123/kioscomatoba`). Railway detecta el `Dockerfile`. No configurar `PORT`: Railway lo inyecta y la imagen lo respeta (`HOSTNAME=0.0.0.0`).
3. En el mismo proyecto Railway: **New → Database → Add PostgreSQL**. Railway inyecta `DATABASE_URL` automáticamente; verificar que apunte a la DB del entorno correcto.
4. En Cloudflare R2: crear el bucket `kioscomatoba-imagenes`, generar un **R2 API Token** con permiso *Object Read & Write* y copiar Account ID + Access Key + Secret Key. Habilitar acceso público por `r2.dev` o, preferentemente, CNAME `imagenes.kioscomatoba.com.ar` al hostname público del bucket. Ese valor va en `R2_PUBLIC_URL` y en `NEXT_PUBLIC_R2_PUBLIC_URL` (sin barra final, con `https://`).
5. Cargar todas las variables obligatorias en Railway → Variables. Generar `AUTH_SECRET` con `node -e "console.log(require('crypto').randomBytes(48).toString('base64url'))"` y una contraseña admin fuerte.
6. Migraciones: ejecutar `railway run npm run db:deploy` (usa la DB del entorno). No hay seed automático en el contenedor. Luego, **una sola vez**, `railway run npm run db:seed` para crear catálogo, configuración y admin inicial; eso resetea la contraseña del admin e invalida sesiones.
7. En Railway → Settings → Domains agregar `kioscomatoba.com.ar` y `www.kioscomatoba.com.ar`. En Cloudflare DNS crear CNAME `@` y `www` al hostname que entregue Railway (Cloudflare aplana CNAME en el ápice) y dejar nube naranja si se usa `TRUST_CLOUDFLARE=1`.
8. Verificar `https://kioscomatoba.com.ar/api/health` → `200 {"status":"ok","database":"up"}`. Hacer smoke test: home, catálogo, carrito, pedido delivery y retiro, mensaje de WhatsApp, login admin, 2FA, upload de imagen y páginas legales.
9. Dar de alta el sitio en Google Search Console y actualizar el perfil de Google Business y el link de Instagram.

### Camino B — VPS + Coolify/Dokploy + Cloudflare

1. Contratar VPS Linux 4 GB RAM en Sudamérica/Brasil, instalar Docker + Compose plugin (Coolify/Dokploy ya lo instalan). Abrir los puertos 80/443.
2. En Cloudflare DNS crear registro `A` para `@` y `www` con la IP pública del VPS. Usar nube naranja (proxy Cloudflare) con `TRUST_CLOUDFLARE=1`, o nube gris si el proxy TLS lo termina Caddy/Traefik de Coolify/Dokploy.
3. Clonar el repo en el VPS, copiar `.env.example` a `.env` y completar **todas** las variables obligatorias, incluidas `POSTGRES_PASSWORD`, `POSTGRES_USER`, `POSTGRES_DB` y `APP_PORT`.
4. Arranque: `docker compose up -d --build`. El servicio `migrate` corre `npm run db:deploy` una vez y espera a que PostgreSQL esté sano; recién después arranca `app`. El seed **no** corre automáticamente.
5. Crear el admin inicial **una sola vez**: `docker compose run --rm app npm run db:seed`. No volver a ejecutarlo después de cargar datos reales: sobrescribe precios, stock y contraseña.
6. HTTPS: si usás Coolify/Dokploy, activar el dominio con Let's Encrypt desde su panel. Con Compose puro, agregar un reverse proxy Caddy/Traefik delante (el contenedor escucha en `APP_PORT`).
7. Verificar `/api/health` y el mismo smoke test del camino A. Los healthchecks de Docker y del panel de deploy usan ese endpoint.
8. Backups: programar `docker compose exec -T db pg_dump -U matoba matoba > backup.sql` y guardarlos fuera del VPS. El volumen `postgres_data` conserva la DB entre reinicios; `public/uploads` solo se usa en desarrollo.

> En ambos caminos, el mismo contenedor sirve para promover builds entre ambientes: las variables se leen en runtime y `output: "standalone"` genera el `server.js` mínimo.

## 6. Marco legal implementado en la web

Ningún sistema puede garantizar "cero problemas legales": la revisión final con abogado y contador es irrenunciable. Esto es lo que ya quedó cubierto en el código:

| Documento / control | Dónde | Normativa cubierta |
| --- | --- | --- |
| Términos y condiciones con identificación del proveedor, razón social, CUIT, dirección, email, precios con impuestos, costo de entrega, formas de pago, condiciones y vigencia de promociones | `/terminos` y link **"Contratos de adhesión - Ley N° 24240 de Defensa del Consumidor"** en el footer | Ley 24.240 art. 38; Res. 270/2020 (Mercosur 37/2019); Res. 271/2020 |
| Leyenda *"Beber con moderación. Prohibida su venta a menores de 18 años."* en catálogo, combos, checkout y términos | `src/components/alcohol-notice.tsx` | Ley 24.788 y su reglamentación |
| Posibilidad de guardar/imprimir el contrato sin alterarlo | Botón "Guardar / imprimir" en cada documento legal y estilos `@media print` | Res. 270/2020 |
| Política de privacidad con finalidad, destinatarios, base de datos, responsable, carácter obligatorio, consecuencias y derechos de acceso/rectificación/supresión | `/privacidad` | Ley 25.326 arts. 5 y 6; Decreto 1558/2001; AAIP |
| Política de cookies: solo tecnologías necesarias, sin analítica ni publicidad | `/cookies` | Ley 25.326 (criterio de consentimiento expreso si se agregaran cookies no esenciales) |
| Botón de arrepentimiento visible en el primer acceso (hero) y en el footer; trámite sin registración previa, por el mismo medio, con excepciones legales (incluidos perecederos y de rápido deterioro, como hielo o alimentos frescos) | `/arrepentimiento` | Ley 24.240 art. 34; CCyC arts. 1.110 y 1.116; Disposición 954/2025 |
| Aceptación expresa de términos y privacidad en el checkout, validada en servidor (`acceptedTerms: true`) | `src/components/checkout-form.tsx`, `src/lib/validation.ts` | Ley 25.326 art. 5 |
| Aviso de uso de IA: desarrollo asistido, revisión humana, sin imágenes sintéticas de personas, sin decisiones automatizadas sobre consumidores, sin uso de datos para entrenar modelos | `/ia` | Transparencia voluntaria; proyectos de ley de IA en debate (sin obligación vigente para código fuente a la fecha) |
| Prohibición de venta de alcohol y tabaco a menores, sin publicidad de tabaco | `/terminos`, `/privacidad` | Normativa de defensa del consumidor y control de tabaco |
| Seguridad de los datos: HTTPS, cookies HttpOnly/Secure, cifrado, control de roles, auditoría, rate limit y Zod estricto | Todo el sitio y `/admin` | Ley 25.326 arts. 9 y 10 |

### Responsabilidad del comercio

Mirna, como titular del negocio, es la única responsable de los precios y el stock cargados, de preparar y entregar los pedidos, de las habilitaciones municipales/provinciales, del cumplimiento impositivo y de revisar con abogado y contador los textos publicados. El desarrollo entrega software, documentación y verificaciones técnicas; no responde por decisiones comerciales, operativas, fiscales ni legales del comercio.

### Trámites y datos que siguen pendientes (fuera del código)

1. Completar en `/admin/configuracion` (o por env antes del seed): **razón social, CUIT, email de atención al consumidor, WhatsApp real, alias, costo y horarios de delivery**.
2. **Inscribir la base de datos de clientes** en el Registro Nacional de Bases de Datos Personales de la AAIP. La política lo declara como pendiente; no se afirma falsamente que ya está inscripta.
3. Revisar los textos con un **abogado de defensa del consumidor** y la estructura fiscal con un **contador** (régimen de IVA/monotributo, emisión de comprobantes).
4. Si se habilita mercadería con restricciones especiales (por ejemplo, venta de tabaco), verificar la normativa provincial/municipal y la habilitación comercial correspondiente.
5. Si se agregan analíticas, píxeles, chat con IA o pasarelas de pago, actualizar privacidad/cookies/términos y pedir consentimiento expreso cuando corresponda.
6. Registrar la marca "Matoba" si se quiere protección frente a usos de terceros (trámite separado ante el INPI).
