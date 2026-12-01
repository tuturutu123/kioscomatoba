import { NextResponse, type NextRequest } from "next/server";
import { requireAdmin } from "@/lib/admin-api";
import { parseBarcode } from "@/lib/barcode";
import { lookupBarcodeSuggestion } from "@/lib/open-food-facts";
import { prisma } from "@/lib/prisma";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

type Context = { params: Promise<{ code: string }> };

export async function GET(request: NextRequest, context: Context) {
  const auth = await requireAdmin(request);
  if (!auth.ok) return auth.response;

  const { code } = await context.params;
  const barcode = parseBarcode(code);
  if (!barcode) {
    return NextResponse.json(
      { error: "Código inválido: usá EAN-8, UPC-A (12) o EAN-13" },
      { status: 400 },
    );
  }

  const product = await prisma.product.findUnique({
    where: { barcode },
    include: { category: { select: { id: true, name: true } } },
  });

  if (product) {
    return NextResponse.json({ found: true, product });
  }

  // Sin coincidencia local: se intenta prellenar desde Open Food Facts.
  // Si no hay internet o el código no figura, se responde igual sin fallar.
  const suggestion = await lookupBarcodeSuggestion(barcode);
  return NextResponse.json({ found: false, barcode, suggestion });
}
