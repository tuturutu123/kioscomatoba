import type { Metadata } from "next";
import { LegalList, LegalPage, LegalSection } from "@/components/legal-page";
import { getLegalInfo, legalValue, whatsappLink } from "@/lib/legal";

export const metadata: Metadata = {
  title: "Botón de arrepentimiento — cambios, devoluciones y reclamos",
  description:
    "Ejercé tu derecho de arrepentimiento en compras online a Kiosco Matoba 24HS sin registración previa, conforme Ley 24.240 y Disposición 954/2025.",
  alternates: { canonical: "/arrepentimiento" },
};

export const dynamic = "force-dynamic";

export default async function WithdrawalPage() {
  const store = await getLegalInfo();
  const message =
    "Hola! Quiero ejercer mi derecho de arrepentimiento / solicitar un cambio. Pedido N° (indicarlo): . Motivo: . Nombre: ";
  const wa = whatsappLink(store.whatsapp, message);

  return (
    <LegalPage
      eyebrow="Derecho del consumidor"
      title="Botón de arrepentimiento"
      lead="Disposición 954/2025 · Ley N° 24.240 art. 34 · Código Civil y Comercial art. 1.110. Documento actualizado el 27 de noviembre de 2026."
    >
      <LegalSection id="derecho" title="1. Tu derecho">
        <p>
          Si compraste en este sitio, tenés diez (10) días corridos desde que recibiste el
          producto o desde que se celebró el contrato, lo que ocurra último, para arrepentirte sin
          responsabilidad alguna y sin necesidad de dar una razón. No se requiere registración
          previa ni ningún trámite adicional.
        </p>
      </LegalSection>

      <LegalSection id="solicitar" title="2. Cómo solicitarlo">
        <p>
          Escribinos por WhatsApp indicando el número de pedido (MTB-XXXX) y si querés revocar la
          compra o solicitar un cambio. También podés usar el correo de atención al consumidor. Si
          el producto ya fue entregado, coordinamos la devolución del mismo modo en que se entregó.
        </p>
        <div className="flex flex-col gap-2 sm:flex-row">
          {wa && (
            <a
              href={wa}
              target="_blank"
              rel="noopener noreferrer"
              className="btn-primary inline-flex items-center justify-center rounded-lg px-5 py-3 text-sm font-bold"
            >
              Solicitar arrepentimiento por WhatsApp
            </a>
          )}
          {store.email && (
            <a
              href={`mailto:${store.email}?subject=${encodeURIComponent("Solicitud de arrepentimiento / cambio")}`}
              className="btn-outline inline-flex items-center justify-center rounded-lg px-5 py-3 text-sm font-bold"
            >
              Escribir por email
            </a>
          )}
        </div>
        {!wa && !store.email && (
          <p className="promo-text text-xs font-semibold">{legalValue(null)}</p>
        )}
      </LegalSection>

      <LegalSection id="excepciones" title="3. Excepciones">
        <p>El derecho de arrepentimiento no se aplica, conforme la normativa vigente, a:</p>
        <LegalList
          items={[
            "Productos perecederos o de rápido deterioro, como hielo o alimentos frescos, y demás bienes que por su naturaleza no puedan devolverse (por ejemplo, bebidas y snacks una vez entregados).",
            "Productos que hayan sido utilizados o consumidos con posterioridad a la compra.",
            "Productos personalizados o fabricados según indicaciones del consumidor.",
            "Compras realizadas con fines de reventa o para integrar procesos productivos o comerciales.",
            "Los restantes supuestos del artículo 1.116 del Código Civil y Comercial de la Nación, salvo pacto en contrario.",
          ]}
        />
        <p>
          Sin perjuicio de lo anterior, si el producto tiene un defecto o no es lo que se ofreció,
          podés reclamar la reparación, sustitución o devolución conforme la garantía legal de la
          Ley N° 24.240. La existencia de estas excepciones nunca se usa para limitar tus derechos
          irrenunciables.
        </p>
      </LegalSection>

      <LegalSection id="reintegro" title="4. Reintegros y plazos">
        <p>
          Una vez evaluada la solicitud, el reintegro se realiza por el mismo medio de pago acordado
          con el local, dentro de los plazos legales. El local confirmará por WhatsApp o email la
          forma y el momento de la devolución del producto, si corresponde.
        </p>
      </LegalSection>

      <LegalSection id="reclamos" title="5. Reclamos y botón de baja de servicio">
        <p>
          Para consultas o reclamos relacionados con tu compra, usá los mismos canales. Si el
          reclamo es por tus datos personales, indicalo en el mensaje y se tramitará conforme la
          política de privacidad. Podés acudir además a la autoridad de defensa del consumidor de
          tu provincia o a la AAIP, según corresponda; este sitio no impide ni condiciona ese
          derecho.
        </p>
        <p>
          En este sitio se venden productos, no servicios por suscripción, por lo que no existe un
          servicio contratado que requiera el &ldquo;botón de baja de servicio&rdquo;. Si se
          incorporara un servicio de ese tipo, se publicaría un enlace específico, sin exigir
          registración previa.
        </p>
      </LegalSection>
    </LegalPage>
  );
}
