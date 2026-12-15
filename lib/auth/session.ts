import { EncryptJWT, jwtDecrypt, type JWTPayload } from "jose";
import type { NextRequest } from "next/server";

export const SESSION_COOKIE = "t2k_session";
export const OAUTH_COOKIE = "t2k_oauth";
export const OAUTH_COMPLETION_COOKIE = "t2k_oauth_completion";
export const SESSION_TTL_SECONDS = 60 * 60 * 8; // 8 hours
export const OAUTH_TTL_SECONDS = 60 * 10; // 10 minutes
export const OAUTH_COMPLETION_TTL_SECONDS = 60 * 3; // 3 minutes

export interface SessionPayload {
  kind: "session";
  provider: "spotify" | "deezer";
  userId: string;
  displayName: string;
  accessToken: string;
  refreshToken?: string;
  /** Unix epoch in milliseconds. 0 means the provider did not specify an expiry. */
  expiresAt: number;
  /** Direct URL for liked/favorite tracks when the provider exposes one. */
  likedUrl?: string;
}

export interface OAuthTransaction {
  kind: "oauth";
  provider: "spotify" | "deezer";
  state: string;
  codeVerifier?: string;
  redirectUri: string;
}

/**
 * Short-lived, encrypted hand-off between the OAuth callback route and the
 * finishing client page. Keeping the code in an HTTP-only cookie means the
 * token exchange can happen while the app's loading modal is visible.
 */
export interface OAuthCompletion {
  kind: "oauth_completion";
  provider: "spotify" | "deezer";
  code: string;
  codeVerifier?: string;
  redirectUri: string;
}

const DEV_SECRET = "top2000check-local-development-secret-do-not-use-in-production";

function sessionSecret(): string {
  const configured = process.env.SESSION_SECRET?.trim();
  if (configured) return configured;
  if (process.env.NODE_ENV === "production") {
    throw new Error("SESSION_SECRET must be configured in production");
  }
  return DEV_SECRET;
}

async function getEncryptionKey(): Promise<Uint8Array> {
  const bytes = new TextEncoder().encode(sessionSecret());
  const digest = await crypto.subtle.digest("SHA-256", bytes);
  return new Uint8Array(digest);
}

export async function sealPayload(
  payload: Record<string, unknown>,
  ttlSeconds: number,
): Promise<string> {
  const now = Math.floor(Date.now() / 1000);
  const jwt = new EncryptJWT(payload as JWTPayload)
    .setProtectedHeader({ alg: "dir", enc: "A256GCM" })
    .setIssuedAt(now)
    .setExpirationTime(now + ttlSeconds);
  return jwt.encrypt(await getEncryptionKey());
}

export async function unsealPayload<T>(
  token: string | undefined | null,
): Promise<T | null> {
  if (!token) return null;
  try {
    const { payload } = await jwtDecrypt(token, await getEncryptionKey());
    return payload as unknown as T;
  } catch {
    return null;
  }
}

export function sessionCookieOptions(
  maxAge = SESSION_TTL_SECONDS,
  secure = process.env.NODE_ENV === "production",
) {
  return {
    httpOnly: true,
    secure,
    sameSite: "lax" as const,
    path: "/",
    maxAge,
  };
}

export async function readSession(request: NextRequest): Promise<SessionPayload | null> {
  const raw = request.cookies.get(SESSION_COOKIE)?.value;
  const payload = await unsealPayload<SessionPayload>(raw);
  if (!payload || payload.kind !== "session") return null;
  if (payload.provider !== "spotify" && payload.provider !== "deezer") return null;
  if (!payload.accessToken) return null;
  return payload;
}

export async function readOAuthTransaction(
  request: NextRequest,
): Promise<OAuthTransaction | null> {
  const raw = request.cookies.get(OAUTH_COOKIE)?.value;
  const payload = await unsealPayload<OAuthTransaction>(raw);
  if (!payload || payload.kind !== "oauth") return null;
  if (payload.provider !== "spotify" && payload.provider !== "deezer") return null;
  if (!payload.state) return null;
  return payload;
}

export async function readOAuthCompletion(
  request: NextRequest,
): Promise<OAuthCompletion | null> {
  const raw = request.cookies.get(OAUTH_COMPLETION_COOKIE)?.value;
  const payload = await unsealPayload<OAuthCompletion>(raw);
  if (!payload || payload.kind !== "oauth_completion") return null;
  if (payload.provider !== "spotify" && payload.provider !== "deezer") return null;
  if (!payload.code) return null;
  return payload;
}
