# Propuesta para Mirna — Kiosco Matoba 24HS

> Textos listos para copiar/pegar en WhatsApp. Los campos entre `[corchetes]` se completan antes de enviar.
> Los montos quedan como marcador porque dependen de tu cotización personal; no conviene inventarlos.

---

## 1) Mensaje corto (el que conviene mandar primero)

Hola Mirna! 👋 Te paso lo que armamos para el Kiosco Matoba: una página web para que la gente vea los productos, arme un carrito y te llegue el pedido directo a WhatsApp, con el detalle prolijo y el total ya calculado.

Va con la estética de nuestros flyers: nocturna, violeta/magenta y amarillo, y se ve bien en el celular. Vas a poder cargar y cambiar precios y stock en segundos desde un panel, hacer aumentos por categoría de un toque, y prender los combos y las promos de cada fecha.

La dirección y el telón son los reales: **Bv. Sarmiento 1898 (esquina Ituzaingó), Villa María**, con prefijo **353**.

Antes de dejarlo vivo necesito que me pases 5 cosas:
1️⃣ El número de WhatsApp que querés que reciba los pedidos (con 549353...).
2️⃣ Cuánto cobrás el delivery (¿fijo, por zona o "a confirmar"?) y hasta qué hora sale el cadete.
3️⃣ Si aceptás transferencia además de efectivo y el alias (si lo querés mostrar).
4️⃣ Los 20 a 30 productos estrella y los 4 combos con los que querés arrancar.
5️⃣ Si lo subimos a un dominio propio .com.ar o lo hostingamos en la nube.

Cuando me contestes lo cargamos y lo dejamos andando. ¿Te parece bien?

---

## 2) Versión express (si ya hablaron del tema)

Mirna, resumen: web tipo catálogo 24hs con carrito → pedido a WhatsApp + panel para cambiar precios/stock y combos en segundos. Estilo nocturno neón de Matoba, dirección real de Villa María. Necesito el WhatsApp de pedidos, el costo/horario de delivery, el alias si usás transferencia y tu lista inicial de productos/combos. Con eso lo dejamos vivo.

---

## 3) Propuesta visual en una línea (para acompañar con 1 captura del prototipo)

> Fondo negro violeta, neón magenta en los títulos, amarillo en las ofertas, precios grandes y legibles en el celular, badge "Abierto 24hs" y botones directos a Catálogo / Combos / Cómo llegar. En festividades cambian los colores y el banner, pero la base sigue siendo Matoba.

Si querés mandar algo visual sin esperar al prototipo, alcanza con una captura del hero + una del panel de productos (es lo que más le importa: "¿esto lo voy a usar?").

---

## 4) Alcance y mantenimiento (texto para el presupuesto)

**Incluye:**
- Catálogo público mobile-first con categorías, búsqueda, combos, promos y carrito.
- Pedido validado en servidor, guardado con número `MTB-XXXX` y mensaje automático a WhatsApp (sin promesas de reserva: se confirma disponibilidad en el chat).
- Panel admin con Login seguro, edición rápida de precio/stock, aumento masivo por categoría, combos, pedidos y temas de festividades.
- Carga de fotos, auditoría de cambios y configuración de delivery/transferencia.
- Despliegue portable en Railway o VPS con Docker (Coolify/Dokploy), PostgreSQL, imágenes en Cloudflare R2 y dominio propio `kioscomatoba.com.ar`.

**No incluye / se cotiza aparte:** cadeteo, pago online con tarjeta, app nativa, carga masiva de catálogo de 1.000+ productos, redes sociales.

> **Responsabilidad del comercio:** Mirna, como titular del negocio, es la única responsable de los precios y el stock cargados, de preparar y entregar los pedidos, de contar con las habilitaciones municipales/provinciales, del cumplimiento impositivo y tributario, y de revisar con abogado y contador los textos legales publicados antes de la puesta en marcha. El desarrollo entrega el software, la documentación y las verificaciones técnicas; no responde por decisiones comerciales, operativas, fiscales ni legales del comercio.

**Inversión inicial:** $[MONTO_DESARROLLO] (desarrollo, pruebas y puesta en marcha).
**Mantenimiento:** $[MONTO_MENSUAL]/mes (hosting, base de datos, dominio, actualizaciones y soporte).
**Forma de pago:** [50% al arrancar / 50% al entregar] · **Plazo estimado:** [N] días hábiles.

> Reemplazá los marcadores por tus valores antes de enviarlo. Si querés, lo convertimos en PDF de una página cuando esté el prototipo.

---

## 5) Checklist para cerrar con Mirna (StoreConfig)
- [ ] WhatsApp comercial (arg `549353…`)
- [ ] Costo de delivery y horario del cadete
- [ ] Efectivo / Transferencia + alias
- [ ] 20–30 productos estrella + 4 combos con precios actuales
- [ ] Razón social, CUIT (11 dígitos) y email de atención al consumidor (figuran en términos y privacidad)
- [ ] Titular del dominio a nombre de Mirna o su empresa
- [ ] Dominio + hosting + dónde se guardan las fotos

---

## 6) Estado del prototipo (para actualizar al enviarlo)
- [x] Fase 1 — base, esquema, seed, seguridad y login
- [x] Fase 2 — tienda pública y pedidos
- [x] Fase 3 — panel administrativo
- [x] Fase 4 — auditoría final y cierre técnico (lint, tipos, build y QA HTTP)
- [x] Fase 5 — marco legal publicado (términos, privacidad, cookies, arrepentimiento y aviso de IA)
- [ ] Puesta en vivo — falta cargar los datos reales de Mirna (incluidos los legales), la base administrada y el dominio

> El prototipo funciona con datos de prueba. Antes de enviarlo, reemplazar el WhatsApp de prueba por el comercial y confirmar delivery/transferencia/catálogo con la checklist de arriba.
