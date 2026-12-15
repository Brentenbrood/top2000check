import { NextResponse, type NextRequest } from "next/server";
import {
  SESSION_COOKIE,
  SESSION_TTL_SECONDS,
  readSession,
  sealPayload,
  sessionCookieOptions,
  type SessionPayload,
} from "@/lib/auth/session";
import type { ProviderId } from "@/lib/top2000/types";
import { getAppOrigin, isAppleConfigured, isProviderConfigured } from "./config";
import { ProviderError } from "./types";
import { refreshSpotifyTokens } from "./spotify";

export type LibraryAuthContext =
  | { provider: "demo" }
  | { provider: "apple"; userToken: string }
  | { provider: "spotify" | "deezer"; session: SessionPayload; accessToken: string };

export function noStoreJson(data: unknown, init?: ResponseInit): NextResponse {
  const response = NextResponse.json(data, init);
  response.headers.set("Cache-Control", "no-store");
  return response;
}

export function errorResponse(error: unknown): NextResponse {
  if (error instanceof ProviderError) {
    return noStoreJson(
      {
        error: {
          code: error.code,
          message: error.message,
          ...(error.retryAfter ? { retryAfter: error.retryAfter } : {}),
        },
      },
      { status: error.status },
    );
  }
  console.error("[api] Unexpected provider error", error);
  return noStoreJson(
    { error: { code: "upstream_error", message: "Something went wrong. Please try again." } },
    { status: 500 },
  );
}

export function parseProvider(value: string): ProviderId | null {
  return value === "spotify" || value === "deezer" || value === "apple" || value === "demo"
    ? value
    : null;
}

export function parseOffset(value: string | null): number {
  if (!value) return 0;
  const parsed = Number(value);
  if (!Number.isInteger(parsed) || parsed < 0 || parsed > 10_000_000) {
    throw new ProviderError("invalid_request", "Invalid pagination offset.");
  }
  return parsed;
}

export function isValidPlaylistId(value: string): boolean {
  return value.length > 0 && value.length <= 256 && /^[A-Za-z0-9._-]+$/.test(value);
}

function sessionExpired(session: SessionPayload): boolean {
  return session.expiresAt > 0 && session.expiresAt - 60_000 <= Date.now();
}

async function refreshSession(session: SessionPayload): Promise<SessionPayload> {
  if (session.provider === "spotify" && session.refreshToken) {
    const tokens = await refreshSpotifyTokens(session.refreshToken);
    return {
      ...session,
      accessToken: tokens.accessToken,
      refreshToken: tokens.refreshToken ?? session.refreshToken,
      expiresAt: tokens.expiresAt,
    };
  }
  throw new ProviderError(
    "reauth_required",
    `Your ${session.provider === "spotify" ? "Spotify" : "Deezer"} session has expired. Please reconnect.`,
  );
}

export async function setSessionOnResponse(
  response: NextResponse,
  session: SessionPayload,
  secure: boolean,
): Promise<void> {
  const token = await sealPayload({ ...session }, SESSION_TTL_SECONDS);
  response.cookies.set(SESSION_COOKIE, token, sessionCookieOptions(SESSION_TTL_SECONDS, secure));
}

/**
 * Authenticates a library API request and runs `handler`. Spotify sessions are
 * refreshed transparently (including one retry after an unexpected 401).
 */
export async function withProviderAuth(
  request: NextRequest,
  provider: ProviderId,
  handler: (context: LibraryAuthContext) => Promise<unknown>,
): Promise<NextResponse> {
  try {
    if (!isProviderConfigured(provider)) {
      throw new ProviderError("not_configured", "This streaming service is not configured on this deployment.");
    }

    if (provider === "demo") {
      return noStoreJson(await handler({ provider: "demo" }));
    }

    if (provider === "apple") {
      const userToken = request.headers.get("x-apple-music-user-token")?.trim();
      if (!userToken) {
        throw new ProviderError(
          "reauth_required",
          "Connect Apple Music first. Your Apple Music session is kept only in this browser tab.",
        );
      }
      return noStoreJson(await handler({ provider: "apple", userToken }));
    }

    let session = await readSession(request);
    if (!session || session.provider !== provider) {
      throw new ProviderError(
        "reauth_required",
        `Connect your ${provider === "spotify" ? "Spotify" : "Deezer"} account to continue.`,
      );
    }

    let refreshed = false;
    if (sessionExpired(session)) {
      session = await refreshSession(session);
      refreshed = true;
    }

    let result: unknown;
    try {
      result = await handler({
        provider,
        session,
        accessToken: session.accessToken,
      });
    } catch (error) {
      if (
        provider === "spotify" &&
        error instanceof ProviderError &&
        error.code === "reauth_required" &&
        session.refreshToken
      ) {
        session = await refreshSession(session);
        refreshed = true;
        result = await handler({
          provider,
          session,
          accessToken: session.accessToken,
        });
      } else {
        throw error;
      }
    }

    const response = noStoreJson(result);
    if (refreshed) {
      const secure = getAppOrigin(request).startsWith("https://");
      await setSessionOnResponse(response, session, secure);
    }
    return response;
  } catch (error) {
    return errorResponse(error);
  }
}

export function requireAppleConfigured(): void {
  if (!isAppleConfigured()) {
    throw new ProviderError("not_configured", "Apple Music is not configured on this deployment.");
  }
}
