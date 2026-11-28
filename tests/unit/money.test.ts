import { describe, expect, it } from "vitest";
import { discountPercent, formatARS } from "@/lib/money";

describe("money", () => {
  it("formatea centavos ARS sin decimales", () => {
    expect(formatARS(150000)).toMatch(/\$[\s\u00a0]*1\.500/);
    expect(formatARS(1500)).toMatch(/\$[\s\u00a0]*15/);
    expect(formatARS(0)).toMatch(/\$[\s\u00a0]*0/);
  });

  it("calcula descuentos y evita porcentajes negativos", () => {
    expect(discountPercent(7500, 10000)).toBe(25);
    expect(discountPercent(10000, 7500)).toBe(0);
    expect(discountPercent(1000, null)).toBe(0);
    expect(discountPercent(1000, 1000)).toBe(0);
  });
});
