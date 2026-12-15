import { createHash } from "node:crypto";
import { describe, expect, it } from "vitest";
import { createPkcePair, safeEqual } from "@/lib/auth/oauth";
import {
  OAUTH_TTL_SECONDS,
  SESSION_TTL_SECONDS,
  sealPayload,
  unsealPayload,
  type OAuthTransaction,
  type SessionPayload,
} from "@/lib/auth/session";

describe("encrypted session payloads", () => {
  it("round-trips a session without exposing its contents", async () => {
    const session: SessionPayload = {
      kind: "session",
      provider: "spotify",
      userId: "user-123",
      displayName: "Sam",
      accessToken: "super-secret-access-token",
      refreshToken: "super-secret-refresh-token",
      expiresAt: Date.now() + 3600_000,
    };

    const sealed = await sealPayload({ ...session }, SESSION_TTL_SECONDS);
    expect(sealed.split(".")).toHaveLength(5);
    expect(sealed).not.toContain("super-secret");
    expect(sealed).not.toContain("user-123");

    const opened = await unsealPayload<SessionPayload>(sealed);
    expect(opened).toMatchObject(session);
  });

  it("rejects tampered or empty tokens", async () => {
    const transaction: OAuthTransaction = {
      kind: "oauth",
      provider: "deezer",
      state: "state-abc",
      redirectUri: "https://app.test/api/auth/deezer/callback",
    };
    const sealed = await sealPayload({ ...transaction }, OAUTH_TTL_SECONDS);
    const parts = sealed.split(".");
    // Flip one character in the ciphertext.
    const tampered = `${parts[0]}.${parts[1]}.${parts[2].slice(0, -1)}${parts[2].endsWith("A") ? "B" : "A"}.${parts[3]}.${parts[4]}`;
    expect(await unsealPayload(tampered)).toBeNull();
    expect(await unsealPayload("")).toBeNull();
    expect(await unsealPayload("not-a-jwt")).toBeNull();

    const opened = await unsealPayload<OAuthTransaction>(sealed);
    expect(opened?.state).toBe("state-abc");
    expect(opened?.codeVerifier).toBeUndefined();
  });
});

describe("OAuth helpers", () => {
  it("builds a valid S256 PKCE pair", () => {
    const { verifier, challenge } = createPkcePair();
    expect(verifier.length).toBeGreaterThanOrEqual(43);
    expect(verifier).toMatch(/^[A-Za-z0-9_-]+$/);
    const expected = createHash("sha256").update(verifier).digest("base64url");
    expect(challenge).toBe(expected);
  });

  it("compares state values safely", () => {
    expect(safeEqual("abc", "abc")).toBe(true);
    expect(safeEqual("abc", "abd")).toBe(false);
    expect(safeEqual("abc", "abcd")).toBe(false);
    expect(safeEqual("", "a")).toBe(false);
  });
});
