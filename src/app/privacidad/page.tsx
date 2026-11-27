import { Fragment } from "react";
import type { Metadata } from "next";
import { LegalList, LegalPage, LegalSection } from "@/components/legal-page";
import { getLegalInfo, legalValue } from "@/lib/legal";

export const metadata: Metadata = {
  title: "Política de privacidad y protección de datos personales",
  description:
    "Cómo Kiosco Matoba 24HS trata los datos personales conforme a la Ley 25.326 y el Decreto 1558/2001.",
  alternates: { canonical: "/privacidad" },
};

export const dynamic = "force-dynamic";

export default async function PrivacyPage() {
  const store = await getLegalInfo();

  return (
    <LegalPage
      eyebrow="Ley N° 25.326 y Decreto N° 1.558/2001"
      title="Política de privacidad"
      lead="Documento actualizado el 27 de noviembre de 2026. Información previa y clara sobre el tratamiento de tus datos personales (arts. 5 y 6 de la Ley 25.326)."
    >
      <LegalSection id="responsable" title="1. Responsable de la base de datos">
        <p>
          <strong>Titular:</strong> {legalValue(store.legalName)} ({store.commercialName}).
          <br />
          <strong>CUIT:</strong> {legalValue(store.cuit)}.
          <br />
          <strong>Domicilio:</strong> {store.address}.
          <br />
          <strong>Email de contacto y ejercicio de derechos:</strong> {legalValue(store.email)}.
          <br />
          <strong>WhatsApp:</strong> {store.whatsapp ? `+${store.whatsapp}` : legalValue(null)}.
        </p>
        <p>
          La base de datos se denomina &ldquo;Pedidos y clientes de Kiosco Matoba&rdquo;. Su
          inscripción en el Registro Nacional de Bases de Datos Personales de la Agencia de Acceso
          a la Información Pública (AAIP) está a cargo del responsable y debe completarse con los
          datos definitivos antes del inicio de operaciones.
        </p>
      </LegalSection>

      <LegalSection id="datos" title="2. Qué datos recabamos y para qué">
        <LegalList
          items={[
            <Fragment key="contacto"><strong>Nombre y apellido, teléfono / WhatsApp y dirección de entrega:</strong> necesarios para registrar, preparar y entregar el pedido y contactarte ante cualquier incidencia.</Fragment>,
            <Fragment key="notas"><strong>Observaciones del pedido:</strong> opcionales; se usan únicamente para prepararlo.</Fragment>,
            <Fragment key="auditoria"><strong>Número de pedido, fecha, estado y registraciones de auditoría:</strong> para la gestión interna, la trazabilidad y la seguridad del panel.</Fragment>,
            <Fragment key="ip"><strong>Dirección IP y cabeceras técnicas:</strong> para aplicar límites de intentos y proteger el sitio frente a abusos.</Fragment>,
          ]}
        />
        <p>
          La base legal es la relación contractual necesaria para la compra (art. 5, inc. 2,
          literal d, de la Ley 25.326) y, para los datos de seguridad, el interés legítimo en
          proteger el servicio. La aceptación expresa se recoge en el checkout junto con los
          términos. No solicitamos datos sensibles, no hacemos perfiles publicitarios ni tomamos
          decisiones automatizadas que produzcan efectos jurídicos sobre las personas.
        </p>
      </LegalSection>

      <LegalSection id="obligatoriedad" title="3. Carácter obligatorio y consecuencias">
        <p>
          El nombre, el teléfono y, si elegís delivery, la dirección son obligatorios: sin ellos no
          podemos crear ni entregar el pedido. Las observaciones son optativas. Proporcionar datos
          inexactos puede demorar o impedir la entrega. Podés negarte a aportar datos no
          necesarios para la compra; en ese caso simplemente no los pediremos.
        </p>
      </LegalSection>

      <LegalSection id="destinatarios" title="4. Destinatarios y alojamiento">
        <p>
          Los datos son accesibles únicamente por el personal autorizado del local. Los
          proveedores de infraestructura que intervienen como encargados (hosting, base de datos y
          almacenamiento de imágenes) pueden alojarlos en servidores dentro o fuera de la
          Argentina, sujeto a sus propias condiciones de seguridad. No vendemos, cedemos ni
          compartimos tus datos con terceros para fines publicitarios o comerciales ajenos a tu
          compra.
        </p>
      </LegalSection>

      <LegalSection id="conservacion" title="5. Conservación y seguridad">
        <p>
          Los datos se conservan durante el tiempo necesario para gestionar el pedido, atender
          reclamos y cumplir obligaciones legales y tributarias; después se suprimen o anonimizan.
          El sitio usa conexión cifrada HTTPS, cookies de sesión HttpOnly, control de acceso por
          roles, cifrado de secretos y registros de auditoría. Ningún sistema es infalible: ante una
          sospecha de incidencia, escribinos de inmediato al correo indicado.
        </p>
      </LegalSection>

      <LegalSection id="derechos" title="6. Tus derechos">
        <p>
          Podés pedir acceso, rectificación, actualización o supresión de tus datos, así como su
          tratamiento confidencial. También podés ejercer la acción de habeas data conforme el
          artículo 43 de la Constitución Nacional. No se requiere registración previa: enviá tu
          solicitud por email o WhatsApp con el número de pedido o los datos que quieras
          verificar. El responsable responde dentro de los diez (10) días hábiles y puede
          solicitar una acreditación mínima de identidad para evitar entregar datos a terceros.
        </p>
        <p>
          Si considerás que no se responde adecuadamente, podés presentar una denuncia gratuita
          ante la AAIP:{" "}
          <a
            href="https://www.argentina.gob.ar/aaip"
            target="_blank"
            rel="noopener noreferrer"
            className="accent-text underline"
          >
            argentina.gob.ar/aaip
          </a>
          .
        </p>
      </LegalSection>

      <LegalSection id="cookies" title="7. Cookies y menores">
        <p>
          Usamos solo tecnologías estrictamente necesarias para el funcionamiento del sitio; no
          hay cookies de análisis ni de publicidad. El detalle está en la{" "}
          <a href="/cookies" className="accent-text underline">
            política de cookies
          </a>
          . No se recaban datos de menores de edad de forma deliberada y la venta de alcohol y
          tabaco a menores está prohibida.
        </p>
      </LegalSection>

      <LegalSection id="cambios" title="8. Cambios en esta política">
        <p>
          Cualquier modificación se publica en esta misma dirección con la fecha de actualización.
          Para cambios sustanciales en el uso de los datos se solicitará consentimiento expreso
          cuando la ley lo exija.
        </p>
      </LegalSection>
    </LegalPage>
  );
}
