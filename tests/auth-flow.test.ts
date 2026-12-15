import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { NextRequest } from "next/server";
import { GET as startOAuth } from "@/app/api/auth/[provider]/route";
import { GET as oauthCallback } from "@/app/api/auth/[provider]/callback/route";
import { POST as completeOAuth } from "@/app/api/auth/[provider]/complete/route";
import {
  OAUTH_COMPLETION_COOKIE,
  OAUTH_COOKIE,
  SESSION_COOKIE,
  unsealPayload,
  type OAuthCompletion,
  type OAuthTransaction,
  type SessionPayload,
} from "@/lib/auth/session";

const originalEnv = { ...process.env };

beforeEach(() => {
  process.env.SESSION_SECRET = "test-session-secret-0123456789abcdef";
  process.env.NEXT_PUBLIC_APP_URL = "https://app.test";
  process.env.SPOTIFY_CLIENT_ID = "spotify-client-id";
  process.env.DEEZER_APP_ID = "deezer-app-id";
  process.env.DEEZER_APP_SECRET = "deezer-app-secret";
});

afterEach(() => {
  vi.unstubAllGlobals();
  process.env = { ...originalEnv };
});

function cookieValue(response: Response, name: string): string | undefined {
  const headers = response.headers as Headers & { getSetCookie?: () => string[] };
  const rawCookies =
    typeof headers.getSetCookie === "function"
      ? headers.getSetCookie()
      : [response.headers.get("set-cookie") ?? ""];
  for (const raw of rawCookies) {
    const first = raw.split(";")[0] ?? "";
    const separator = first.indexOf("=");
    if (separator === -1) continue;
    if (first.slice(0, separator) === name) return first.slice(separator + 1);
  }
  return undefined;
}

function cookieHeader(cookies: Record<string, string>): string {
  return Object.entries(cookies)
    .map(([name, value]) => `${name}=${value}`)
    .join("; ");
}

function params(provider: string): { params: Promise<{ provider: string }> } {
  return { params: Promise.resolve({ provider }) };
}

function jsonResponse(body: unknown, status = 200): Response {
  return new Response(JSON.stringify(body), {
    status,
    headers: { "content-type": "application/json" },
  });
}

describe("OAuth start → callback hand-off → completion", () => {
  it("returns a Spotify authorize URL as JSON, hands off via an encrypted cookie, and completes the session", async () => {
    // 1. Start: JSON response + encrypted transaction cookie.
    const startRequest = new NextRequest("https://app.test/api/auth/spotify?format=json", {
      headers: { accept: "application/json" },
    });
    const startResponse = await startOAuth(startRequest, params("spotify"));
    expect(startResponse.status).toBe(200);
    expect(startResponse.headers.get("cache-control")).toBe("no-store");

    const startJson = (await startResponse.json()) as { authorizeUrl: string };
    const authorizeUrl = new URL(startJson.authorizeUrl);
    expect(authorizeUrl.origin).toBe("https://accounts.spotify.com");
    expect(authorizeUrl.pathname).toBe("/authorize");
    expect(authorizeUrl.searchParams.get("client_id")).toBe("spotify-client-id");
    expect(authorizeUrl.searchParams.get("redirect_uri")).toBe(
      "https://app.test/api/auth/spotify/callback",
    );
    expect(authorizeUrl.searchParams.get("code_challenge_method")).toBe("S256");
    expect(authorizeUrl.searchParams.get("code_challenge")).toBeTruthy();
    const state = authorizeUrl.searchParams.get("state");
    expect(state).toBeTruthy();

    const transactionCookie = cookieValue(startResponse, OAUTH_COOKIE);
    expect(transactionCookie).toBeTruthy();
    const transaction = await unsealPayload<OAuthTransaction>(transactionCookie);
    expect(transaction).toMatchObject({
      kind: "oauth",
      provider: "spotify",
      state,
    });
    expect(transaction?.codeVerifier).toBeTruthy();

    // 2. Callback: validates state, does no provider I/O, stores code in encrypted cookie.
    const fetchDuringCallback = vi.fn();
    vi.stubGlobal("fetch", fetchDuringCallback);
    const callbackRequest = new NextRequest(
      `https://app.test/api/auth/spotify/callback?code=spotify-code-123&state=${encodeURIComponent(state ?? "")}`,
      { headers: { cookie: cookieHeader({ [OAUTH_COOKIE]: transactionCookie ?? "" }) } },
    );
    const callbackResponse = await oauthCallback(callbackRequest, params("spotify"));
    expect(fetchDuringCallback).not.toHaveBeenCalled();
    expect(callbackResponse.status).toBe(307);
    expect(callbackResponse.headers.get("location")).toBe(
      "https://app.test/?auth=finishing&provider=spotify",
    );
    expect(cookieValue(callbackResponse, OAUTH_COOKIE)).toBe("");
    const completionCookie = cookieValue(callbackResponse, OAUTH_COMPLETION_COOKIE);
    expect(completionCookie).toBeTruthy();
    const completion = await unsealPayload<OAuthCompletion>(completionCookie);
    expect(completion).toMatchObject({
      kind: "oauth_completion",
      provider: "spotify",
      code: "spotify-code-123",
      redirectUri: "https://app.test/api/auth/spotify/callback",
    });
    expect(completion?.codeVerifier).toBe(transaction?.codeVerifier);

    // 3. Complete: exchanges the code and profile, clears completion cookie, sets session cookie.
    let tokenRequest: { url: string; body: URLSearchParams } | null = null;
    vi.stubGlobal(
      "fetch",
      vi.fn(async (input: Parameters<typeof fetch>[0], init?: RequestInit) => {
        const url = new URL(String(input));
        if (url.href === "https://accounts.spotify.com/api/token") {
          tokenRequest = { url: url.href, body: new URLSearchParams(String(init?.body ?? "")) };
          return jsonResponse({
            access_token: "access-token-1",
            refresh_token: "refresh-token-1",
            expires_in: 3600,
          });
        }
        if (url.pathname === "/v1/me") {
          return jsonResponse({ id: "listener-1", display_name: "Sam" });
        }
        throw new Error(`Unexpected fetch during completion: ${url.href}`);
      }),
    );

    const completeRequest = new NextRequest("https://app.test/api/auth/spotify/complete", {
      method: "POST",
      headers: { cookie: cookieHeader({ [OAUTH_COMPLETION_COOKIE]: completionCookie ?? "" }) },
    });
    const completeResponse = await completeOAuth(completeRequest, params("spotify"));
    expect(completeResponse.status).toBe(200);
    expect(await completeResponse.json()).toEqual({
      ok: true,
      provider: "spotify",
      accountName: "Sam",
    });
    expect(tokenRequest).not.toBeNull();
    expect(tokenRequest!.body.get("code")).toBe("spotify-code-123");
    expect(tokenRequest!.body.get("code_verifier")).toBe(transaction?.codeVerifier);
    expect(tokenRequest!.body.get("redirect_uri")).toBe(
      "https://app.test/api/auth/spotify/callback",
    );
    expect(tokenRequest!.body.get("client_secret")).toBeNull();
    expect(cookieValue(completeResponse, OAUTH_COMPLETION_COOKIE)).toBe("");

    const sessionCookie = cookieValue(completeResponse, SESSION_COOKIE);
    expect(sessionCookie).toBeTruthy();
    const session = await unsealPayload<SessionPayload>(sessionCookie);
    expect(session).toMatchObject({
      kind: "session",
      provider: "spotify",
      userId: "listener-1",
      displayName: "Sam",
      accessToken: "access-token-1",
      refreshToken: "refresh-token-1",
    });
    expect(session?.expiresAt).toBeGreaterThan(Date.now());

    // 4. Idempotent duplicate/refresh call: no completion cookie, but a valid session exists.
    const duplicateRequest = new NextRequest("https://app.test/api/auth/spotify/complete", {
      method: "POST",
      headers: { cookie: cookieHeader({ [SESSION_COOKIE]: sessionCookie ?? "" }) },
    });
    const duplicateResponse = await completeOAuth(duplicateRequest, params("spotify"));
    expect(duplicateResponse.status).toBe(200);
    expect(await duplicateResponse.json()).toMatchObject({
      ok: true,
      provider: "spotify",
      accountName: "Sam",
      alreadyConnected: true,
    });
  });

  it("rejects a callback with a mismatched state and clears auth cookies", async () => {
    const startRequest = new NextRequest("https://app.test/api/auth/spotify?format=json");
    const startResponse = await startOAuth(startRequest, params("spotify"));
    const authorizeUrl = new URL(
      ((await startResponse.json()) as { authorizeUrl: string }).authorizeUrl,
    );
    const transactionCookie = cookieValue(startResponse, OAUTH_COOKIE) ?? "";

    const callbackRequest = new NextRequest(
      `https://app.test/api/auth/spotify/callback?code=abc&state=${encodeURIComponent(
        authorizeUrl.searchParams.get("state") ?? "",
      )}tampered`,
      { headers: { cookie: cookieHeader({ [OAUTH_COOKIE]: transactionCookie }) } },
    );
    const callbackResponse = await oauthCallback(callbackRequest, params("spotify"));
    expect(callbackResponse.status).toBe(307);
    expect(callbackResponse.headers.get("location")).toBe(
      "https://app.test/?authError=invalid_state&provider=spotify",
    );
    expect(cookieValue(callbackResponse, OAUTH_COMPLETION_COOKIE)).toBe("");
    expect(cookieValue(callbackResponse, OAUTH_COOKIE)).toBe("");
  });

  it("starts a Deezer flow with the expected authorize URL and completes the hand-off", async () => {
    const startResponse = await startOAuth(
      new NextRequest("https://app.test/api/auth/deezer?format=json"),
      params("deezer"),
    );
    expect(startResponse.status).toBe(200);
    const { authorizeUrl } = (await startResponse.json()) as { authorizeUrl: string };
    const url = new URL(authorizeUrl);
    expect(url.origin).toBe("https://connect.deezer.com");
    expect(url.searchParams.get("app_id")).toBe("deezer-app-id");
    expect(url.searchParams.get("perms")).toBe("basic_access,offline_access");
    expect(url.searchParams.get("redirect_uri")).toBe(
      "https://app.test/api/auth/deezer/callback",
    );
    expect(cookieValue(startResponse, OAUTH_COOKIE)).toBeTruthy();
  });

  it("returns 400 when completion is called without a completion cookie or session", async () => {
    const response = await completeOAuth(
      new NextRequest("https://app.test/api/auth/spotify/complete", { method: "POST" }),
      params("spotify"),
    );
    expect(response.status).toBe(400);
    expect(await response.json()).toMatchObject({
      error: { code: "invalid_state" },
    });
    expect(cookieValue(response, SESSION_COOKIE)).toBeUndefined();
  });
});
