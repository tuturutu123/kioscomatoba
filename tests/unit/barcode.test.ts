import { describe, expect, it } from "vitest";
import { isValidBarcode, normalizeBarcode, parseBarcode } from "@/lib/barcode";

describe("normalizeBarcode", () => {
  it("quita espacios, NBSP y guiones que agregan los lectores USB", () => {
    expect(normalizeBarcode(" 77912345 67890 ")).toBe("7791234567890");
    expect(normalizeBarcode("779-1234-567890")).toBe("7791234567890");
    expect(normalizeBarcode("779\u00a01234567890")).toBe("7791234567890");
  });

  it("devuelve cadena vacía para valores que no son texto", () => {
    expect(normalizeBarcode(undefined)).toBe("");
    expect(normalizeBarcode(null)).toBe("");
    expect(normalizeBarcode(7791234567890)).toBe("");
  });
});

describe("isValidBarcode", () => {
  it("acepta EAN-8, UPC-A (12) y EAN-13", () => {
    expect(isValidBarcode("77912345")).toBe(true);
    expect(isValidBarcode("012345678905")).toBe(true);
    expect(isValidBarcode("7791234567890")).toBe(true);
  });

  it("rechaza largos no soportados y caracteres no numéricos", () => {
    expect(isValidBarcode("1234567")).toBe(false);
    expect(isValidBarcode("12345678901234")).toBe(false);
    expect(isValidBarcode("779123456789A")).toBe(false);
    expect(isValidBarcode("")).toBe(false);
  });
});

describe("parseBarcode", () => {
  it("normaliza y valida en un solo paso", () => {
    expect(parseBarcode(" 779 1234567890 ")).toBe("7791234567890");
    expect(parseBarcode("abc")).toBeNull();
    expect(parseBarcode("123")).toBeNull();
  });
});
