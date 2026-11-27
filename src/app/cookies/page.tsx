import { Fragment } from "react";
import type { Metadata } from "next";
import { LegalList, LegalPage, LegalSection } from "@/components/legal-page";

export const metadata: Metadata = {
  title: "Política de cookies y almacenamiento local",
  description:
    "Kiosco Matoba 24HS usa solo tecnologías estrictamente necesarias: sesión administrativa y carrito local. Sin cookies de publicidad ni analítica.",
  alternates: { canonical: "/cookies" },
};

export default function CookiesPage() {
  return (
    <LegalPage
      eyebrow="Transparencia técnica"
      title="Política de cookies y almacenamiento local"
      lead="Documento actualizado el 27 de noviembre de 2026."
    >
      <LegalSection id="que-usamos" title="1. Qué usamos">
        <p>
          Este sitio no utiliza cookies de análisis, publicidad, perfilado ni seguimiento de
          terceros. No se cargan Google Analytics, Meta Pixel ni herramientas similares. Por eso
          no se muestra un banner de aceptación: no hay tecnologías no esenciales que requieran
          consentimiento expreso según la Ley N° 25.326.
        </p>
        <LegalList
          items={[
            <Fragment key="sesion"><strong>Cookie <code>matoba_session</code>:</strong> se crea solo cuando una persona autorizada inicia sesión en el panel administrativo; contiene un token firmado, es HttpOnly, SameSite=Lax y Secure en producción, y vence a las 8 horas.</Fragment>,
            <Fragment key="carrito"><strong>Almacenamiento local <code>matoba-cart-v1</code>:</strong> guarda en tu navegador los IDs y cantidades del carrito para que no se pierda al recargar; podés borrarlo limpiando los datos del sitio.</Fragment>,
            <Fragment key="seguridad"><strong>Registros del servidor:</strong> guardan IP y hora para aplicar límites de seguridad; no se usan para publicidad.</Fragment>,
          ]}
        />
      </LegalSection>

      <LegalSection id="gestion" title="2. Cómo gestionarlas">
        <p>
          Podés bloquear o eliminar cookies y datos locales desde la configuración de tu
          navegador. Si bloqueás la cookie de sesión, el panel administrativo no funcionará; la
          tienda pública seguirá disponible. Si limpiás el almacenamiento local, el carrito se
          vaciará.
        </p>
      </LegalSection>

      <LegalSection id="cambios" title="3. Cambios futuros">
        <p>
          Si en el futuro se incorporan cookies de medición o publicidad, se pedirá consentimiento
          libre, expreso e informado antes de activarlas, se argumentará la elección y esta
          política se actualizará con la fecha correspondiente.
        </p>
      </LegalSection>
    </LegalPage>
  );
}
