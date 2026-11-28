import { describe, expect, it } from "vitest";
import { isAllowedImageUrl, safeImageUrl } from "@/lib/image-url";

describe("isAllowedImageUrl", () => {
  it("acepta rutas locales y el host R2 configurado", () => {
    expect(isAllowedImageUrl("/productos/coca.png")).toBe(true);
    expect(isAllowedImageUrl("https://pub-unit.r2.dev/productos/coca.png")).toBe(true);
  });

  it("acepta el sufijo R2 y el host de Google permitido", () => {
    expect(isAllowedImageUrl("https://cualquiera.r2.dev/x.webp")).toBe(true);
    expect(isAllowedImageUrl("https://lh3.googleusercontent.com/a/avatar.png")).toBe(true);
  });

  it("rechaza protocolos, hosts ajenos y URLs relativas al esquema", () => {
    expect(isAllowedImageUrl("//evil.com/x.png")).toBe(false);
    expect(isAllowedImageUrl("http://pub-unit.r2.dev/x.png")).toBe(false);
    expect(isAllowedImageUrl("https://evil.com/x.png")).toBe(false);
    expect(isAllowedImageUrl("javascript:alert(1)")).toBe(false);
    expect(isAllowedImageUrl("https://evil.com/?u=https://pub-unit.r2.dev/x.png")).toBe(false);
    expect(isAllowedImageUrl("")).toBe(false);
    expect(isAllowedImageUrl(null)).toBe(false);
  });

  it("safeImageUrl siempre devuelve una URL segura", () => {
    expect(safeImageUrl("https://evil.com/x.png")).toBe("/placeholder.svg");
    expect(safeImageUrl("https://pub-unit.r2.dev/ok.png")).toBe(
      "https://pub-unit.r2.dev/ok.png",
    );
  });
});
