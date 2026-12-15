import { NextResponse, type NextRequest } from "next/server";
import { safeEqual } from "@/lib/auth/oauth";
import {
  OAUTH_COMPLETION_COOKIE,
  OAUTH_COMPLETION_TTL_SECONDS,
  OAUTH_COOKIE,
  readOAuthTransaction,
  sealPayload,
  sessionCookieOptions,
  type OAuthCompletion,
} from "@/lib/auth/session";
import {
  getAppOrigin,
  getConfiguredOAuthProvider,
  isSessionSecretConfigured,
} from "@/lib/providers/config";

export const runtime = "nodejs";

function clearOAuthCookies(response: NextResponse, secure: boolean): void {
  const expired = { ...sessionCookieOptions(0, secure), maxAge: 0, path: "/api/auth" };
  response.cookies.set(OAUTH_COOKIE, "", expired);
  response.cookies.set(OAUTH_COMPLETION_COOKIE, "", expired);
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
  if (clearOAuth) clearOAuthCookies(response, origin.startsWith("https://"));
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
  if (provider === "spotify" && !transaction.codeVerifier) {
    return redirectToApp(request, { authError: "invalid_state", provider });
  }

  try {
    const origin = getAppOrigin(request);
    const secure = origin.startsWith("https://");

    // Do not block this navigation on token-exchange round trips. Hand the
    // authorization code to the app through a short-lived encrypted cookie;
    // the finishing screen shows a loading modal while completing sign-in.
    const completion: OAuthCompletion = {
      kind: "oauth_completion",
      provider,
      code,
      ...(transaction.codeVerifier ? { codeVerifier: transaction.codeVerifier } : {}),
      redirectUri: transaction.redirectUri,
    };
    const sealedCompletion = await sealPayload(
      { ...completion },
      OAUTH_COMPLETION_TTL_SECONDS,
    );

    const url = new URL("/", origin);
    url.searchParams.set("auth", "finishing");
    url.searchParams.set("provider", provider);
    const response = NextResponse.redirect(url);
    response.cookies.set(OAUTH_COOKIE, "", {
      ...sessionCookieOptions(0, secure),
      maxAge: 0,
      path: "/api/auth",
    });
    response.cookies.set(OAUTH_COMPLETION_COOKIE, sealedCompletion, {
      ...sessionCookieOptions(OAUTH_COMPLETION_TTL_SECONDS, secure),
      path: "/api/auth",
    });
    return response;
  } catch (error) {
    console.error(
      "[auth] OAuth callback hand-off failed",
      provider,
      error instanceof Error ? error.message : "",
    );
    return redirectToApp(request, { authError: "server_error", provider });
  }
}
