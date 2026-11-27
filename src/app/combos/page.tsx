import { getActiveCombos, getStoreConfig } from "@/lib/catalog";
import { ComboCard } from "@/components/combo-card";
import { AlcoholNotice } from "@/components/alcohol-notice";
import { MessageCircle } from "lucide-react";

export const dynamic = "force-dynamic";

export const metadata = {
  title: "Combos y promociones | Kiosco Matoba 24HS",
  description: "Combos y ofertas vigentes del kiosco Matoba en Villa María.",
};

export default async function CombosPage() {
  const [combos, store] = await Promise.all([getActiveCombos(), getStoreConfig()]);
  const whatsapp = store?.whatsappNumber;

  return (
    <div className="mx-auto max-w-7xl px-4 py-7 sm:py-12">
      <div className="anim-fade-in mb-5 sm:mb-8">
        <span className="promo-text text-xs font-black uppercase tracking-widest">Promociones</span>
        <h1 className="text-2xl font-black sm:text-4xl">Combos y ofertas</h1>
        <p className="muted-text mt-1 text-xs sm:mt-2 sm:text-sm">
          Precios especiales vigentes hoy en Bv. Sarmiento 1898, Villa María.
        </p>
      </div>
      <AlcoholNotice className="mb-5 text-center sm:mb-8" />
      {combos.length > 0 ? (
        <div className="snap-row -mx-4 px-4 pb-2 sm:mx-0 sm:grid sm:grid-cols-2 sm:overflow-visible sm:px-0 sm:pb-0 lg:grid-cols-2">
          {combos.map((combo) => (
            <div key={combo.id} className="w-[86vw] max-w-xl sm:w-auto sm:max-w-none">
              <ComboCard combo={combo} />
            </div>
          ))}
        </div>
      ) : (
        <div className="surface-card rounded-2xl p-12 text-center">
          <p className="text-lg font-bold">No hay combos activos por ahora</p>
          <p className="muted-text mt-2 text-sm">Preguntanos por WhatsApp, siempre tenemos algo nuevo.</p>
        </div>
      )}
      {whatsapp && (
        <div className="mt-10 text-center">
          <a
            href={`https://wa.me/${whatsapp.replace(/\D/g, "")}`}
            target="_blank"
            rel="noopener noreferrer"
            className="btn-outline inline-flex items-center gap-2 rounded-lg px-5 py-2.5 text-sm font-bold"
          >
            <MessageCircle size={16} /> Consultar promociones
          </a>
        </div>
      )}
    </div>
  );
}
