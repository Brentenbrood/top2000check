import type { NextRequest, NextResponse } from "next/server";
import { getAppleOverview } from "@/lib/providers/apple";
import { getDeezerOverview } from "@/lib/providers/deezer";
import { getDemoOverview } from "@/lib/providers/demo";
import { errorResponse, parseProvider, withProviderAuth } from "@/lib/providers/server";
import { getSpotifyOverview } from "@/lib/providers/spotify";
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
    switch (auth.provider) {
      case "demo":
        return getDemoOverview();
      case "apple":
        return getAppleOverview(auth.userToken);
      case "spotify":
        return getSpotifyOverview(auth.accessToken, auth.session);
      case "deezer":
        return getDeezerOverview(auth.accessToken, auth.session);
    }
  });
}
