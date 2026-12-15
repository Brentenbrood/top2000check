import { NextResponse, type NextRequest } from "next/server";
import { safeEqual } from "@/lib/auth/oauth";
import {
  OAUTH_COOKIE,
  SESSION_TTL_SECONDS,
  readOAuthTransaction,
  sealPayload,
  sessionCookieOptions,
  type SessionPayload,
} from "@/lib/auth/session";
import {
  getAppOrigin,
  getConfiguredOAuthProvider,
  isSessionSecretConfigured,
} from "@/lib/providers/config";
import {
  exchangeDeezerCode,
  fetchDeezerProfile,
} from "@/lib/providers/deezer";
import {
  exchangeSpotifyCode,
  fetchSpotifyProfile,
} from "@/lib/providers/spotify";
import { SESSION_COOKIE } from "@/lib/auth/session";
import { ProviderError } from "@/lib/providers/types";

export const runtime = "nodejs";

function clearOAuthCookie(response: NextResponse, secure: boolean): void {
  response.cookies.set(OAUTH_COOKIE, "", {
    ...sessionCookieOptions(0, secure),
    path: "/api/auth",
  });
}

function redirectToApp(
  request: NextRequest,
  params: Record<string, string>,
  clearOAuth = true,
): NextResponse {
  const origin = getAppOrigin(request);
  const url = new URL("/", origin);
  for (const [key, value] of Object.entries(params)) url.searchParams.set(key, value);
  const response = NextResponse.redirect(url);
  if (clearOAuth) clearOAuthCookie(response, origin.startsWith("https://"));
  return response;
}

export async function GET(
  request: NextRequest,
  context: { params: Promise<{ provider: string }> },
): Promise<NextResponse> {
  const { provider: rawProvider } = await context.params;
  const provider = getConfiguredOAuthProvider(rawProvider);
  if (!provider) {
    return redirectToApp(request, { authError: "not_configured", provider: rawProvider });
  }
  if (!isSessionSecretConfigured() && process.env.NODE_ENV === "production") {
    return redirectToApp(request, { authError: "not_configured", provider });
  }

  const transaction = await readOAuthTransaction(request);
  const providerError = request.nextUrl.searchParams.get("error");
  if (providerError) {
    return redirectToApp(request, {
      authError: providerError === "access_denied" ? "access_denied" : "provider_error",
      provider,
    });
  }

  const state = request.nextUrl.searchParams.get("state");
  const code = request.nextUrl.searchParams.get("code");
  if (
    !transaction ||
    transaction.provider !== provider ||
    !state ||
    !safeEqual(transaction.state, state)
  ) {
    return redirectToApp(request, { authError: "invalid_state", provider });
  }
  if (!code) {
    return redirectToApp(request, { authError: "missing_code", provider });
  }

  try {
    let session: SessionPayload;
    if (provider === "spotify") {
      if (!transaction.codeVerifier) {
        return redirectToApp(request, { authError: "invalid_state", provider });
      }
      const tokens = await exchangeSpotifyCode(
        code,
        transaction.codeVerifier,
        transaction.redirectUri,
      );
      const profile = await fetchSpotifyProfile(tokens.accessToken);
      session = {
        kind: "session",
        provider: "spotify",
        userId: profile.id,
        displayName: profile.displayName,
        accessToken: tokens.accessToken,
        ...(tokens.refreshToken ? { refreshToken: tokens.refreshToken } : {}),
        expiresAt: tokens.expiresAt,
      };
    } else {
      const tokens = await exchangeDeezerCode(code);
      const profile = await fetchDeezerProfile(tokens.accessToken);
      session = {
        kind: "session",
        provider: "deezer",
        userId: profile.id,
        displayName: profile.displayName,
        accessToken: tokens.accessToken,
        expiresAt: tokens.expiresAt,
        ...(profile.likedUrl ? { likedUrl: profile.likedUrl } : {}),
      };
    }

    const sealedSession = await sealPayload({ ...session }, SESSION_TTL_SECONDS);
    const origin = getAppOrigin(request);
    const secure = origin.startsWith("https://");
    const url = new URL("/", origin);
    url.searchParams.set("connected", provider);
    const response = NextResponse.redirect(url);
    clearOAuthCookie(response, secure);
    response.cookies.set(
      SESSION_COOKIE,
      sealedSession,
      sessionCookieOptions(SESSION_TTL_SECONDS, secure),
    );
    return response;
  } catch (error) {
    const code = error instanceof ProviderError ? error.code : "server_error";
    console.error("[auth] OAuth callback failed", provider, code, error instanceof Error ? error.message : "");
    return redirectToApp(request, { authError: code, provider });
  }
}
