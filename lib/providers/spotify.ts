import type { LibraryTrack } from "@/lib/top2000/types";
import { requireSpotifyConfig } from "./config";
import {
  ProviderError,
  type ProviderOverview,
  type ProviderPlaylist,
  type TrackPage,
} from "./types";

const API_BASE = "https://api.spotify.com/v1";
const TOKEN_URL = "https://accounts.spotify.com/api/token";

export const SPOTIFY_SCOPES = [
  "user-library-read",
  "playlist-read-private",
  "playlist-read-collaborative",
  "user-read-private",
];

export interface SpotifyTokens {
  accessToken: string;
  refreshToken?: string;
  expiresAt: number;
  scope?: string;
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

async function readErrorBody(response: Response): Promise<{ message?: string; error?: string }> {
  try {
    const data: unknown = await response.json();
    if (isRecord(data)) {
      return {
        message: asString(data.error_description) ?? asString(data.message) ?? undefined,
        error: asString(data.error) ?? undefined,
      };
    }
  } catch {
    // Ignore bodies that are not JSON.
  }
  return {};
}

async function spotifyRequest<T>(
  accessToken: string,
  path: string,
  params?: Record<string, string | number>,
): Promise<T> {
  const url = new URL(`${API_BASE}${path.startsWith("/") ? path : `/${path}`}`);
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
    throw new ProviderError("network_error", "Could not reach Spotify. Check your connection and try again.");
  }

  if (response.ok) return (await response.json()) as T;

  const details = await readErrorBody(response);
  if (response.status === 401) {
    throw new ProviderError("reauth_required", "Your Spotify session has expired. Please reconnect.");
  }
  if (response.status === 403) {
    throw new ProviderError(
      "forbidden",
      "Spotify refused access to this data. Development Mode apps only work for allowlisted users and require the app owner to have Spotify Premium.",
      { providerMessage: details.message },
    );
  }
  if (response.status === 404) {
    throw new ProviderError("not_found", "This item is no longer available in your Spotify library.");
  }
  if (response.status === 429) {
    const retryAfter = Math.max(1, Number(response.headers.get("retry-after")) || 1);
    throw new ProviderError("rate_limited", "Spotify is rate-limiting requests. Pausing briefly…", {
      retryAfter,
    });
  }
  throw new ProviderError("upstream_error", "Spotify could not complete this request. Please try again.", {
    providerMessage: details.message,
  });
}

function parseTokenResponse(data: unknown, previousRefreshToken?: string): SpotifyTokens {
  if (!isRecord(data) || !asString(data.access_token)) {
    throw new ProviderError("reauth_required", "Spotify did not return a valid access token.");
  }
  const expiresIn = asNumber(data.expires_in) ?? 3600;
  return {
    accessToken: asString(data.access_token)!,
    refreshToken: asString(data.refresh_token) ?? previousRefreshToken,
    expiresAt: Date.now() + expiresIn * 1000,
    scope: asString(data.scope) ?? undefined,
  };
}

export async function exchangeSpotifyCode(
  code: string,
  codeVerifier: string,
  redirectUri: string,
): Promise<SpotifyTokens> {
  const { clientId } = requireSpotifyConfig();
  const body = new URLSearchParams({
    grant_type: "authorization_code",
    code,
    redirect_uri: redirectUri,
    client_id: clientId,
    code_verifier: codeVerifier,
  });
  let response: Response;
  try {
    response = await fetch(TOKEN_URL, {
      method: "POST",
      headers: { "Content-Type": "application/x-www-form-urlencoded" },
      body,
      cache: "no-store",
    });
  } catch {
    throw new ProviderError("network_error", "Could not reach Spotify to finish signing in.");
  }
  const data: unknown = await response.json().catch(() => null);
  if (!response.ok) {
    const parsed = isRecord(data) ? data : {};
    throw new ProviderError("reauth_required", "Spotify sign-in could not be completed. Please try again.", {
      providerMessage: asString(parsed.error_description) ?? undefined,
    });
  }
  return parseTokenResponse(data);
}

export async function refreshSpotifyTokens(refreshToken: string): Promise<SpotifyTokens> {
  const { clientId } = requireSpotifyConfig();
  const body = new URLSearchParams({
    grant_type: "refresh_token",
    refresh_token: refreshToken,
    client_id: clientId,
  });
  let response: Response;
  try {
    response = await fetch(TOKEN_URL, {
      method: "POST",
      headers: { "Content-Type": "application/x-www-form-urlencoded" },
      body,
      cache: "no-store",
    });
  } catch {
    throw new ProviderError("network_error", "Could not reach Spotify to refresh your session.");
  }
  const data: unknown = await response.json().catch(() => null);
  if (!response.ok) {
    throw new ProviderError("reauth_required", "Your Spotify session has expired. Please reconnect.");
  }
  return parseTokenResponse(data, refreshToken);
}

export async function fetchSpotifyProfile(accessToken: string): Promise<{
  id: string;
  displayName: string;
}> {
  const me = await spotifyRequest<Record<string, unknown>>(accessToken, "/me");
  const id = asString(me.id);
  if (!id) throw new ProviderError("upstream_error", "Spotify did not return a profile.");
  return { id, displayName: asString(me.display_name) ?? "Spotify listener" };
}

function mapSpotifyTrack(raw: unknown): LibraryTrack | null {
  if (!isRecord(raw)) return null;
  if (asString(raw.type) && raw.type !== "track") return null;
  if (raw.is_local === true) return null;
  const id = asString(raw.id);
  const title = asString(raw.name);
  if (!id || !title) return null;

  const artists = Array.isArray(raw.artists)
    ? raw.artists
        .map((artist) => (isRecord(artist) ? asString(artist.name) : null))
        .filter((name): name is string => Boolean(name))
    : [];
  if (artists.length === 0) return null;

  const album = isRecord(raw.album) ? raw.album : null;
  const releaseDate = album ? asString(album.release_date) : null;
  const year = releaseDate && /^\d{4}/.test(releaseDate) ? Number(releaseDate.slice(0, 4)) : null;

  return {
    id,
    title,
    artist: artists.join(", "),
    album: album ? asString(album.name) : null,
    year,
  };
}

function mapPlaylistPageItems(rawItems: unknown[]): LibraryTrack[] {
  const tracks: LibraryTrack[] = [];
  for (const entry of rawItems) {
    if (!isRecord(entry)) continue;
    const rawTrack = isRecord(entry.item) ? entry.item : isRecord(entry.track) ? entry.track : null;
    const mapped = mapSpotifyTrack(rawTrack);
    if (mapped) tracks.push(mapped);
  }
  return tracks;
}

export async function getSpotifyOverview(
  accessToken: string,
  session: { userId: string; displayName: string },
): Promise<ProviderOverview> {
  const [likedFirst, playlists] = await Promise.all([
    spotifyRequest<Record<string, unknown>>(accessToken, "/me/tracks", { limit: 1, offset: 0 }),
    fetchAllOwnedSpotifyPlaylists(accessToken, session.userId),
  ]);

  return {
    provider: "spotify",
    accountName: session.displayName || "Spotify listener",
    likedCount: asNumber(likedFirst.total) ?? 0,
    playlists,
  };
}

async function fetchAllOwnedSpotifyPlaylists(
  accessToken: string,
  userId: string,
): Promise<ProviderPlaylist[]> {
  const playlists: ProviderPlaylist[] = [];
  const seen = new Set<string>();
  let offset = 0;
  const pageSize = 50;

  for (let page = 0; page < 60; page += 1) {
    const data = await spotifyRequest<Record<string, unknown>>(accessToken, "/me/playlists", {
      limit: pageSize,
      offset,
    });
    const items = Array.isArray(data.items) ? data.items : [];
    for (const raw of items) {
      if (!isRecord(raw)) continue;
      const id = asString(raw.id);
      const name = asString(raw.name) ?? "Untitled playlist";
      if (!id || seen.has(id)) continue;
      const owner = isRecord(raw.owner) ? raw.owner : null;
      const owned = owner ? asString(owner.id) === userId : false;
      const collaborative = raw.collaborative === true;
      // Followed playlists are metadata-only in Spotify's current API; only
      // playlists the listener owns or collaborates on are in scope.
      if (!owned && !collaborative) continue;
      const counts = isRecord(raw.items)
        ? asNumber(raw.items.total)
        : isRecord(raw.tracks)
          ? asNumber(raw.tracks.total)
          : null;
      seen.add(id);
      playlists.push({
        id,
        name,
        trackCount: counts,
        ...(collaborative && !owned ? { collaborative: true } : {}),
      });
    }
    const next = asString(data.next);
    if (!next || items.length === 0) break;
    offset += items.length;
  }
  return playlists;
}

export async function getSpotifyLikedPage(accessToken: string, offset: number): Promise<TrackPage> {
  const pageSize = 50;
  const data = await spotifyRequest<Record<string, unknown>>(accessToken, "/me/tracks", {
    limit: pageSize,
    offset,
  });
  const rawItems = Array.isArray(data.items) ? data.items : [];
  const tracks: LibraryTrack[] = [];
  for (const entry of rawItems) {
    if (!isRecord(entry)) continue;
    const rawTrack = isRecord(entry.track) ? entry.track : isRecord(entry.item) ? entry.item : null;
    const mapped = mapSpotifyTrack(rawTrack);
    if (mapped) tracks.push(mapped);
  }
  const hasNext = Boolean(asString(data.next)) && rawItems.length > 0;
  return {
    tracks,
    nextOffset: hasNext ? offset + rawItems.length : null,
    total: asNumber(data.total),
    processed: rawItems.length,
  };
}

export async function getSpotifyPlaylistPage(
  accessToken: string,
  playlistId: string,
  offset: number,
): Promise<TrackPage> {
  const pageSize = 100;
  const params = { limit: pageSize, offset };
  let data: Record<string, unknown>;
  try {
    data = await spotifyRequest<Record<string, unknown>>(
      accessToken,
      `/playlists/${encodeURIComponent(playlistId)}/items`,
      params,
    );
  } catch (error) {
    // Existing Development Mode apps may still be served the pre-migration
    // `/tracks` route. Supporting both keeps the adapter compatible.
    if (error instanceof ProviderError && error.code === "not_found") {
      data = await spotifyRequest<Record<string, unknown>>(
        accessToken,
        `/playlists/${encodeURIComponent(playlistId)}/tracks`,
        params,
      );
    } else {
      throw error;
    }
  }

  const rawItems = Array.isArray(data.items) ? data.items : [];
  const tracks = mapPlaylistPageItems(rawItems);
  const hasNext = Boolean(asString(data.next)) && rawItems.length > 0;
  return {
    tracks,
    nextOffset: hasNext ? offset + rawItems.length : null,
    total: asNumber(data.total),
    processed: rawItems.length,
  };
}
