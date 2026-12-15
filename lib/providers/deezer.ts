import type { LibraryTrack } from "@/lib/top2000/types";
import { requireDeezerConfig } from "./config";
import {
  ProviderError,
  type ProviderOverview,
  type ProviderPlaylist,
  type TrackPage,
} from "./types";

const API_BASE = "https://api.deezer.com";
const TOKEN_URL = "https://connect.deezer.com/oauth/access_token.php";

export interface DeezerTokens {
  accessToken: string;
  expiresAt: number;
}

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === "object" && value !== null;
}

function asString(value: unknown): string | null {
  if (typeof value === "string" && value.length > 0) return value;
  if (typeof value === "number" && Number.isFinite(value)) return String(value);
  return null;
}

function asNumber(value: unknown): number | null {
  return typeof value === "number" && Number.isFinite(value) ? value : null;
}

function parseTokenText(text: string): Record<string, unknown> | null {
  const trimmed = text.trim();
  if (!trimmed) return null;
  try {
    const parsed: unknown = JSON.parse(trimmed);
    return isRecord(parsed) ? parsed : null;
  } catch {
    // Deezer has historically returned query-string style tokens.
    const params = new URLSearchParams(trimmed);
    const result: Record<string, string> = {};
    for (const [key, value] of params) result[key] = value;
    return Object.keys(result).length > 0 ? result : null;
  }
}

export async function exchangeDeezerCode(code: string): Promise<DeezerTokens> {
  const { appId, appSecret } = requireDeezerConfig();
  const url = new URL(TOKEN_URL);
  url.searchParams.set("app_id", appId);
  url.searchParams.set("secret", appSecret);
  url.searchParams.set("code", code);
  url.searchParams.set("output", "json");

  let response: Response;
  try {
    response = await fetch(url, { cache: "no-store" });
  } catch {
    throw new ProviderError("network_error", "Could not reach Deezer to finish signing in.");
  }
  const text = await response.text().catch(() => "");
  const data = parseTokenText(text);
  if (!response.ok || !data || !asString(data.access_token)) {
    throw new ProviderError("reauth_required", "Deezer sign-in could not be completed. Please try again.", {
      providerMessage: asString(data?.error) ?? undefined,
    });
  }
  const expires = asNumber(data.expires) ?? 0;
  return {
    accessToken: asString(data.access_token)!,
    expiresAt: expires > 0 ? Date.now() + expires * 1000 : 0,
  };
}

function validateApiUrl(pathOrUrl: string): URL {
  if (pathOrUrl.startsWith("https://")) {
    const url = new URL(pathOrUrl);
    if (url.hostname !== "api.deezer.com" || url.protocol !== "https:") {
      throw new ProviderError("upstream_error", "Unexpected Deezer API URL.");
    }
    url.search = "";
    return url;
  }
  return new URL(`${API_BASE}${pathOrUrl.startsWith("/") ? pathOrUrl : `/${pathOrUrl}`}`);
}

async function deezerRequest<T>(
  accessToken: string,
  pathOrUrl: string,
  params?: Record<string, string | number>,
): Promise<T> {
  const url = validateApiUrl(pathOrUrl);
  if (params) {
    for (const [key, value] of Object.entries(params)) url.searchParams.set(key, String(value));
  }

  let response: Response;
  try {
    response = await fetch(url, {
      headers: { Authorization: `Bearer ${accessToken}`, Accept: "application/json" },
      cache: "no-store",
    });
  } catch {
    throw new ProviderError("network_error", "Could not reach Deezer. Check your connection and try again.");
  }

  if (response.status === 401 || response.status === 403) {
    throw new ProviderError("reauth_required", "Your Deezer session has expired. Please reconnect.");
  }
  if (response.status === 404) {
    throw new ProviderError("not_found", "This item is no longer available in your Deezer library.");
  }
  if (response.status === 429) {
    const retryAfter = Math.max(1, Number(response.headers.get("retry-after")) || 2);
    throw new ProviderError("rate_limited", "Deezer is rate-limiting requests. Pausing briefly…", {
      retryAfter,
    });
  }
  if (!response.ok) {
    throw new ProviderError("upstream_error", "Deezer could not complete this request. Please try again.");
  }

  let data: unknown;
  try {
    data = await response.json();
  } catch {
    throw new ProviderError("upstream_error", "Deezer returned an unreadable response.");
  }

  // Deezer reports many API errors as HTTP 200 with an `error` object.
  if (isRecord(data) && isRecord(data.error)) {
    const error = data.error;
    const message = asString(error.message) ?? "Unknown Deezer error";
    const type = asString(error.type) ?? "";
    const code = asNumber(error.code);
    if (code === 4 || /quota|rate limit|too many/i.test(message)) {
      throw new ProviderError("rate_limited", "Deezer is rate-limiting requests. Pausing briefly…", {
        retryAfter: 2,
      });
    }
    if (type === "OAuthException" || /access token|not authorized|invalid.*token|permission/i.test(message)) {
      throw new ProviderError("reauth_required", "Your Deezer session is no longer valid. Please reconnect.", {
        providerMessage: message,
      });
    }
    if (code === 800 || /no data/i.test(message)) {
      throw new ProviderError("not_found", "This item is no longer available in your Deezer library.");
    }
    throw new ProviderError("upstream_error", "Deezer could not complete this request. Please try again.", {
      providerMessage: message,
    });
  }

  return data as T;
}

export function sanitizeDeezerTracklistUrl(value: unknown): string | undefined {
  const raw = asString(value);
  if (!raw) return undefined;
  try {
    const url = new URL(raw);
    if (url.protocol !== "https:" || url.hostname !== "api.deezer.com") return undefined;
    if (!/^\/user\/[^/]+\/tracks\/?$/.test(url.pathname)) return undefined;
    return `${url.origin}${url.pathname.replace(/\/$/, "")}`;
  } catch {
    return undefined;
  }
}

export async function fetchDeezerProfile(accessToken: string): Promise<{
  id: string;
  displayName: string;
  likedUrl?: string;
}> {
  const me = await deezerRequest<Record<string, unknown>>(accessToken, "/user/me");
  const id = asString(me.id);
  if (!id) throw new ProviderError("upstream_error", "Deezer did not return a profile.");
  return {
    id,
    displayName: asString(me.name) ?? "Deezer listener",
    likedUrl: sanitizeDeezerTracklistUrl(me.tracklist),
  };
}

function mapDeezerTrack(raw: unknown): LibraryTrack | null {
  if (!isRecord(raw)) return null;
  if (asString(raw.type) && raw.type !== "track") return null;
  const id = asString(raw.id);
  const title = asString(raw.title) ?? asString(raw.title_short);
  const artist = isRecord(raw.artist) ? asString(raw.artist.name) : null;
  if (!id || !title || !artist) return null;
  const album = isRecord(raw.album) ? raw.album : null;
  return {
    id,
    title,
    artist,
    album: album ? asString(album.title) : null,
    year: null,
  };
}

function likedTracksUrl(userId: string, likedUrl?: string): string {
  const safe = sanitizeDeezerTracklistUrl(likedUrl);
  return safe ?? `${API_BASE}/user/${encodeURIComponent(userId)}/tracks`;
}

export async function getDeezerOverview(
  accessToken: string,
  session: { userId: string; displayName: string; likedUrl?: string },
): Promise<ProviderOverview> {
  const tracklistUrl = likedTracksUrl(session.userId, session.likedUrl);

  const [likedFirst, playlists] = await Promise.all([
    deezerRequest<Record<string, unknown>>(accessToken, tracklistUrl, { limit: 1, index: 0 }),
    fetchAllDeezerPlaylists(accessToken, session.userId),
  ]);

  return {
    provider: "deezer",
    accountName: session.displayName || "Deezer listener",
    likedCount: asNumber(likedFirst.total),
    playlists,
  };
}

async function fetchAllDeezerPlaylists(
  accessToken: string,
  userId: string,
): Promise<ProviderPlaylist[]> {
  const playlists: ProviderPlaylist[] = [];
  const seen = new Set<string>();
  let index = 0;
  const pageSize = 100;

  for (let page = 0; page < 30; page += 1) {
    const data = await deezerRequest<Record<string, unknown>>(accessToken, "/user/me/playlists", {
      limit: pageSize,
      index,
    });
    const items = Array.isArray(data.data) ? data.data : [];
    for (const raw of items) {
      if (!isRecord(raw)) continue;
      const id = asString(raw.id);
      const name = asString(raw.title) ?? "Untitled playlist";
      if (!id || seen.has(id)) continue;

      const creator = isRecord(raw.creator) ? raw.creator : null;
      const creatorId = creator ? asString(creator.id) : null;
      // Only playlists the user created. Followed/saved playlists are excluded.
      if (creatorId && creatorId !== userId) continue;

      seen.add(id);
      playlists.push({
        id,
        name,
        trackCount: asNumber(raw.nb_tracks) ?? asNumber(raw.nb_songs),
      });
    }
    const total = asNumber(data.total);
    const next = asString(data.next);
    if (!next || items.length === 0) break;
    index += items.length;
    if (total !== null && index >= total) break;
  }
  return playlists;
}

export async function getDeezerLikedPage(
  accessToken: string,
  session: { userId: string; likedUrl?: string },
  offset: number,
): Promise<TrackPage> {
  const pageSize = 100;
  const data = await deezerRequest<Record<string, unknown>>(
    accessToken,
    likedTracksUrl(session.userId, session.likedUrl),
    { limit: pageSize, index: offset },
  );
  const rawItems = Array.isArray(data.data) ? data.data : [];
  const tracks = rawItems
    .map((item) => mapDeezerTrack(item))
    .filter((track): track is LibraryTrack => track !== null);
  const total = asNumber(data.total);
  const hasNext =
    Boolean(asString(data.next)) &&
    rawItems.length > 0 &&
    (total === null || offset + rawItems.length < total);
  return {
    tracks,
    nextOffset: hasNext ? offset + rawItems.length : null,
    total,
    processed: rawItems.length,
  };
}

export async function getDeezerPlaylistPage(
  accessToken: string,
  playlistId: string,
  offset: number,
): Promise<TrackPage> {
  const pageSize = 100;
  const data = await deezerRequest<Record<string, unknown>>(
    accessToken,
    `/playlist/${encodeURIComponent(playlistId)}/tracks`,
    { limit: pageSize, index: offset },
  );
  const rawItems = Array.isArray(data.data) ? data.data : [];
  const tracks = rawItems
    .map((item) => mapDeezerTrack(item))
    .filter((track): track is LibraryTrack => track !== null);
  const total = asNumber(data.total);
  const hasNext =
    Boolean(asString(data.next)) &&
    rawItems.length > 0 &&
    (total === null || offset + rawItems.length < total);
  return {
    tracks,
    nextOffset: hasNext ? offset + rawItems.length : null,
    total,
    processed: rawItems.length,
  };
}
