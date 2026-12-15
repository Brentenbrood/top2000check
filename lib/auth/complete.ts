import type { OAuthCompletion, SessionPayload } from "./session";
import { exchangeDeezerCode, fetchDeezerProfile } from "@/lib/providers/deezer";
import { exchangeSpotifyCode, fetchSpotifyProfile } from "@/lib/providers/spotify";
import { ProviderError } from "@/lib/providers/types";

/** Exchanges a validated authorization code and builds the session payload. */
export async function completeOAuthSignIn(
  provider: OAuthCompletion["provider"],
  completion: OAuthCompletion,
): Promise<SessionPayload> {
  if (provider === "spotify") {
    if (!completion.codeVerifier) {
      throw new ProviderError("invalid_state", "That sign-in attempt could not be verified. Please try again.");
    }
    const tokens = await exchangeSpotifyCode(
      completion.code,
      completion.codeVerifier,
      completion.redirectUri,
    );
    const profile = await fetchSpotifyProfile(tokens.accessToken);
    return {
      kind: "session",
      provider: "spotify",
      userId: profile.id,
      displayName: profile.displayName,
      accessToken: tokens.accessToken,
      ...(tokens.refreshToken ? { refreshToken: tokens.refreshToken } : {}),
      expiresAt: tokens.expiresAt,
    };
  }

  const tokens = await exchangeDeezerCode(completion.code);
  const profile = await fetchDeezerProfile(tokens.accessToken);
  return {
    kind: "session",
    provider: "deezer",
    userId: profile.id,
    displayName: profile.displayName,
    accessToken: tokens.accessToken,
    expiresAt: tokens.expiresAt,
    ...(profile.likedUrl ? { likedUrl: profile.likedUrl } : {}),
  };
}
