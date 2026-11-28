import { getStoreConfig } from "@/lib/catalog";

export const DEFAULT_ADDRESS =
  "Bv. Sarmiento 1898 (esquina Ituzaingó), Villa María, Córdoba X5900";

export const PENDING_DATA =
  "Pendiente de completar en el panel de administración antes de publicar.";

/**
 * Datos del proveedor exigidos por la Res. 270/2020 (Mercosur 37/2019),
 * la Ley 24.240 y la Ley 25.326. Se editan en /admin/configuracion.
 */
export async function getLegalInfo() {
  const store = await getStoreConfig();
  return {
    commercialName: "Kiosco Matoba 24HS",
    legalName: store?.legalName?.trim() || null,
    cuit: store?.cuit?.trim() || null,
    address: store?.address?.trim() || DEFAULT_ADDRESS,
    email: store?.supportEmail?.trim() || null,
    whatsapp: store?.whatsappNumber?.replace(/\D/g, "") || null,
    deliveryHours: store?.deliveryHours?.trim() || null,
    instagramUrl: "https://www.instagram.com/kiosco.matoba/",
    updatedAt: store?.updatedAt ?? new Date(),
  };
}

export function legalValue(value: string | null): string {
  const trimmed = value?.trim();
  return trimmed || PENDING_DATA;
}

export function whatsappLink(phone: string | null, message: string): string | null {
  if (!phone) return null;
  return `https://wa.me/${phone}?text=${encodeURIComponent(message)}`;
}
