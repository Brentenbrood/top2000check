import type { ProviderOverview, TrackPage } from "@/lib/providers/types";
import type { ProviderId } from "@/lib/top2000/types";

export class ApiError extends Error {
  readonly code: string;
  readonly status: number;
  readonly retryAfter?: number;

  constructor(
    code: string,
    message: string,
    options: { status?: number; retryAfter?: number } = {},
  ) {
    super(message);
    this.name = "ApiError";
    this.code = code;
    this.status = options.status ?? 0;
    this.retryAfter = options.retryAfter;
  }
}

function authHeaders(provider: ProviderId, appleToken?: string): HeadersInit | undefined {
  if (provider === "apple" && appleToken) {
    return { "x-apple-music-user-token": appleToken };
  }
  return undefined;
}

async function apiRequest<T>(
  url: string,
  options: { provider: ProviderId; appleToken?: string; signal?: AbortSignal; method?: string },
): Promise<T> {
  let response: Response;
  try {
    response = await fetch(url, {
      method: options.method ?? "GET",
      headers: authHeaders(options.provider, options.appleToken),
      cache: "no-store",
      signal: options.signal,
    });
  } catch (error) {
    if (error instanceof DOMException && error.name === "AbortError") throw error;
    throw new ApiError("network_error", "Could not reach the server. Check your connection and try again.");
  }

  let data: unknown = null;
  try {
    data = await response.json();
  } catch {
    // Handled below.
  }

  if (!response.ok) {
    const nested =
      typeof data === "object" && data !== null && "error" in data
        ? (data as { error?: { code?: string; message?: string; retryAfter?: number } }).error
        : undefined;
    throw new ApiError(
      nested?.code ?? "upstream_error",
      nested?.message ?? "Something went wrong. Please try again.",
      { status: response.status, retryAfter: nested?.retryAfter },
    );
  }
  return data as T;
}

export async function fetchProviderOverview(
  provider: ProviderId,
  appleToken?: string,
  signal?: AbortSignal,
): Promise<ProviderOverview> {
  return apiRequest<ProviderOverview>(`/api/library/${provider}/overview`, {
    provider,
    appleToken,
    signal,
  });
}

export interface PageRequestSource {
  kind: "liked" | "playlist";
  playlistId?: string;
}

export async function fetchTrackPage(
  provider: ProviderId,
  source: PageRequestSource,
  offset: number,
  appleToken?: string,
  signal?: AbortSignal,
): Promise<TrackPage> {
  const url =
    source.kind === "liked"
      ? `/api/library/${provider}/liked?offset=${offset}`
      : `/api/library/${provider}/playlists/${encodeURIComponent(source.playlistId ?? "")}?offset=${offset}`;
  return apiRequest<TrackPage>(url, { provider, appleToken, signal });
}
