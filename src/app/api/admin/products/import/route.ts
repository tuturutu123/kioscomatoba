import { NextResponse, type NextRequest } from "next/server";
import {
  auditAdmin,
  isUniqueConstraintError,
  requireAdmin,
  slugify,
} from "@/lib/admin-api";
import {
  normalizeHeader,
  parseImportCsv,
  planImport,
  type ExistingProduct,
  type ImportIssue,
} from "@/lib/product-import";
import { prisma } from "@/lib/prisma";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

const MAX_BYTES = 5 * 1024 * 1024;

export async function POST(request: NextRequest) {
  const auth = await requireAdmin(request);
  if (!auth.ok) return auth.response;

  let form: FormData;
  try {
    form = await request.formData();
  } catch {
    return NextResponse.json(
      { error: "Se esperaba un archivo CSV (multipart/form-data)" },
      { status: 400 },
    );
  }

  const file = form.get("file");
  if (!file || typeof file === "string" || typeof file.arrayBuffer !== "function") {
    return NextResponse.json({ error: "Adjuntá un archivo .csv" }, { status: 400 });
  }
  if (file.size === 0) {
    return NextResponse.json({ error: "El archivo está vacío" }, { status: 400 });
  }
  if (file.size > MAX_BYTES) {
    return NextResponse.json({ error: "El archivo supera los 5 MB" }, { status: 400 });
  }

  const parsed = parseImportCsv(new Uint8Array(await file.arrayBuffer()));
  if (parsed.rows.length === 0) {
    return NextResponse.json(
      {
        error: parsed.errors[0]?.message ?? "No se encontraron filas con código de barras",
        errors: parsed.errors,
        skipped: parsed.skipped.length,
        created: 0,
        updated: 0,
      },
      { status: 400 },
    );
  }

  const barcodes = [...new Set(parsed.rows.map((row) => row.barcode))];
  const existingProducts = await prisma.product.findMany({
    where: { barcode: { in: barcodes } },
    select: { id: true, name: true, barcode: true },
  });
  const existingByBarcode = new Map<string, ExistingProduct>();
  for (const product of existingProducts) {
    if (product.barcode) {
      existingByBarcode.set(product.barcode, { id: product.id, name: product.name });
    }
  }

  const decisions = planImport(parsed.rows, existingByBarcode);
  const categories = await prisma.category.findMany({ select: { id: true, name: true } });
  const categoryByName = new Map(categories.map((item) => [normalizeHeader(item.name), item.id]));
  let generalCategoryId: string | null = null;

  async function categoryIdFor(name: string): Promise<string> {
    const found = categoryByName.get(normalizeHeader(name));
    if (found) return found;
    if (generalCategoryId) return generalCategoryId;
    const general = await prisma.category.upsert({
      where: { slug: "general" },
      update: {},
      create: { name: "General", slug: "general", active: true, sortOrder: 999 },
      select: { id: true },
    });
    generalCategoryId = general.id;
    categoryByName.set(normalizeHeader("General"), general.id);
    return general.id;
  }

  let created = 0;
  let updated = 0;
  const skipped: ImportIssue[] = [...parsed.skipped];
  const errors: ImportIssue[] = [...parsed.errors];

  for (const decision of decisions) {
    if (decision.type === "skip") {
      skipped.push({ line: decision.row.line, message: decision.reason });
      continue;
    }
    try {
      if (decision.type === "update") {
        await prisma.product.update({
          where: { id: decision.productId },
          data: decision.data,
        });
        updated += 1;
        continue;
      }

      const categoryId = await categoryIdFor(decision.categoryName);
      const base = slugify(decision.name) || "producto";
      await prisma.product.create({
        data: {
          name: decision.name,
          slug: `${base}-${crypto.randomUUID().slice(0, 6)}`,
          barcode: decision.row.barcode,
          categoryId,
          price: decision.priceCents,
          stock: decision.stock,
          description: null,
          isActive: true,
        },
      });
      created += 1;
    } catch (error) {
      errors.push({
        line: decision.row.line,
        message: isUniqueConstraintError(error)
          ? `el código ${decision.row.barcode} ya existe`
          : "no se pudo guardar la fila",
      });
    }
  }

  await auditAdmin({
    user: auth.user,
    ip: auth.ip,
    action: "PRODUCT_IMPORT",
    entity: "Product",
    metadata: {
      created,
      updated,
      skipped: skipped.length,
      errors: errors.length,
      file: file.name.slice(0, 120),
    },
  });

  return NextResponse.json({
    ok: true,
    created,
    updated,
    skipped: skipped.length,
    errors,
  });
}
