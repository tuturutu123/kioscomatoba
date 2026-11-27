# Kiosco Matoba 24HS — resumen, costos, URL, servidores y marco legal

Documento de trabajo actualizado el **27 de noviembre de 2026**. Precios en USD sin impuestos salvo indicación; los aranceles y precios de plataformas pueden cambiar: verificar antes de contratar.

## 1. Resumen del proyecto

Tienda online mobile-first + panel administrativo para el kiosco de **Bv. Sarmiento 1898 (esquina Ituzaingó), Villa María, Córdoba X5900**, abierto 24 hs.

**Qué ya funciona**

- Catálogo por categorías, combos, ofertas, buscador, carrito persistido y checkout dentro de un drawer.
- Pedidos registrados en PostgreSQL con número `MTB-XXXX`, recálculo de precios y stock en el servidor, y link `wa.me` con el detalle listo para el local.
- Panel `/admin` con ABM de productos/categorías/combos, aumentos masivos con vista previa, gestión de pedidos con devolución de stock, festividades, configuración, auditoría y usuarios.
- Seguridad: login con JWT en cookie HttpOnly, 2FA opcional, sesiones revocables, Zod estricto, honeypot, rate limit atómico en DB, CSP con nonce, uploads validados en Vercel Blob.
- Documentación legal publicada en la web (ver punto 5).

** Qué falta para encenderlo en producción**

Datos reales de Mirna (CUIT, razón social, email de atención, WhatsApp definitivo, alias, costo y horarios de delivery, catálogo final con precios e imágenes), aprovisionar PostgreSQL + Blob + dominio, cargar variables de entorno y ejecutar el smoke test.

## 2. URL recomendada

| Opción | Uso | Costo orientativo |
| --- | --- | --- |
| **`kioscomatoba.com.ar`** | Recomendada: coincide con el email de administración y es fácil de dictar por WhatsApp. | ARS 8.500/año (arancel publicado por NIC Argentina; verificar vigente) |
| `matoba24hs.com.ar` | Alternativa si la anterior está tomada; refuerza el horario 24 hs. | ARS 8.500/año |
| `kioscomatoba.ar` | Más corta, menos buscada como dominio comercial. | ARS 25.500/año |

Registrar en **nic.ar → Trámites a Distancia** con CUIT/CUIL y Clave Fiscal nivel 2 o superior. El titular debe ser **Mirna o su empresa**, nunca quien desarrolló el sitio. Conviene registrar también la variante principal y renovar antes del vencimiento. Verificar disponibilidad en `nic.ar/buscar-dominio`.

Configurar `NEXT_PUBLIC_SITE_URL=https://kioscomatoba.com.ar` (el dominio elegido) para canonical, sitemap, robots y Open Graph. HTTPS lo emite Vercel automáticamente.

## 3. Servidores y arquitectura

No se necesita un servidor propio ni una VPS. La aplicación corre **serverless**:

| Capa | Servicio recomendado | Función |
| --- | --- | --- |
| Web + API | **Vercel Pro** (plan de pago; Hobby es solo uso personal/no comercial según sus términos) | Next.js 16, HTTPS, CDN, logs, despliegues |
| Base de datos | **Neon Postgres** plan Launch (o Supabase Pro) | Pedidos, usuarios,stock, themes, rate limit y auditoría |
| Imágenes | **Vercel Blob** | Uploads ≤2 MB validados por MIME y magic bytes |
| Dominio | NIC Argentina | `kioscomatoba.com.ar` |
| Email de atención | Proveedor propio (Google Workspace, Microsoft 365 o similar) | Correo corporativo y reclamos |

Usar siempre la **URL de pooler** de PostgreSQL en `DATABASE_URL` y mantener `DATABASE_POOL_MAX=3` o menos por instancia. `BLOB_READ_WRITE_TOKEN` es obligatorio en producción: sin él el endpoint de imágenes responde `503`.

## 4. Costos estimados

| Ítem | Estimación | Observaciones |
| --- | --- | --- |
| Dominio `.com.ar` | ARS 8.500 / año | Arancel de NIC Argentina; puede actualizarse |
| Vercel Pro | USD 20 / mes (1 asiento) | Incluye crédito de uso; necesario para uso comercial |
| Neon Postgres Launch | USD ~15 / mes para DB chica | Pago por uso; sin mínimo mensual; el-free tiene límites duros y no es para producción |
| Supabase Pro (alternativa a Neon) | USD 25 / mes | Plan por organización, primer proyecto incluido |
| Vercel Blob | < USD 1 / mes para este volumen | Desde USD 0,023/GB; 1 GB incluido en Hobby, en Pro se factura por uso |
| Email corporativo | Según proveedor | Opcional pero recomendado para el canal de reclamos |
| **Total recomendado** | **USD ~35-40 / mes + ARS 8.500 / año** | Vercel + Neon + Blob + dominio; impuestos no incluidos |
| **Alternativa con Supabase** | **USD ~45 / mes + dominio** | Si se prefiere DB y storage en el mismo proveedor |

No hay pasarela de pago integrada: el pago se acuerda por WhatsApp (efectivo o transferencia), por lo que **no hay comisión de tarjeta**. Si se agrega Mercado Pago o tarjetas, hay que sumar sus comisiones y revisar los términos del checkout.

## 5. Paso a paso para publicar

1. Registrar el dominio a nombre de Mirna; crear proyecto en Vercel y agregar el dominio; cargar los nameservers que indique Vercel en NIC Argentina.
2. Crear la base PostgreSQL administrada; copiar la URL **pooler** a `DATABASE_URL`.
3. Crear el store de Blob y copiar `BLOB_READ_WRITE_TOKEN`.
4. Generar `AUTH_SECRET` aleatorio (`openssl rand -base64 48`) y contraseña admin fuerte.
5. Cargar en Vercel todas las variables: `DATABASE_URL`, `AUTH_SECRET`, `ADMIN_EMAIL`, `ADMIN_PASSWORD`, `ADMIN_NAME`, `WHATSAPP_NUMBER`, `STORE_ADDRESS`, `STORE_MAPS_URL`, `TRANSFER_ALIAS`, `DELIVERY_FEE_CENTS`, `DELIVERY_HOURS`, `LEGAL_NAME`, `LEGAL_CUIT`, `SUPPORT_EMAIL`, `BLOB_READ_WRITE_TOKEN`, `NEXT_PUBLIC_SITE_URL`, `RATE_LIMIT_STORE=db`.
6. `npm run db:deploy` (en local apuntando a la DB de producción o desde un paso de build autorizado). Ejecutar `npm run db:seed` **una sola vez**: crea catálogo, configuración y admin, y resetea la contraseña del admin.
7. Verificar `npm run lint`, `npm run typecheck`, `npm run build` y `npm audit --audit-level=high`.
8. Smoke test en producción: home, catálogo, carrito, pedido delivery y retiro, mensaje de WhatsApp, login admin, 2FA, upload de imagen y páginas legales.
9. Dar de alta el sitio en Google Search Console y actualizar el perfil de Google Business y el link de Instagram.

> No re-executar el seed en producción después de cargar datos reales: sobrescribe precios, stock y contraseña del admin.

## 6. Marco legal implementado en la web

Ningún sistema puede garantizar "cero problemas legales": la revisión final con abogado y contador es irrenunciable. Esto es lo que ya quedó cubierto en el código:

| Documento / control | Dónde | Normativa cubierta |
| --- | --- | --- |
| Términos y condiciones con identificación del proveedor, razón social, CUIT, dirección, email, precios con impuestos, costo de entrega, formas de pago, condiciones y vigencia de promociones | `/terminos` y link **"Contratos de adhesión - Ley N° 24240 de Defensa del Consumidor"** en el footer | Ley 24.240 art. 38; Res. 270/2020 (Mercosur 37/2019); Res. 271/2020 |
| Posibilidad de guardar/imprimir el contrato sin alterarlo | Botón "Guardar / imprimir" en cada documento legal y estilos `@media print` | Res. 270/2020 |
| Política de privacidad con finalidad, destinatarios, base de datos, responsable, carácter obligatorio, consecuencias y derechos de acceso/rectificación/supresión | `/privacidad` | Ley 25.326 arts. 5 y 6; Decreto 1558/2001; AAIP |
| Política de cookies: solo tecnologías necesarias, sin analítica ni publicidad | `/cookies` | Ley 25.326 (criterio de consentimiento expreso si se agregaran cookies no esenciales) |
| Botón de arrepentimiento visible en el primer acceso (hero) y en el footer; trámite sin registración previa, por el mismo medio, con excepciones legales | `/arrepentimiento` | Ley 24.240 art. 34; CCyC arts. 1.110 y 1.116; Disposición 954/2025 |
| Aceptación expresa de términos y privacidad en el checkout, validada en servidor (`acceptedTerms: true`) | `src/components/checkout-form.tsx`, `src/lib/validation.ts` | Ley 25.326 art. 5 |
| Aviso de uso de IA: desarrollo asistido, revisión humana, sin imágenes sintéticas de personas, sin decisiones automatizadas sobre consumidores, sin uso de datos para entrenar modelos | `/ia` | Transparencia voluntaria; proyectos de ley de IA en debate (sin obligación vigente para código fuente a la fecha) |
| Prohibición de venta de alcohol y tabaco a menores, sin publicidad de tabaco | `/terminos`, `/privacidad` | Normativa de defensa del consumidor y control de tabaco |
| Seguridad de los datos: HTTPS, cookies HttpOnly/Secure, cifrado, control de roles, auditoría, rate limit y Zod estricto | Todo el sitio y `/admin` | Ley 25.326 arts. 9 y 10 |

### Trámites y datos que siguen pendientes (fuera del código)

1. Completar en `/admin/configuracion` (o por env antes del seed): **razón social, CUIT, email de atención al consumidor, WhatsApp real, alias, costo y horarios de delivery**.
2. **Inscribir la base de datos de clientes** en el Registro Nacional de Bases de Datos Personales de la AAIP. La política lo declara como pendiente; no se afirma falsamente que ya está inscripta.
3. Revisar los textos con un **abogado de defensa del consumidor** y la estructura fiscal con un **contador** (régimen de IVA/monotributo, emisión de comprobantes).
4. Si se habilita mercadería con restricciones especiales (por ejemplo, venta de tabaco), verificar la normativa provincial/municipal y la habilación comercial correspondiente.
5. Si se agregan analíticas, píxeles, chat con IA o pasarelas de pago, actualizar privacidad/cookies/ términos y pedir consentimiento expreso cuando corresponda.
6. Registrar la marca "Matoba" si se quiere protección frente a usos de terceros (trámite separado ante el INPI).
