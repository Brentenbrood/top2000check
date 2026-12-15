import { NextResponse, type NextRequest } from "next/server";
import {
  OAUTH_COMPLETION_COOKIE,
  OAUTH_COOKIE,
  SESSION_COOKIE,
  readSession,
  sessionCookieOptions,
} from "@/lib/auth/session";
import { getAppOrigin } from "@/lib/providers/config";
import { noStoreJson } from "@/lib/providers/server";

export const runtime = "nodejs";

export async function GET(request: NextRequest): Promise<NextResponse> {
  try {
    const session = await readSession(request);
    if (!session) return noStoreJson({ connected: false });
    return noStoreJson({
      connected: true,
      provider: session.provider,
      accountName: session.displayName,
      expiresAt: session.expiresAt,
    });
  } catch (error) {
    console.error("[session] Could not read session", error);
    return noStoreJson({ connected: false });
  }
}

export async function DELETE(request: NextRequest): Promise<NextResponse> {
  const response = noStoreJson({ ok: true });
  const secure = getAppOrigin(request).startsWith("https://");
  response.cookies.set(SESSION_COOKIE, "", { ...sessionCookieOptions(0, secure), maxAge: 0 });
  const expiredAuthCookie = { ...sessionCookieOptions(0, secure), maxAge: 0, path: "/api/auth" };
  response.cookies.set(OAUTH_COOKIE, "", expiredAuthCookie);
  response.cookies.set(OAUTH_COMPLETION_COOKIE, "", expiredAuthCookie);
  return response;
}
