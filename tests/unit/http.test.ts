import { afterEach, describe, expect, it, vi } from "vitest";
import type { NextRequest } from "next/server";
import { getClientIp } from "@/lib/http";

function request(headers: Record<string, string>): NextRequest {
  return { headers: new Headers(headers) } as unknown as NextRequest;
}

afterEach(() => vi.unstubAllEnvs());

describe("getClientIp", () => {
  it("confía en cf-connecting-ip solo con TRUST_CLOUDFLARE=1", () => {
    vi.stubEnv("TRUST_CLOUDFLARE", "1");
    expect(getClientIp(request({ "cf-connecting-ip": "203.0.113.7", "x-forwarded-for": "1.2.3.4" }))).toBe(
      "203.0.113.7",
    );
  });

  it("descarta IPs inválidas y spoofing trivial", () => {
    vi.stubEnv("TRUST_CLOUDFLARE", "1");
    vi.stubEnv("NODE_ENV", "production");
    expect(getClientIp(request({ "cf-connecting-ip": "127.10.-68.4" }))).toBe("unknown");
    expect(getClientIp(request({ "x-forwarded-for": "1.2.3.4" }))).toBe("unknown");
  });

  it("acepta el primer x-forwarded-for válido solo con TRUST_PROXY=1", () => {
    vi.stubEnv("TRUST_PROXY", "1");
    expect(
      getClientIp(request({ "x-forwarded-for": "198.51.100.9, 10.0.0.1" })),
    ).toBe("198.51.100.9");
    expect(getClientIp(request({ "x-real-ip": "192.0.2.44" }))).toBe("192.0.2.44");
  });

  it("sin marcas en producción falla cerrado a unknown", () => {
    vi.stubEnv("NODE_ENV", "production");
    expect(
      getClientIp(
        request({ "cf-connecting-ip": "203.0.113.7", "x-forwarded-for": "1.2.3.4" }),
      ),
    ).toBe("unknown");
  });
});
