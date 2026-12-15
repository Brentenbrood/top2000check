import { NextResponse, type NextRequest } from "next/server";
import { createPkcePair, randomToken } from "@/lib/auth/oauth";
import {
  OAUTH_COOKIE,
  OAUTH_TTL_SECONDS,
  sealPayload,
  sessionCookieOptions,
  type OAuthTransaction,
} from "@/lib/auth/session";
import {
  getAppOrigin,
  getConfiguredOAuthProvider,
  isSessionSecretConfigured,
  requireDeezerConfig,
  requireSpotifyConfig,
} from "@/lib/providers/config";
import { SPOTIFY_SCOPES } from "@/lib/providers/spotify";

export const runtime = "nodejs";

function jsonError(status: number, code: string, message: string): NextResponse {
  return NextResponse.json(
    { error: { code, message } },
    { status, headers: { "Cache-Control": "no-store" } },
  );
}

function redirectToApp(request: NextRequest, params: Record<string, string>): NextResponse {
  try {
    const url = new URL("/", getAppOrigin(request));
    for (const [key, value] of Object.entries(params)) url.searchParams.set(key, value);
    return NextResponse.redirect(url);
  } catch {
    return new NextResponse("Authentication is not configured correctly on this deployment.", {
      status: 503,
      headers: { "Content-Type": "text/plain; charset=utf-8", "Cache-Control": "no-store" },
    });
  }
}

export async function GET(
  request: NextRequest,
  context: { params: Promise<{ provider: string }> },
): Promise<NextResponse> {
  const { provider: rawProvider } = await context.params;
  const wantsJson =
    request.nextUrl.searchParams.get("format") === "json" ||
    request.headers.get("accept")?.includes("application/json") === true;

  const provider = getConfiguredOAuthProvider(rawProvider);
  if (!provider) {
    const message = `${rawProvider} isn't configured on this deployment.`;
    return wantsJson
      ? jsonError(503, "not_configured", message)
      : redirectToApp(request, { authError: "not_configured", provider: rawProvider });
  }
  if (!isSessionSecretConfigured() && process.env.NODE_ENV === "production") {
    const message = "Session encryption is not configured on this deployment.";
    return wantsJson
      ? jsonError(503, "not_configured", message)
      : redirectToApp(request, { authError: "not_configured", provider });
  }

  try {
    const origin = getAppOrigin(request);
    const secure = origin.startsWith("https://");
    const redirectUri = `${origin}/api/auth/${provider}/callback`;
    const state = randomToken(32);
    let authorizationUrl: URL;

    if (provider === "spotify") {
      const { clientId } = requireSpotifyConfig();
      const pkce = createPkcePair();
      authorizationUrl = new URL("https://accounts.spotify.com/authorize");
      authorizationUrl.searchParams.set("client_id", clientId);
      authorizationUrl.searchParams.set("response_type", "code");
      authorizationUrl.searchParams.set("redirect_uri", redirectUri);
      authorizationUrl.searchParams.set("scope", SPOTIFY_SCOPES.join(" "));
      authorizationUrl.searchParams.set("state", state);
      authorizationUrl.searchParams.set("code_challenge_method", "S256");
      authorizationUrl.searchParams.set("code_challenge", pkce.challenge);

      const transaction: OAuthTransaction = {
        kind: "oauth",
        provider,
        state,
        codeVerifier: pkce.verifier,
        redirectUri,
      };
      const sealed = await sealPayload({ ...transaction }, OAUTH_TTL_SECONDS);
      const response = wantsJson
        ? NextResponse.json(
            { authorizeUrl: authorizationUrl.toString() },
            { headers: { "Cache-Control": "no-store" } },
          )
        : NextResponse.redirect(authorizationUrl);
      response.cookies.set(OAUTH_COOKIE, sealed, {
        ...sessionCookieOptions(OAUTH_TTL_SECONDS, secure),
        path: "/api/auth",
      });
      return response;
    }

    const { appId } = requireDeezerConfig();
    authorizationUrl = new URL("https://connect.deezer.com/oauth/auth.php");
    authorizationUrl.searchParams.set("app_id", appId);
    authorizationUrl.searchParams.set("redirect_uri", redirectUri);
    authorizationUrl.searchParams.set("perms", "basic_access,offline_access");
    authorizationUrl.searchParams.set("state", state);

    const transaction: OAuthTransaction = {
      kind: "oauth",
      provider,
      state,
      redirectUri,
    };
    const sealed = await sealPayload({ ...transaction }, OAUTH_TTL_SECONDS);
    const response = wantsJson
      ? NextResponse.json(
          { authorizeUrl: authorizationUrl.toString() },
          { headers: { "Cache-Control": "no-store" } },
        )
      : NextResponse.redirect(authorizationUrl);
    response.cookies.set(OAUTH_COOKIE, sealed, {
      ...sessionCookieOptions(OAUTH_TTL_SECONDS, secure),
      path: "/api/auth",
    });
    return response;
  } catch (error) {
    console.error("[auth] Could not start OAuth flow", error);
    if (wantsJson) {
      return jsonError(500, "server_error", "We couldn't start sign-in. Please try again.");
    }
    return redirectToApp(request, { authError: "server_error", provider });
  }
}
