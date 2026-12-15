import { NextResponse } from "next/server";
import { getPublicProviderConfig } from "@/lib/providers/config";

export const runtime = "nodejs";

export async function GET(): Promise<NextResponse> {
  const response = NextResponse.json(getPublicProviderConfig());
  response.headers.set("Cache-Control", "no-store");
  return response;
}
