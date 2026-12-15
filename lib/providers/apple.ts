import { importPKCS8, SignJWT } from "jose";
import type { LibraryTrack } from "@/lib/top2000/types";
import { isAppleConfigured, requireAppleConfig } from "./config";
import {
  ProviderError,
  type ProviderOverview,
  type ProviderPlaylist,
  type TrackPage,
} from "./types";

const API_BASE = "https://api.music.apple.com";

let cachedToken: { token: string; expiresAt: number; fingerprint: string } | null = null;

export function isAppleMusicConfigured(): boolean {
  return isAppleConfigured();
}

/**
 * Creates a short-lived ES256 MusicKit developer token from the .p8 key.
 * Tokens are cached in memory until shortly before they expire.
 */
export async function getAppleDeveloperToken(): Promise<string> {
  const { teamId, keyId, privateKey } = requireAppleConfig();
  const fingerprint = `${teamId}:${keyId}:${privateKey.slice(-24)}`;
  if (
    cachedToken &&
    cachedToken.fingerprint === fingerprint &&
    cachedToken.expiresAt > Date.now() + 60_000
  ) {
    return cachedToken.token;
  }

  let pem = privateKey.trim();
  if (
    (pem.startsWith('"') && pem.endsWith('"')) ||
    (pem.startsWith("'") && pem.endsWith("'"))
  ) {
    pem = pem.slice(1, -1);
  }

  let key: CryptoKey;
  try {
    key = await importPKCS8(pem, "ES256");
  } catch {
    throw new ProviderError(
      "not_configured",
      "The Apple Music signing key could not be read. Check APPLE_MUSIC_PRIVATE_KEY.",
    );
  }

  const now = Math.floor(Date.now() / 1000);
  const lifetimeSeconds = 60 * 60; // 1 hour; well below Apple's 6-month maximum.
  let token: string;
  try {
    token = await new SignJWT({})
      .setProtectedHeader({ alg: "ES256", kid: keyId })
      .setIssuer(teamId)
      .setIssuedAt(now)
      .setExpirationTime(now + lifetimeSeconds)
      .sign(key);
  } catch {
    throw new ProviderError("not_configured", "Could not sign the Apple Music developer token.");
  }

  cachedToken = {
    token,
    expiresAt: (now + lifetimeSeconds) * 1000,
    fingerprint,
  };
  return token;
}

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === "object" && value !== null;
}

function asString(value: unknown): string | null {
  return typeof value === "string" && value.length > 0 ? value : null;
}

function asNumber(value: unknown): number | null {
  return typeof value === "number" && Number.isFinite(value) ? value : null;
}

async function readAppleError(response: Response): Promise<string | undefined> {
  try {
    const data: unknown = await response.json();
    if (isRecord(data) && Array.isArray(data.errors) && isRecord(data.errors[0])) {
      const first = data.errors[0];
      return asString(first.detail) ?? asString(first.title) ?? undefined;
    }
  } catch {
    // Ignore non-JSON error bodies.
  }
  return undefined;
}

async function appleRequest<T>(
  userToken: string,
  path: string,
  params?: Record<string, string | number>,
): Promise<T> {
  const developerToken = await getAppleDeveloperToken();
  const url = new URL(`${API_BASE}${path.startsWith("/") ? path : `/${path}`}`);
  if (params) {
    for (const [key, value] of Object.entries(params)) url.searchParams.set(key, String(value));
  }

  let response: Response;
  try {
    response = await fetch(url, {
      headers: {
        Authorization: `Bearer ${developerToken}`,
        "Music-User-Token": userToken,
        Accept: "application/json",
      },
      cache: "no-store",
    });
  } catch {
    throw new ProviderError("network_error", "Could not reach Apple Music. Check your connection and try again.");
  }

  if (response.ok) return (await response.json()) as T;

  const detail = await readAppleError(response);
  if (response.status === 401 || response.status === 403) {
    throw new ProviderError(
      "reauth_required",
      "Your Apple Music session has expired or was not accepted. Please connect again.",
      { providerMessage: detail },
    );
  }
  if (response.status === 404) {
    throw new ProviderError("not_found", "This playlist is no longer in your Apple Music library.");
  }
  if (response.status === 429) {
    const retryAfter = Math.max(1, Number(response.headers.get("retry-after")) || 2);
    throw new ProviderError("rate_limited", "Apple Music is rate-limiting requests. Pausing briefly…", {
      retryAfter,
    });
  }
  throw new ProviderError("upstream_error", "Apple Music could not complete this request. Please try again.", {
    providerMessage: detail,
    status: response.status >= 500 ? 502 : 502,
  });
}

function mapAppleTrack(raw: unknown): LibraryTrack | null {
  if (!isRecord(raw) || !isRecord(raw.attributes)) return null;
  const attrs = raw.attributes;
  if (asString(raw.type)?.includes("music-video")) return null;
  if (asString(attrs.playParams && isRecord(attrs.playParams) ? attrs.playParams.kind : null) === "musicVideo") {
    return null;
  }
  const id = asString(raw.id);
  const title = asString(attrs.name);
  const artist = asString(attrs.artistName);
  if (!id || !title || !artist) return null;
  const releaseDate = asString(attrs.releaseDate);
  const year = releaseDate && /^\d{4}/.test(releaseDate) ? Number(releaseDate.slice(0, 4)) : null;
  return {
    id,
    title,
    artist,
    album: asString(attrs.albumName),
    year,
  };
}

function pageFromResponse(
  data: Record<string, unknown>,
  offset: number,
  limit: number,
  tracks: LibraryTrack[],
): TrackPage {
  const rawItems = Array.isArray(data.data) ? data.data : [];
  const meta = isRecord(data.meta) ? data.meta : null;
  const total = meta ? asNumber(meta.total) : null;
  const next = asString(data.next);
  let hasNext: boolean;
  if (total !== null) hasNext = offset + rawItems.length < total;
  else if (next) hasNext = true;
  else hasNext = rawItems.length === limit;
  if (rawItems.length === 0) hasNext = false;
  return {
    tracks,
    nextOffset: hasNext ? offset + rawItems.length : null,
    total,
    processed: rawItems.length,
  };
}

export async function getAppleOverview(userToken: string): Promise<ProviderOverview> {
  const [songsFirst, playlists] = await Promise.all([
    appleRequest<Record<string, unknown>>(userToken, "/v1/me/library/songs", {
      limit: 1,
      offset: 0,
    }),
    fetchAllApplePlaylists(userToken),
  ]);
  const meta = isRecord(songsFirst.meta) ? songsFirst.meta : null;
  return {
    provider: "apple",
    accountName: "Apple Music listener",
    likedCount: meta ? asNumber(meta.total) : null,
    playlists,
    notes: [
      "Apple Music calls your saved songs “Library Songs”. Only playlists you can edit are included.",
    ],
  };
}

async function fetchAllApplePlaylists(userToken: string): Promise<ProviderPlaylist[]> {
  const playlists: ProviderPlaylist[] = [];
  const seen = new Set<string>();
  let offset = 0;
  const limit = 100;

  for (let page = 0; page < 30; page += 1) {
    const data = await appleRequest<Record<string, unknown>>(userToken, "/v1/me/library/playlists", {
      limit,
      offset,
    });
    const items = Array.isArray(data.data) ? data.data : [];
    for (const raw of items) {
      if (!isRecord(raw) || !isRecord(raw.attributes)) continue;
      const id = asString(raw.id);
      const name = asString(raw.attributes.name) ?? "Untitled playlist";
      if (!id || seen.has(id)) continue;
      // canEdit is present on library playlists. Added/followed playlists that
      // cannot be edited are out of scope, mirroring "owned playlists".
      if (raw.attributes.canEdit === false) continue;
      seen.add(id);
      playlists.push({
        id,
        name,
        // Apple's library playlist listing does not include a track count.
        trackCount: null,
      });
    }
    const meta = isRecord(data.meta) ? data.meta : null;
    const total = meta ? asNumber(meta.total) : null;
    if (items.length === 0) break;
    offset += items.length;
    if (total !== null ? offset >= total : !asString(data.next)) break;
  }
  return playlists;
}

export async function getAppleLikedPage(userToken: string, offset: number): Promise<TrackPage> {
  const limit = 100;
  const data = await appleRequest<Record<string, unknown>>(userToken, "/v1/me/library/songs", {
    limit,
    offset,
  });
  const rawItems = Array.isArray(data.data) ? data.data : [];
  const tracks = rawItems
    .map((item) => mapAppleTrack(item))
    .filter((track): track is LibraryTrack => track !== null);
  return pageFromResponse(data, offset, limit, tracks);
}

export async function getApplePlaylistPage(
  userToken: string,
  playlistId: string,
  offset: number,
): Promise<TrackPage> {
  const limit = 100;
  const data = await appleRequest<Record<string, unknown>>(
    userToken,
    `/v1/me/library/playlists/${encodeURIComponent(playlistId)}/tracks`,
    { limit, offset },
  );
  const rawItems = Array.isArray(data.data) ? data.data : [];
  const tracks = rawItems
    .map((item) => mapAppleTrack(item))
    .filter((track): track is LibraryTrack => track !== null);
  return pageFromResponse(data, offset, limit, tracks);
}
