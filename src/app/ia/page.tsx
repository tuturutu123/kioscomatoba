import type { Metadata } from "next";
import { LegalList, LegalPage, LegalSection } from "@/components/legal-page";
import { getLegalInfo, legalValue } from "@/lib/legal";

export const metadata: Metadata = {
  title: "Aviso de uso de inteligencia artificial",
  description:
    "Transparencia sobre el uso de herramientas de inteligencia artificial en el desarrollo de Kiosco Matoba 24HS.",
  alternates: { canonical: "/ia" },
};

export const dynamic = "force-dynamic";

export default async function AiNoticePage() {
  const store = await getLegalInfo();

  return (
    <LegalPage
      eyebrow="Transparencia y Responsabilidad"
      title="Aviso de uso de inteligencia artificial"
      lead="Declaración voluntaria de transparencia, actualizada el 27 de noviembre de 2026."
    >
      <LegalSection id="que-es" title="1. Qué se usó">
        <p>
          Este sitio y su panel administrativo fueron desarrollados con asistencia de herramientas
          de inteligencia artificial para generar y revisar código, textos y diseño. Todo el
          resultado fue revisado, probado y puesto en operación por el responsable del negocio, que
          conserva la decisión final sobre precios, catálogo, contenidos y atención a los clientes.
        </p>
      </LegalSection>

      <LegalSection id="limites" title="2. Límites del uso">
        <LegalList
          items={[
            "No se utilizan imágenes, voces ni representaciones sintéticas de personas reales. Las fotos de productos provienen del catálogo del local o de fuentes autorizadas y se cargan manualmente.",
            "No hay asistentes conversacionales que se hagan pasar por personas: las consultas y confirmaciones se responden por WhatsApp desde el local.",
            "No se toman decisiones automatizadas sobre personas que produzcan efectos jurídicos o similares. Los límites automáticos de intentos de acceso o pedidos son medidas de seguridad, revisables por el responsable ante un reclamo.",
            "Los datos personales de los clientes no se utilizan para entrenar modelos de inteligencia artificial ni se ceden con ese fin.",
          ]}
        />
      </LegalSection>

      <LegalSection id="responsabilidad" title="3. Responsabilidad y derechos">
        <p>
          El responsable del sitio responde por los contenidos publicados y por el tratamiento de
          los datos personales conforme la{" "}
          <a href="/privacidad" className="accent-text underline">
            política de privacidad
          </a>{" "}
          y los{" "}
          <a href="/terminos" className="accent-text underline">
            términos y condiciones
          </a>
          . La asistencia de IA no exime de las obligaciones legales ni de la supervisión humana.
          Las marcas y logotipos de terceros mencionados pertenecen a sus titulares y se usan con
          fines informativos, sin implicar patrocinio ni relación comercial.
        </p>
      </LegalSection>

      <LegalSection id="cambios" title="4. Cambios normativos">
        <p>
          A la fecha de este aviso no existe en la Argentina una norma vigente que exija etiquetar
          el código fuente de un sitio desarrollado con IA. Existen proyectos de ley sobre
          identificación de contenidos sintéticos; si se sancionan o se publican nuevas
          obligaciones, este aviso y los contenidos del sitio se actualizarán para cumplirlas.
        </p>
      </LegalSection>

      <LegalSection id="contacto" title="5. Contacto">
        <p>
          Preguntas sobre este aviso: {legalValue(store.email)} · WhatsApp{" "}
          {store.whatsapp ? `+${store.whatsapp}` : legalValue(null)} · {store.address}.
        </p>
      </LegalSection>
    </LegalPage>
  );
}
