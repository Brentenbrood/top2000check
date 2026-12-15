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

function redirectToApp(request: NextRequest, params: Record<string, string>): NextResponse {
  const url = new URL("/", getAppOrigin(request));
  for (const [key, value] of Object.entries(params)) url.searchParams.set(key, value);
  return NextResponse.redirect(url);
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
      const response = NextResponse.redirect(authorizationUrl);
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
    const response = NextResponse.redirect(authorizationUrl);
    response.cookies.set(OAUTH_COOKIE, sealed, {
      ...sessionCookieOptions(OAUTH_TTL_SECONDS, secure),
      path: "/api/auth",
    });
    return response;
  } catch (error) {
    console.error("[auth] Could not start OAuth flow", error);
    return redirectToApp(request, { authError: "server_error", provider });
  }
}
