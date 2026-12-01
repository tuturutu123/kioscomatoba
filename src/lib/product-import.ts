import { isValidBarcode, normalizeBarcode } from "@/lib/barcode";

export type ParsedImportRow = {
  line: number;
  barcode: string;
  name: string | null;
  priceCents: number | null;
  categoryName: string | null;
  stock: number | null;
};

export type ImportIssue = { line: number; message: string };

export type ParsedCsv = {
  rows: ParsedImportRow[];
  skipped: ImportIssue[];
  errors: ImportIssue[];
};

export type ExistingProduct = { id: string; name: string };

export type ImportDecision =
  | {
      type: "create";
      row: ParsedImportRow;
      name: string;
      priceCents: number;
      stock: number;
      categoryName: string;
    }
  | {
      type: "update";
      row: ParsedImportRow;
      productId: string;
      name: string;
      data: { price?: number; stock?: number };
    }
  | { type: "skip"; row: ParsedImportRow; reason: string };

/** Minúsculas, sin acentos y con separadores colapsados para comparar encabezados. */
export function normalizeHeader(value: string): string {
  return value
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, " ")
    .trim();
}

const HEADER_ALIASES: Record<keyof ImportColumns, string[]> = {
  barcode: [
    "codigo",
    "codigo de barras",
    "codigo barras",
    "codigo barra",
    "cod barras",
    "barcode",
    "ean",
    "ean 13",
    "ean13",
    "upc",
  ],
  name: ["nombre", "descripcion", "producto", "detalle", "nombre producto"],
  price: ["precio", "precio venta", "precio final", "pvp", "importe", "valor"],
  category: ["categoria", "rubro", "seccion", "departamento"],
  stock: ["stock", "cantidad", "existencias", "unidades"],
};

type ImportColumns = {
  barcode: number;
  name: number;
  price: number;
  category: number;
  stock: number;
};

function matchColumn(header: string, aliases: string[]): boolean {
  const normalized = normalizeHeader(header);
  return aliases.some((alias) => normalizeHeader(alias) === normalized);
}

export function decodeCsv(bytes: Uint8Array): string {
  try {
    return new TextDecoder("utf-8", { fatal: true }).decode(bytes);
  } catch {
    // Exportaciones de sistemas de gestión argentinos suelen venir en Latin-1.
    return new TextDecoder("windows-1252").decode(bytes);
  }
}

export function detectDelimiter(text: string): string {
  const header = text.split(/\r?\n/).find((line) => line.trim()) ?? "";
  const semicolons = (header.match(/;/g) ?? []).length;
  const commas = (header.match(/,/g) ?? []).length;
  return semicolons >= commas ? ";" : ",";
}

/** Parser CSV mínimo con comillas dobles y separador configurable. */
export function parseDelimited(text: string, delimiter: string): string[][] {
  const rows: string[][] = [];
  let row: string[] = [];
  let field = "";
  let quoted = false;

  const source = text.replace(/\r\n?/g, "\n");
  for (let index = 0; index < source.length; index += 1) {
    const char = source[index]!;
    if (quoted) {
      if (char === '"') {
        if (source[index + 1] === '"') {
          field += '"';
          index += 1;
        } else {
          quoted = false;
        }
      } else {
        field += char;
      }
      continue;
    }
    if (char === '"') {
      quoted = true;
    } else if (char === delimiter) {
      row.push(field);
      field = "";
    } else if (char === "\n") {
      row.push(field);
      rows.push(row);
      row = [];
      field = "";
    } else {
      field += char;
    }
  }
  if (field !== "" || row.length > 0) {
    row.push(field);
    rows.push(row);
  }
  return rows;
}

/** Acepta "$1.250,50", "1250.50", "1,250" y variantes habituales. */
export function parsePriceToCents(raw: string): number | null {
  const cleaned = raw.replace(/[^\d.,-]/g, "").trim();
  if (!cleaned) return null;

  const lastComma = cleaned.lastIndexOf(",");
  const lastDot = cleaned.lastIndexOf(".");
  let normalized: string;
  if (lastComma >= 0 && lastDot >= 0) {
    normalized =
      lastComma > lastDot
        ? cleaned.replace(/\./g, "").replace(",", ".")
        : cleaned.replace(/,/g, "");
  } else if (lastComma >= 0) {
    const decimals = cleaned.length - lastComma - 1;
    normalized = decimals <= 2 ? cleaned.replace(",", ".") : cleaned.replace(/,/g, "");
  } else if (lastDot >= 0) {
    const decimals = cleaned.length - lastDot - 1;
    normalized = decimals <= 2 ? cleaned : cleaned.replace(/\./g, "");
  } else {
    normalized = cleaned;
  }

  const value = Number(normalized);
  if (!Number.isFinite(value) || value < 0) return null;
  return Math.round(value * 100);
}

export function parseStock(raw: string): number | null {
  const cleaned = raw.replace(/[\s\u00a0]/g, "");
  if (!cleaned) return null;
  // Se aceptan separadores de miles ("1.000"), pero no decimales ("2,5"): el
  // stock es entero y redondear en silencio sería peor que omitir la fila.
  const digits = /^\d{1,3}([.,]\d{3})+$/.test(cleaned)
    ? cleaned.replace(/[.,]/g, "")
    : cleaned;
  if (!/^\d+$/.test(digits)) return null;
  const value = Number(digits);
  return Number.isSafeInteger(value) && value >= 0 ? value : null;
}

export function parseImportCsv(bytes: Uint8Array): ParsedCsv {
  const text = decodeCsv(bytes).replace(/^\uFEFF/, "");
  const table = parseDelimited(text, detectDelimiter(text));
  const skipped: ImportIssue[] = [];
  const errors: ImportIssue[] = [];

  if (table.length === 0) {
    return { rows: [], skipped, errors: [{ line: 1, message: "El archivo está vacío" }] };
  }

  let headerIndex = -1;
  let columns: ImportColumns | null = null;
  for (let index = 0; index < Math.min(table.length, 5); index += 1) {
    const row = table[index]!;
    const barcode = row.findIndex((cell) => matchColumn(cell, HEADER_ALIASES.barcode));
    if (barcode < 0) continue;
    headerIndex = index;
    columns = {
      barcode,
      name: row.findIndex((cell) => matchColumn(cell, HEADER_ALIASES.name)),
      price: row.findIndex((cell) => matchColumn(cell, HEADER_ALIASES.price)),
      category: row.findIndex((cell) => matchColumn(cell, HEADER_ALIASES.category)),
      stock: row.findIndex((cell) => matchColumn(cell, HEADER_ALIASES.stock)),
    };
    break;
  }

  if (!columns) {
    return {
      rows: [],
      skipped,
      errors: [
        {
          line: 1,
          message:
            "No se encontró una columna de código de barras (codigo, barcode o ean)",
        },
      ],
    };
  }

  const rows: ParsedImportRow[] = [];
  for (let index = headerIndex + 1; index < table.length; index += 1) {
    const row = table[index]!;
    if (row.every((cell) => cell.trim() === "")) continue;
    const line = index + 1;
    const cell = (column: number) => (column >= 0 ? (row[column] ?? "").trim() : "");

    const rawBarcode = cell(columns.barcode);
    const barcode = normalizeBarcode(rawBarcode);
    if (!barcode) {
      skipped.push({ line, message: "sin código de barras" });
      continue;
    }
    if (!isValidBarcode(barcode)) {
      skipped.push({ line, message: `código inválido: ${rawBarcode}` });
      continue;
    }

    rows.push({
      line,
      barcode,
      name: cell(columns.name) || null,
      priceCents: columns.price >= 0 ? parsePriceToCents(cell(columns.price)) : null,
      categoryName: cell(columns.category) || null,
      stock: columns.stock >= 0 ? parseStock(cell(columns.stock)) : null,
    });
  }

  return { rows, skipped, errors };
}

/**
 * Decide qué hacer con cada fila sin tocar la base: existe → actualiza precio
 * y/o stock; no existe → crea (nombre y precio obligatorios).
 */
export function planImport(
  rows: ParsedImportRow[],
  existingByBarcode: Map<string, ExistingProduct>,
): ImportDecision[] {
  return rows.map((row) => {
    const current = existingByBarcode.get(row.barcode);
    if (current) {
      const data: { price?: number; stock?: number } = {};
      if (row.priceCents !== null) data.price = row.priceCents;
      if (row.stock !== null) data.stock = row.stock;
      if (Object.keys(data).length === 0) {
        return {
          type: "skip",
          row,
          reason: "sin precio ni stock para actualizar",
        };
      }
      return { type: "update", row, productId: current.id, name: current.name, data };
    }

    if (!row.name) {
      return { type: "skip", row, reason: "producto nuevo sin nombre" };
    }
    if (row.priceCents === null) {
      return { type: "skip", row, reason: "producto nuevo sin precio" };
    }
    return {
      type: "create",
      row,
      name: row.name,
      priceCents: row.priceCents,
      stock: row.stock ?? 0,
      categoryName: row.categoryName ?? "General",
    };
  });
}
