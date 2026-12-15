import type { NextRequest, NextResponse } from "next/server";
import { getAppleLikedPage } from "@/lib/providers/apple";
import { getDeezerLikedPage } from "@/lib/providers/deezer";
import { getDemoLikedPage } from "@/lib/providers/demo";
import {
  errorResponse,
  parseOffset,
  parseProvider,
  withProviderAuth,
} from "@/lib/providers/server";
import { getSpotifyLikedPage } from "@/lib/providers/spotify";
import { ProviderError } from "@/lib/providers/types";

export const runtime = "nodejs";

export async function GET(
  request: NextRequest,
  context: { params: Promise<{ provider: string }> },
): Promise<NextResponse> {
  const { provider: rawProvider } = await context.params;
  const provider = parseProvider(rawProvider);
  if (!provider) return errorResponse(new ProviderError("invalid_request", "Unknown provider."));

  return withProviderAuth(request, provider, async (auth) => {
    const offset = parseOffset(request.nextUrl.searchParams.get("offset"));
    switch (auth.provider) {
      case "demo":
        return getDemoLikedPage(offset);
      case "apple":
        return getAppleLikedPage(auth.userToken, offset);
      case "spotify":
        return getSpotifyLikedPage(auth.accessToken, offset);
      case "deezer":
        return getDeezerLikedPage(auth.accessToken, auth.session, offset);
    }
  });
}
