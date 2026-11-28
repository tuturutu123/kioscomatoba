import { StoreManager } from "@/components/admin/store-manager";
import { prisma } from "@/lib/prisma";

export const dynamic = "force-dynamic";

export default async function AdminConfigPage() {
  const store = await prisma.storeConfig.findFirst();

  return (
    <StoreManager
      initial={{
        whatsappNumber: store?.whatsappNumber ?? "",
        address: store?.address ?? "Bv. Sarmiento 1898, Villa María, Córdoba",
        mapsUrl: store?.mapsUrl ?? null,
        instagramUrl: store?.instagramUrl ?? null,
        commercialEmail: store?.commercialEmail ?? null,
        googleReviewUrl: store?.googleReviewUrl ?? null,
        deliveryFee: store?.deliveryFee ?? 0,
        deliveryEnabled: store?.deliveryEnabled ?? true,
        deliveryHours: store?.deliveryHours ?? "Abierto 24 horas, todos los días",
        transferAlias: store?.transferAlias ?? null,
        maintenanceMode: store?.maintenanceMode ?? false,
        legalName: store?.legalName ?? null,
        cuit: store?.cuit ?? null,
        supportEmail: store?.supportEmail ?? null,
      }}
    />
  );
}
