import { describe, expect, it } from "vitest";
import {
  decodeCsv,
  detectDelimiter,
  parseImportCsv,
  parsePriceToCents,
  parseStock,
  planImport,
  type ExistingProduct,
  type ParsedImportRow,
} from "@/lib/product-import";

const encode = (text: string) => new TextEncoder().encode(text);

describe("parsePriceToCents", () => {
  it("interpreta formatos argentinos y anglosajones", () => {
    expect(parsePriceToCents("1250,50")).toBe(125050);
    expect(parsePriceToCents("$1.250,50")).toBe(125050);
    expect(parsePriceToCents("1250.50")).toBe(125050);
    expect(parsePriceToCents("1,250")).toBe(125000);
    expect(parsePriceToCents("900")).toBe(90000);
  });

  it("devuelve null para valores vacíos o inválidos", () => {
    expect(parsePriceToCents("")).toBeNull();
    expect(parsePriceToCents("-10")).toBeNull();
    expect(parsePriceToCents("gratis")).toBeNull();
  });
});

describe("parseStock", () => {
  it("acepta enteros no negativos y descarta el resto", () => {
    expect(parseStock("24")).toBe(24);
    expect(parseStock("0")).toBe(0);
    expect(parseStock("1.000")).toBe(1000);
    expect(parseStock("")).toBeNull();
    expect(parseStock("-3")).toBeNull();
    expect(parseStock("2,5")).toBeNull();
  });
});

describe("decodeCsv y detectDelimiter", () => {
  it("cae a windows-1252 cuando el archivo no es UTF-8", () => {
    const latin1 = Uint8Array.from([0x63, 0x6f, 0x64, 0x69, 0x67, 0x6f, 0x3b, 0x6e, 0xf1]);
    expect(decodeCsv(latin1)).toBe("codigo;n\u00f1");
  });

  it("elige el separador con más apariciones en el encabezado", () => {
    expect(detectDelimiter("codigo;nombre;precio\n1;a;2")).toBe(";");
    expect(detectDelimiter("codigo,nombre,precio\n1,a,2")).toBe(",");
  });
});

describe("parseImportCsv", () => {
  it("mapea encabezados flexibles separados por punto y coma", () => {
    const csv = [
      "EAN;Descripción;Precio venta;Rubro;Cantidad",
      "7791234567890;Alfajor Triple;1250,50;Alfajores;24",
      "7791234567891;Gaseosa 500 ml;900;Gaseosas;12",
    ].join("\n");

    const parsed = parseImportCsv(encode(csv));
    expect(parsed.errors).toEqual([]);
    expect(parsed.skipped).toEqual([]);
    expect(parsed.rows).toEqual([
      {
        line: 2,
        barcode: "7791234567890",
        name: "Alfajor Triple",
        priceCents: 125050,
        categoryName: "Alfajores",
        stock: 24,
      },
      {
        line: 3,
        barcode: "7791234567891",
        name: "Gaseosa 500 ml",
        priceCents: 90000,
        categoryName: "Gaseosas",
        stock: 12,
      },
    ]);
  });

  it("acepta comas, comillas y BOM, y omite códigos inválidos", () => {
    const csv = [
      "\uFEFFcodigo,nombre,precio,stock",
      '"7791234567890","Alfajor, triple",1250.50,5',
      "123,sin codigo valido,100,1",
    ].join("\n");

    const parsed = parseImportCsv(encode(csv));
    expect(parsed.rows).toHaveLength(1);
    expect(parsed.rows[0]).toMatchObject({ name: "Alfajor, triple", priceCents: 125050, stock: 5 });
    expect(parsed.skipped).toEqual([{ line: 3, message: "código inválido: 123" }]);
  });

  it("informa cuando no encuentra la columna de código", () => {
    const parsed = parseImportCsv(encode("nombre;precio\nAlfajor;120"));
    expect(parsed.rows).toEqual([]);
    expect(parsed.errors[0]?.message).toMatch(/columna de código de barras/);
  });
});

describe("planImport", () => {
  const row = (overrides: Partial<ParsedImportRow> = {}): ParsedImportRow => ({
    line: 2,
    barcode: "7791234567890",
    name: "Alfajor",
    priceCents: 125050,
    categoryName: "Alfajores",
    stock: 10,
    ...overrides,
  });

  it("actualiza precio y stock cuando el código ya existe", () => {
    const existing = new Map<string, ExistingProduct>([
      ["7791234567890", { id: "prod-1", name: "Alfajor viejo" }],
    ]);
    const [decision] = planImport([row()], existing);
    expect(decision).toMatchObject({
      type: "update",
      productId: "prod-1",
      data: { price: 125050, stock: 10 },
    });
  });

  it("solo actualiza lo que vino informado y omite filas sin cambios", () => {
    const existing = new Map<string, ExistingProduct>([
      ["7791234567890", { id: "prod-1", name: "Alfajor viejo" }],
    ]);
    const [onlyStock] = planImport([row({ priceCents: null })], existing);
    expect(onlyStock).toMatchObject({ type: "update", data: { stock: 10 } });

    const [nothing] = planImport([row({ priceCents: null, stock: null })], existing);
    expect(nothing).toMatchObject({ type: "skip", reason: "sin precio ni stock para actualizar" });
  });

  it("crea productos nuevos con categoría General por defecto", () => {
    const [decision] = planImport([row({ categoryName: null })], new Map());
    expect(decision).toMatchObject({
      type: "create",
      name: "Alfajor",
      priceCents: 125050,
      stock: 10,
      categoryName: "General",
    });
  });

  it("omite productos nuevos sin nombre o sin precio", () => {
    expect(planImport([row({ name: null })], new Map())[0]).toMatchObject({
      type: "skip",
      reason: "producto nuevo sin nombre",
    });
    expect(planImport([row({ priceCents: null })], new Map())[0]).toMatchObject({
      type: "skip",
      reason: "producto nuevo sin precio",
    });
  });
});
