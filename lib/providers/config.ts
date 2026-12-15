import type { ProviderId } from "@/lib/top2000/types";

export interface PublicProviderConfig {
  appUrl: string;
  sessionConfigured: boolean;
  providers: {
    spotify: boolean;
    deezer: boolean;
    apple: boolean;
    demo: true;
  };
}

function env(name: string): string | undefined {
  const value = process.env[name]?.trim();
  return value ? value : undefined;
}

export function isSpotifyConfigured(): boolean {
  return Boolean(env("SPOTIFY_CLIENT_ID"));
}

export function isDeezerConfigured(): boolean {
  return Boolean(env("DEEZER_APP_ID") && env("DEEZER_APP_SECRET"));
}

export function isAppleConfigured(): boolean {
  return Boolean(env("APPLE_TEAM_ID") && env("APPLE_KEY_ID") && env("APPLE_MUSIC_PRIVATE_KEY"));
}

export function isSessionSecretConfigured(): boolean {
  return Boolean(env("SESSION_SECRET"));
}

export function isProviderConfigured(provider: ProviderId): boolean {
  switch (provider) {
    case "spotify":
      return isSpotifyConfigured();
    case "deezer":
      return isDeezerConfigured();
    case "apple":
      return isAppleConfigured();
    case "demo":
      return true;
  }
}

export function getConfiguredOAuthProvider(
  provider: string,
): "spotify" | "deezer" | null {
  if (provider === "spotify" && isSpotifyConfigured()) return "spotify";
  if (provider === "deezer" && isDeezerConfigured()) return "deezer";
  return null;
}

/**
 * Resolves the public origin used for OAuth redirect URIs.
 * NEXT_PUBLIC_APP_URL is authoritative and mandatory in production so a
 * spoofed Host / X-Forwarded-Host header can never influence an OAuth redirect.
 * In development only, the request origin (or localhost) is used as a fallback.
 */
export function getAppOrigin(request?: Request): string {
  const configured = env("NEXT_PUBLIC_APP_URL");
  if (configured) return configured.replace(/\/+$/, "");
  if (process.env.NODE_ENV === "production") {
    throw new Error("NEXT_PUBLIC_APP_URL must be configured in production");
  }
  if (request) {
    const requestUrl = new URL(request.url);
    const forwardedProto = request.headers.get("x-forwarded-proto")?.split(",")[0]?.trim();
    const forwardedHost = request.headers.get("x-forwarded-host")?.split(",")[0]?.trim();
    const protocol = forwardedProto || requestUrl.protocol.replace(":", "");
    const host = forwardedHost || request.headers.get("host") || requestUrl.host;
    return `${protocol}://${host}`;
  }
  return "http://localhost:3000";
}

export function getPublicProviderConfig(): PublicProviderConfig {
  return {
    appUrl: getAppOrigin(),
    sessionConfigured: isSessionSecretConfigured(),
    providers: {
      spotify: isSpotifyConfigured(),
      deezer: isDeezerConfigured(),
      apple: isAppleConfigured(),
      demo: true,
    },
  };
}

export function requireSpotifyConfig(): { clientId: string } {
  const clientId = env("SPOTIFY_CLIENT_ID");
  if (!clientId) throw new Error("Spotify is not configured");
  return { clientId };
}

export function requireDeezerConfig(): { appId: string; appSecret: string } {
  const appId = env("DEEZER_APP_ID");
  const appSecret = env("DEEZER_APP_SECRET");
  if (!appId || !appSecret) throw new Error("Deezer is not configured");
  return { appId, appSecret };
}

export function requireAppleConfig(): {
  teamId: string;
  keyId: string;
  privateKey: string;
} {
  const teamId = env("APPLE_TEAM_ID");
  const keyId = env("APPLE_KEY_ID");
  const privateKey = env("APPLE_MUSIC_PRIVATE_KEY")?.replace(/\\n/g, "\n");
  if (!teamId || !keyId || !privateKey) throw new Error("Apple Music is not configured");
  return { teamId, keyId, privateKey };
}
