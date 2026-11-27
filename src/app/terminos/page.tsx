import type { Metadata } from "next";
import { LegalList, LegalPage, LegalSection } from "@/components/legal-page";
import { getLegalInfo, legalValue } from "@/lib/legal";

export const metadata: Metadata = {
  title: "Contratos de adhesión - Ley N° 24240 de Defensa del Consumidor",
  description:
    "Términos y condiciones de compra de Kiosco Matoba 24HS, Villa María. Información previa al contrato según Resolución 270/2020 y Ley 24.240.",
  alternates: { canonical: "/terminos" },
};

export const dynamic = "force-dynamic";

export default async function TermsPage() {
  const store = await getLegalInfo();

  return (
    <LegalPage
      eyebrow="Información previa al contrato"
      title="Contratos de adhesión - Ley N° 24240 de Defensa del Consumidor"
      lead="Kiosco Matoba 24HS · Documento actualizado el 27 de noviembre de 2026. Podés guardarlo o imprimirlo sin alteraciones con el botón superior."
    >
      <LegalSection id="proveedor" title="1. Identificación del proveedor">
        <p>
          <strong>Nombre comercial:</strong> {store.commercialName}.
          <br />
          <strong>Razón social:</strong> {legalValue(store.legalName)}.
          <br />
          <strong>CUIT / identificación tributaria:</strong> {legalValue(store.cuit)}.
          <br />
          <strong>Dirección física:</strong> {store.address}.
          <br />
          <strong>Dirección electrónica y atención al consumidor:</strong>{" "}
          {legalValue(store.email)}.
          <br />
          <strong>WhatsApp:</strong> {store.whatsapp ? `+${store.whatsapp}` : legalValue(null)}.
          <br />
          <strong>Instagram:</strong>{" "}
          <a href={store.instagramUrl} target="_blank" rel="noopener noreferrer" className="accent-text underline">
            @kiosco.matoba
          </a>
          .
        </p>
      </LegalSection>

      <LegalSection id="objeto" title="2. Objeto y aceptación">
        <p>
          Estos términos regulan la compra de productos del catálogo de Kiosco Matoba 24HS
          (en adelante, &ldquo;el local&rdquo;) por medios electrónicos. Al confirmar un pedido en
          el sitio, el consumidor acepta este contrato de adhesión en los términos de los artículos
          38 de la Ley N° 24.240 y 1.098 del Código Civil y Comercial de la Nación. El acceso a
          los términos es público, directo y se encuentra en la página de inicio.
        </p>
      </LegalSection>

      <LegalSection id="productos" title="3. Productos, características y precios">
        <p>
          Se comercializan bebidas con y sin alcohol, packs, combos, snacks, golosinas, productos
          de tabaco y artículos de limpieza, según disponibilidad. Las imágenes son ilustrativas.
          Los precios se expresan en pesos argentinos, son los publicados en el catálogo al momento
          del pedido e incluyen los impuestos que correspondan. El costo de entrega, si lo hay, se
          discrimina por separado antes de confirmar la compra. No se ofrecen ventas a plazo,
          cuotas ni financiación, por lo que no existe costo financiero total.
        </p>
        <p>
          Las promociones y combos indican sus condiciones, vigencia y limitaciones en la propia
          ficha del producto. La disponibilidad de los productos puede cambiar sin previo aviso.
        </p>
        <p className="promo-text text-xs font-semibold">
          Beber con moderación. Prohibida su venta a menores de 18 años.
        </p>
      </LegalSection>

      <LegalSection id="pedido" title="4. Forma de contratar y confirmación">
        <p>
          El consumidor arma su carrito con IDs y cantidades, completa sus datos y envía el pedido.
          El servidor recalcula los precios y el stock desde la base de datos, genera un número de
          pedido <strong>MTB-XXXX</strong> y abre un mensaje de WhatsApp dirigido al local. La
          venta se perfecciona cuando el local confirma la disponibilidad, el horario y la forma de
          pago por el mismo medio. El mensaje de WhatsApp contiene el detalle y el total; el pago
          se acuerda directamente con el local.
        </p>
      </LegalSection>

      <LegalSection id="entrega" title="5. Entrega y retiro">
        <p>
          Las modalidades son delivery a domicilio en Villa María o retiro en{" "}
          {store.address}. El costo de delivery se informa antes de confirmar;
          {store.deliveryHours ? ` horarios: ${store.deliveryHours}.` : " los horarios se acuerdan por WhatsApp."}{" "}
          El local puede rechazar o reprogramar un pedido si no hay stock, si la zona no está
          cubierta o si media alguna causa de fuerza mayor, informando al consumidor por el mismo
          medio y reintegrando los importes que hubiera abonado.
        </p>
      </LegalSection>

      <LegalSection id="pago" title="6. Formas de pago y comprobantes">
        <p>
          Se acepta efectivo y transferencia bancaria, según lo disponible en el checkout. No se
          cobra recargo por estos medios de pago. Los datos bancarios se envían únicamente por el
          canal acordado con el local. Si necesitás comprobante fiscal, solicitlo por WhatsApp o al
          correo de atención al consumidor; se emite de acuerdo con el régimen tributario vigente.
        </p>
      </LegalSection>

      <LegalSection id="arrepentimiento" title="7. Derecho de arrepentimiento, cambios y reclamos">
        <p>
          El consumidor puede revocar la aceptación dentro de los diez (10) días corridos desde la
          recepción del producto o desde la celebración del contrato, lo que ocurra después, sin
          responsabilidad alguna y sin necesidad de registrarse. Para ejercerlo, usá el{" "}
          <a href="/arrepentimiento" className="accent-text underline">
            botón de arrepentimiento
          </a>
          . Se exceptúan los productos perecederos o que por su naturaleza no puedan devolverse,
          los ya consumidos, los personalizados y las adquisiciones con fines de reventa, conforme
          la Disposición 954/2025 y el artículo 1.116 del Código Civil y Comercial.
        </p>
        <p>
          Los reclamos se atienden por WhatsApp o por el correo indicado en el punto 1. No se
          exige registración previa ni trámite adicional. Nada de lo aquí escrito limita los
          derechos conferidos por la Ley N° 24.240.
        </p>
      </LegalSection>

      <LegalSection id="datos" title="8. Datos personales">
        <p>
          Los datos necesarios para el pedido se tratan para gestionar la compra, la entrega y las
          comunicaciones comerciales vinculadas a ella, conforme la{" "}
          <a href="/privacidad" className="accent-text underline">
            política de privacidad
          </a>
          . No se solicitan datos sensibles ni se ceden datos para publicidad.
        </p>
      </LegalSection>

      <LegalSection id="legales" title="9. Venta responsable, propiedad intelectual y ley aplicable">
        <LegalList
          items={[
            "Está prohibida la venta de bebidas alcohólicas y productos de tabaco a menores de edad. El sitio no realiza publicidad de tabaco.",
            "Las marcas, logotipos y denominaciones de los productos pertenecen a sus respectivos titulares y se mencionan con fines informativos.",
            "El uso de herramientas de inteligencia artificial en la elaboración del sitio se declara en el aviso de uso de IA.",
            "Estos términos se rigen por la legislación de la República Argentina, sin cláusulas que limiten los derechos irrenunciables del consumidor.",
          ]}
        />
      </LegalSection>

      <LegalSection id="contacto" title="10. Contacto">
        <p>
          Consultas, reclamos y pedidos: WhatsApp{" "}
          {store.whatsapp ? `+${store.whatsapp}` : legalValue(null)} · Email{" "}
          {legalValue(store.email)} · {store.address}.
        </p>
      </LegalSection>
    </LegalPage>
  );
}
