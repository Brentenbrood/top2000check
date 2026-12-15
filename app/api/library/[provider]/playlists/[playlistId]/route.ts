import type { NextRequest, NextResponse } from "next/server";
import { getApplePlaylistPage } from "@/lib/providers/apple";
import { getDeezerPlaylistPage } from "@/lib/providers/deezer";
import { getDemoPlaylistPage } from "@/lib/providers/demo";
import {
  errorResponse,
  isValidPlaylistId,
  parseOffset,
  parseProvider,
  withProviderAuth,
} from "@/lib/providers/server";
import { getSpotifyPlaylistPage } from "@/lib/providers/spotify";
import { ProviderError } from "@/lib/providers/types";

export const runtime = "nodejs";

export async function GET(
  request: NextRequest,
  context: { params: Promise<{ provider: string; playlistId: string }> },
): Promise<NextResponse> {
  const { provider: rawProvider, playlistId } = await context.params;
  const provider = parseProvider(rawProvider);
  if (!provider) return errorResponse(new ProviderError("invalid_request", "Unknown provider."));
  if (!isValidPlaylistId(playlistId)) {
    return errorResponse(new ProviderError("invalid_request", "Invalid playlist identifier."));
  }

  return withProviderAuth(request, provider, async (auth) => {
    const offset = parseOffset(request.nextUrl.searchParams.get("offset"));
    switch (auth.provider) {
      case "demo":
        return getDemoPlaylistPage(playlistId, offset);
      case "apple":
        return getApplePlaylistPage(auth.userToken, playlistId, offset);
      case "spotify":
        return getSpotifyPlaylistPage(auth.accessToken, playlistId, offset);
      case "deezer":
        return getDeezerPlaylistPage(auth.accessToken, playlistId, offset);
    }
  });
}
