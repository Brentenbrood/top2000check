import type { LibraryTrack, ProviderId } from "@/lib/top2000/types";

export interface ProviderPlaylist {
  id: string;
  name: string;
  trackCount: number | null;
  collaborative?: boolean;
}

export interface ProviderOverview {
  provider: ProviderId;
  accountName: string;
  likedCount: number | null;
  playlists: ProviderPlaylist[];
  notes?: string[];
}

export interface TrackPage {
  tracks: LibraryTrack[];
  nextOffset: number | null;
  total?: number | null;
  /** Number of raw entries consumed on this page, including skipped items. */
  processed?: number;
}

export type ProviderErrorCode =
  | "rate_limited"
  | "reauth_required"
  | "forbidden"
  | "not_found"
  | "not_configured"
  | "invalid_request"
  | "invalid_state"
  | "upstream_error"
  | "network_error";

export class ProviderError extends Error {
  readonly code: ProviderErrorCode;
  readonly status: number;
  readonly retryAfter?: number;
  readonly providerMessage?: string;

  constructor(
    code: ProviderErrorCode,
    message: string,
    options: { retryAfter?: number; providerMessage?: string; status?: number } = {},
  ) {
    super(message);
    this.name = "ProviderError";
    this.code = code;
    this.retryAfter = options.retryAfter;
    this.providerMessage = options.providerMessage;
    this.status =
      options.status ??
      {
        rate_limited: 429,
        reauth_required: 401,
        forbidden: 403,
        not_found: 404,
        not_configured: 503,
        invalid_request: 400,
        invalid_state: 400,
        upstream_error: 502,
        network_error: 503,
      }[code];
  }
}

export const LIKED_SOURCE_LABEL = "Liked Songs";
