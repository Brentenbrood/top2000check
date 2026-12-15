import { NextResponse } from "next/server";
import { getAppleDeveloperToken, isAppleMusicConfigured } from "@/lib/providers/apple";
import { errorResponse, noStoreJson } from "@/lib/providers/server";
import { ProviderError } from "@/lib/providers/types";

export const runtime = "nodejs";

export async function GET(): Promise<NextResponse> {
  if (!isAppleMusicConfigured()) {
    return noStoreJson(
      {
        error: {
          code: "not_configured",
          message: "Apple Music is not configured on this deployment.",
        },
      },
      { status: 503 },
    );
  }
  try {
    const developerToken = await getAppleDeveloperToken();
    return noStoreJson({ developerToken });
  } catch (error) {
    if (error instanceof ProviderError) return errorResponse(error);
    return errorResponse(error);
  }
}
