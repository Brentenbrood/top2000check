import { NextResponse, type NextRequest } from "next/server";
import { completeOAuthSignIn } from "@/lib/auth/complete";
import {
  OAUTH_COMPLETION_COOKIE,
  SESSION_COOKIE,
  SESSION_TTL_SECONDS,
  readOAuthCompletion,
  readSession,
  sealPayload,
  sessionCookieOptions,
} from "@/lib/auth/session";
import {
  getAppOrigin,
  getConfiguredOAuthProvider,
  isSessionSecretConfigured,
} from "@/lib/providers/config";
import { ProviderError } from "@/lib/providers/types";

export const runtime = "nodejs";

function jsonError(
  status: number,
  code: string,
  message: string,
  secure: boolean | null,
  clearCompletion: boolean,
): NextResponse {
  const response = NextResponse.json(
    { error: { code, message } },
    { status, headers: { "Cache-Control": "no-store" } },
  );
  if (clearCompletion && secure !== null) {
    response.cookies.set(OAUTH_COMPLETION_COOKIE, "", {
      ...sessionCookieOptions(0, secure),
      maxAge: 0,
      path: "/api/auth",
    });
  }
  return response;
}

export async function POST(
  request: NextRequest,
  context: { params: Promise<{ provider: string }> },
): Promise<NextResponse> {
  const { provider: rawProvider } = await context.params;
  const provider = getConfiguredOAuthProvider(rawProvider);
  if (!provider) {
    return jsonError(503, "not_configured", `${rawProvider} isn't configured on this deployment.`, null, false);
  }
  if (!isSessionSecretConfigured() && process.env.NODE_ENV === "production") {
    return jsonError(503, "not_configured", "Session encryption is not configured on this deployment.", null, false);
  }

  let secure: boolean;
  try {
    secure = getAppOrigin(request).startsWith("https://");
  } catch {
    return jsonError(503, "not_configured", "The public app URL is not configured on this deployment.", null, false);
  }

  const existingSession = await readSession(request);
  const completion = await readOAuthCompletion(request);

  if (!completion) {
    // Makes the endpoint safe for refreshes and duplicate completion calls:
    // if a valid session for this provider already exists, report success.
    if (existingSession?.provider === provider) {
      return NextResponse.json(
        {
          ok: true,
          provider,
          accountName: existingSession.displayName,
          alreadyConnected: true,
        },
        { headers: { "Cache-Control": "no-store" } },
      );
    }
    return jsonError(
      400,
      "invalid_state",
      "That sign-in attempt expired. Please try again.",
      secure,
      false,
    );
  }

  if (completion.provider !== provider) {
    return jsonError(
      400,
      "invalid_state",
      "That sign-in attempt could not be verified. Please try again.",
      secure,
      true,
    );
  }

  try {
    const session = await completeOAuthSignIn(provider, completion);
    const sealedSession = await sealPayload({ ...session }, SESSION_TTL_SECONDS);
    const response = NextResponse.json(
      { ok: true, provider, accountName: session.displayName },
      { headers: { "Cache-Control": "no-store" } },
    );
    response.cookies.set(OAUTH_COMPLETION_COOKIE, "", {
      ...sessionCookieOptions(0, secure),
      maxAge: 0,
      path: "/api/auth",
    });
    response.cookies.set(
      SESSION_COOKIE,
      sealedSession,
      sessionCookieOptions(SESSION_TTL_SECONDS, secure),
    );
    return response;
  } catch (error) {
    const code = error instanceof ProviderError ? error.code : "server_error";
    const status = error instanceof ProviderError ? error.status : 500;
    const message =
      error instanceof ProviderError
        ? error.message
        : "We couldn't finish signing in. Please try again.";
    console.error(
      "[auth] OAuth completion failed",
      provider,
      code,
      error instanceof Error ? error.message : "",
    );
    return jsonError(status, code, message, secure, true);
  }
}
