import { afterEach, describe, expect, it, vi } from "vitest";
import { getAppOrigin } from "@/lib/providers/config";

afterEach(() => {
  vi.unstubAllEnvs();
});

describe("getAppOrigin", () => {
  it("prefers the configured public URL and strips trailing slashes", () => {
    vi.stubEnv("NEXT_PUBLIC_APP_URL", "https://top2000.example///");
    const request = new Request("https://evil.example/api/auth/spotify", {
      headers: { host: "evil.example", "x-forwarded-host": "evil.example" },
    });
    expect(getAppOrigin(request)).toBe("https://top2000.example");
  });

  it("refuses to derive the origin from request headers in production", () => {
    vi.stubEnv("NEXT_PUBLIC_APP_URL", "");
    vi.stubEnv("NODE_ENV", "production");
    const request = new Request("https://evil.example/api/auth/spotify", {
      headers: { host: "evil.example", "x-forwarded-host": "evil.example" },
    });
    expect(() => getAppOrigin(request)).toThrow("NEXT_PUBLIC_APP_URL must be configured in production");
  });

  it("still allows request-derived origins in development", () => {
    vi.stubEnv("NEXT_PUBLIC_APP_URL", "");
    vi.stubEnv("NODE_ENV", "development");
    const request = new Request("http://localhost:3000/api/auth/spotify", {
      headers: { host: "localhost:3000" },
    });
    expect(getAppOrigin(request)).toBe("http://localhost:3000");
  });
});
