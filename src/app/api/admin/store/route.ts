import { NextResponse, type NextRequest } from "next/server";
import { auditAdmin, readAdminJson, requireAdmin } from "@/lib/admin-api";
import { storeUpdateSchema } from "@/lib/admin-validation";
import { prisma } from "@/lib/prisma";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

export async function PATCH(request: NextRequest) {
  const auth = await requireAdmin(request);
  if (!auth.ok) return auth.response;

  const body = await readAdminJson(storeUpdateSchema, request);
  if (!body.ok) return body.response;
  const input = body.data;

  const current = await prisma.storeConfig.findFirst();
  const config = current
    ? await prisma.storeConfig.update({
        where: { id: current.id },
        data: {
          whatsappNumber: input.whatsappNumber.replace(/\D/g, ""),
          address: input.address,
          mapsUrl: input.mapsUrl,
          instagramUrl: input.instagramUrl,
          commercialEmail: input.commercialEmail,
          googleReviewUrl: input.googleReviewUrl,
          deliveryFee: input.deliveryFee,
          deliveryEnabled: input.deliveryEnabled,
          deliveryHours: input.deliveryHours,
          transferAlias: input.transferAlias,
          maintenanceMode: input.maintenanceMode,
          legalName: input.legalName,
          cuit: input.cuit,
          supportEmail: input.supportEmail,
        },
      })
    : await prisma.storeConfig.create({
        data: {
          id: "store-config-matoba",
          whatsappNumber: input.whatsappNumber.replace(/\D/g, ""),
          address: input.address,
          mapsUrl: input.mapsUrl,
          instagramUrl: input.instagramUrl,
          commercialEmail: input.commercialEmail,
          googleReviewUrl: input.googleReviewUrl,
          deliveryFee: input.deliveryFee,
          deliveryEnabled: input.deliveryEnabled,
          deliveryHours: input.deliveryHours,
          transferAlias: input.transferAlias,
          maintenanceMode: input.maintenanceMode,
          legalName: input.legalName,
          cuit: input.cuit,
          supportEmail: input.supportEmail,
        },
      });

  await auditAdmin({
    user: auth.user,
    ip: auth.ip,
    action: "STORE_CONFIG_UPDATE",
    entity: "StoreConfig",
    entityId: config.id,
    metadata: {
      deliveryFee: config.deliveryFee,
      deliveryEnabled: config.deliveryEnabled,
      maintenanceMode: config.maintenanceMode,
    },
  });

  return NextResponse.json({ ok: true, config });
}
