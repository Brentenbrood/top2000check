import { generateKeyPairSync } from "node:crypto";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { decodeJwt, decodeProtectedHeader } from "jose";
import {
  getAppleDeveloperToken,
  getAppleLikedPage,
  getAppleOverview,
  getApplePlaylistPage,
} from "@/lib/providers/apple";
import {
  exchangeDeezerCode,
  getDeezerLikedPage,
  getDeezerOverview,
  getDeezerPlaylistPage,
  sanitizeDeezerTracklistUrl,
} from "@/lib/providers/deezer";
import {
  exchangeSpotifyCode,
  getSpotifyLikedPage,
  getSpotifyOverview,
  getSpotifyPlaylistPage,
  refreshSpotifyTokens,
} from "@/lib/providers/spotify";
import { ProviderError } from "@/lib/providers/types";

function jsonResponse(body: unknown, status = 200, headers: Record<string, string> = {}): Response {
  return new Response(JSON.stringify(body), {
    status,
    headers: { "content-type": "application/json", ...headers },
  });
}

function requestUrl(input: Parameters<typeof fetch>[0]): URL {
  if (typeof input === "string") return new URL(input);
  if (input instanceof URL) return input;
  return new URL(input.url);
}

const originalEnv = { ...process.env };

beforeEach(() => {
  process.env.SPOTIFY_CLIENT_ID = "spotify-test-client";
  process.env.DEEZER_APP_ID = "deezer-test-app";
  process.env.DEEZER_APP_SECRET = "deezer-test-secret";
});

afterEach(() => {
  vi.unstubAllGlobals();
  process.env = { ...originalEnv };
});

describe("Spotify adapter", () => {
  it("maps liked tracks, skips non-track entries, and paginates on raw items", async () => {
    const fetchMock = vi.fn(async (input: Parameters<typeof fetch>[0]) => {
      const url = requestUrl(input);
      expect(url.pathname).toBe("/v1/me/tracks");
      const offset = url.searchParams.get("offset");
      if (offset === "0") {
        return jsonResponse({
          items: [
            {
              added_at: "2026-01-01",
              track: {
                id: "t1",
                type: "track",
                name: "Bohemian Rhapsody (2011 Remaster)",
                artists: [{ name: "Queen" }],
                album: { name: "A Night at the Opera", release_date: "1975-11-21" },
              },
            },
            { added_at: "2026-01-02", track: { id: "ep1", type: "episode", name: "Not a song" } },
          ],
          total: 3,
          next: "https://api.spotify.com/v1/me/tracks?offset=2",
        });
      }
      return jsonResponse({
        items: [{ track: { id: "local1", type: "track", name: "Local file", is_local: true, artists: [{ name: "X" }] } }],
        total: 3,
        next: null,
      });
    });
    vi.stubGlobal("fetch", fetchMock);

    const first = await getSpotifyLikedPage("token", 0);
    expect(first.tracks).toEqual([
      {
        id: "t1",
        title: "Bohemian Rhapsody (2011 Remaster)",
        artist: "Queen",
        album: "A Night at the Opera",
        year: 1975,
      },
    ]);
    expect(first.nextOffset).toBe(2);
    expect(first.processed).toBe(2);
    expect(first.total).toBe(3);

    const second = await getSpotifyLikedPage("token", 2);
    expect(second.tracks).toEqual([]);
    expect(second.nextOffset).toBeNull();
    expect(second.processed).toBe(1);
  });

  it("includes owned and collaborative playlists but excludes followed playlists", async () => {
    vi.stubGlobal(
      "fetch",
      vi.fn(async (input: Parameters<typeof fetch>[0]) => {
        const url = requestUrl(input);
        if (url.pathname === "/v1/me/tracks") {
          return jsonResponse({ items: [], total: 12 });
        }
        if (url.pathname === "/v1/me/playlists") {
          return jsonResponse({
            items: [
              {
                id: "owned1",
                name: "Roadtrip",
                owner: { id: "me" },
                collaborative: false,
                items: { total: 10 },
              },
              {
                id: "followed1",
                name: "Some editorial list",
                owner: { id: "spotify" },
                collaborative: false,
                tracks: { total: 100 },
              },
              {
                id: "collab1",
                name: "Shared mix",
                owner: { id: "friend" },
                collaborative: true,
                items: { total: 4 },
              },
              { id: null, name: "Broken" },
            ],
            next: null,
          });
        }
        throw new Error(`Unexpected request: ${url}`);
      }),
    );

    const overview = await getSpotifyOverview("token", { userId: "me", displayName: "Sam" });
    expect(overview.provider).toBe("spotify");
    expect(overview.accountName).toBe("Sam");
    expect(overview.likedCount).toBe(12);
    expect(overview.playlists).toEqual([
      { id: "owned1", name: "Roadtrip", trackCount: 10, collaborative: undefined },
      { id: "collab1", name: "Shared mix", trackCount: 4, collaborative: true },
    ]);
  });

  it("uses /items and falls back to /tracks for older development apps", async () => {
    const paths: string[] = [];
    vi.stubGlobal(
      "fetch",
      vi.fn(async (input: Parameters<typeof fetch>[0]) => {
        const url = requestUrl(input);
        paths.push(url.pathname);
        if (url.pathname.endsWith("/items")) {
          return jsonResponse({ error: { message: "Not found" } }, 404);
        }
        return jsonResponse({
          items: [
            {
              item: {
                id: "t2",
                type: "track",
                name: "Africa",
                artists: [{ name: "Toto" }],
                album: { name: "Toto IV", release_date: "1982" },
              },
            },
            { item: { id: "t3", type: "episode", name: "Podcast" } },
            { item: null },
          ],
          total: 2,
          next: null,
        });
      }),
    );

    const page = await getSpotifyPlaylistPage("token", "owned1", 0);
    expect(paths).toEqual(["/v1/playlists/owned1/items", "/v1/playlists/owned1/tracks"]);
    expect(page.tracks).toHaveLength(1);
    expect(page.tracks[0]).toMatchObject({ id: "t2", title: "Africa", artist: "Toto", year: 1982 });
    expect(page.processed).toBe(3);
    expect(page.nextOffset).toBeNull();
  });

  it("turns Spotify errors into typed provider errors", async () => {
    vi.stubGlobal(
      "fetch",
      vi.fn(async (input: Parameters<typeof fetch>[0]) => {
        const url = requestUrl(input);
        if (url.pathname === "/v1/me/tracks" && url.searchParams.get("limit") === "1") {
          return jsonResponse({ error: { message: "Invalid access token" } }, 401);
        }
        if (url.pathname === "/v1/me/tracks") {
          return jsonResponse({ error: { message: "Too many requests" } }, 429, { "retry-after": "7" });
        }
        return jsonResponse({ error: { message: "Forbidden" } }, 403);
      }),
    );

    await expect(getSpotifyLikedPage("token", 0)).rejects.toMatchObject({
      name: "ProviderError",
      code: "rate_limited",
      retryAfter: 7,
      status: 429,
    });
    await expect(getSpotifyOverview("token", { userId: "me", displayName: "Sam" })).rejects.toMatchObject({
      code: "reauth_required",
      status: 401,
    });
    await expect(getSpotifyPlaylistPage("token", "pl", 0)).rejects.toMatchObject({
      code: "forbidden",
      status: 403,
    });
  });

  it("turns upstream timeouts and connection failures into typed network errors", async () => {
    vi.stubGlobal(
      "fetch",
      vi.fn(async () => {
        throw new DOMException("The operation was aborted due to timeout", "TimeoutError");
      }),
    );
    await expect(getSpotifyLikedPage("token", 0)).rejects.toMatchObject({
      name: "ProviderError",
      code: "network_error",
      status: 503,
      message: expect.stringContaining("took too long to respond"),
    });

    vi.stubGlobal(
      "fetch",
      vi.fn(async () => {
        throw new TypeError("fetch failed");
      }),
    );
    await expect(getDeezerPlaylistPage("token", "1", 0)).rejects.toMatchObject({
      name: "ProviderError",
      code: "network_error",
      status: 503,
      message: expect.stringContaining("Could not reach Deezer"),
    });
  });

  it("exchanges and refreshes tokens using PKCE form posts", async () => {
    const calls: Array<{ url: string; body: URLSearchParams }> = [];
    vi.stubGlobal(
      "fetch",
      vi.fn(async (input: Parameters<typeof fetch>[0], init?: RequestInit) => {
        const url = requestUrl(input);
        const body = new URLSearchParams(String(init?.body ?? ""));
        calls.push({ url: url.href, body });
        if (body.get("grant_type") === "refresh_token") {
          return jsonResponse({
            access_token: "fresh-access",
            refresh_token: "rotated-refresh",
            expires_in: 3600,
          });
        }
        return jsonResponse({
          access_token: "new-access",
          refresh_token: "new-refresh",
          expires_in: 3600,
        });
      }),
    );

    const exchanged = await exchangeSpotifyCode("auth-code", "verifier-123", "https://app.test/api/auth/spotify/callback");
    expect(exchanged).toMatchObject({
      accessToken: "new-access",
      refreshToken: "new-refresh",
    });
    expect(exchanged.expiresAt).toBeGreaterThan(Date.now());
    expect(calls[0].url).toBe("https://accounts.spotify.com/api/token");
    expect(calls[0].body.get("code_verifier")).toBe("verifier-123");
    expect(calls[0].body.get("client_id")).toBe("spotify-test-client");
    expect(calls[0].body.get("client_secret")).toBeNull();

    const refreshed = await refreshSpotifyTokens("old-refresh");
    expect(refreshed).toMatchObject({
      accessToken: "fresh-access",
      refreshToken: "rotated-refresh",
    });
    expect(calls[1].body.get("refresh_token")).toBe("old-refresh");
  });
});

describe("Deezer adapter", () => {
  it("reads liked tracks through the profile's tracklist URL and maps playlists", async () => {
    const seen: string[] = [];
    vi.stubGlobal(
      "fetch",
      vi.fn(async (input: Parameters<typeof fetch>[0]) => {
        const url = requestUrl(input);
        seen.push(url.pathname + url.search);
        if (url.pathname === "/user/42/tracks" && url.searchParams.get("limit") === "1") {
          return jsonResponse({ data: [], total: 7 });
        }
        if (url.pathname === "/user/42/tracks") {
          return jsonResponse({
            data: [
              { id: 10, type: "track", title: "Door De Wind", artist: { name: "Miss Montreal" }, album: { title: "Over Zoveel Mensen" } },
              { id: 11, type: "podcast", title: "Not a track" },
            ],
            total: 2,
            next: undefined,
          });
        }
        if (url.pathname === "/user/me/playlists") {
          return jsonResponse({
            data: [
              { id: 1, title: "Mine", nb_tracks: 2, creator: { id: 42 } },
              { id: 2, title: "Followed", nb_tracks: 50, creator: { id: 99 } },
              { id: 3, title: "Second own list", nb_tracks: 1, creator: { id: 42 } },
            ],
            total: 3,
            next: null,
          });
        }
        if (url.pathname === "/playlist/1/tracks") {
          return jsonResponse({
            data: [{ id: 10, type: "track", title: "Door De Wind", artist: { name: "Miss Montreal" } }],
            total: 1,
            next: null,
          });
        }
        throw new Error(`Unexpected request: ${url}`);
      }),
    );

    const session = {
      userId: "42",
      displayName: "Robin",
      likedUrl: "https://api.deezer.com/user/42/tracks",
    };
    const overview = await getDeezerOverview("token", session);
    expect(overview.likedCount).toBe(7);
    expect(overview.playlists).toEqual([
      { id: "1", name: "Mine", trackCount: 2 },
      { id: "3", name: "Second own list", trackCount: 1 },
    ]);

    const liked = await getDeezerLikedPage("token", session, 0);
    expect(liked.tracks).toHaveLength(1);
    expect(liked.tracks[0]).toMatchObject({ id: "10", title: "Door De Wind", artist: "Miss Montreal" });
    expect(liked.processed).toBe(2);
    expect(liked.nextOffset).toBeNull();

    const playlist = await getDeezerPlaylistPage("token", "1", 0);
    expect(playlist.tracks[0]).toMatchObject({ id: "10", title: "Door De Wind" });
    expect(seen.some((entry) => entry.startsWith("/user/42/tracks"))).toBe(true);
  });

  it("recognises Deezer errors that arrive with HTTP 200", async () => {
    let response: Response = jsonResponse({ error: { type: "Exception", message: "Quota limit exceeded", code: 4 } });
    vi.stubGlobal("fetch", vi.fn(async () => response));

    await expect(getDeezerPlaylistPage("token", "1", 0)).rejects.toMatchObject({
      name: "ProviderError",
      code: "rate_limited",
      retryAfter: 2,
    });

    response = jsonResponse({ error: { type: "OAuthException", message: "Invalid OAuth access token", code: 300 } });
    await expect(getDeezerPlaylistPage("token", "1", 0)).rejects.toMatchObject({
      code: "reauth_required",
    });
  });

  it("parses Deezer's JSON and query-string token responses", async () => {
    vi.stubGlobal(
      "fetch",
      vi
        .fn()
        .mockResolvedValueOnce(jsonResponse({ access_token: "json-token", expires: 3600 }))
        .mockResolvedValueOnce(
          new Response("access_token=legacy-token&expires=0", { status: 200, headers: { "content-type": "text/plain" } }),
        ),
    );

    const jsonToken = await exchangeDeezerCode("code-1");
    expect(jsonToken.accessToken).toBe("json-token");
    expect(jsonToken.expiresAt).toBeGreaterThan(Date.now());

    const legacyToken = await exchangeDeezerCode("code-2");
    expect(legacyToken.accessToken).toBe("legacy-token");
    expect(legacyToken.expiresAt).toBe(0);
  });

  it("only accepts Deezer tracklist URLs on api.deezer.com", () => {
    expect(sanitizeDeezerTracklistUrl("https://api.deezer.com/user/42/tracks?access_token=leak")).toBe(
      "https://api.deezer.com/user/42/tracks",
    );
    expect(sanitizeDeezerTracklistUrl("https://evil.example/user/42/tracks")).toBeUndefined();
    expect(sanitizeDeezerTracklistUrl("http://api.deezer.com/user/42/tracks")).toBeUndefined();
    expect(sanitizeDeezerTracklistUrl("javascript:alert(1)")).toBeUndefined();
  });
});

describe("Apple Music adapter", () => {
  const { privateKey } = generateKeyPairSync("ec", { namedCurve: "P-256" });
  const pem = privateKey.export({ type: "pkcs8", format: "pem" }).toString();

  beforeEach(() => {
    process.env.APPLE_TEAM_ID = "TEAM123456";
    process.env.APPLE_KEY_ID = "KEY1234567";
    // Use escaped newlines, as they typically appear in hosting dashboards.
    process.env.APPLE_MUSIC_PRIVATE_KEY = pem.replace(/\n/g, "\\n");
  });

  it("signs a short-lived ES256 developer token from the MusicKit key", async () => {
    const token = await getAppleDeveloperToken();
    const header = decodeProtectedHeader(token);
    const payload = decodeJwt(token);
    expect(header.alg).toBe("ES256");
    expect(header.kid).toBe("KEY1234567");
    expect(payload.iss).toBe("TEAM123456");
    const now = Math.floor(Date.now() / 1000);
    expect(payload.exp).toBeGreaterThan(now + 600);
    expect(payload.exp).toBeLessThan(now + 7200);
  });

  it("fetches editable library playlists and maps library songs and playlist tracks", async () => {
    vi.stubGlobal(
      "fetch",
      vi.fn(async (input: Parameters<typeof fetch>[0], init?: RequestInit) => {
        const url = requestUrl(input);
        const headers = new Headers(init?.headers);
        expect(headers.get("Authorization")).toMatch(/^Bearer /);
        expect(headers.get("Music-User-Token")).toBe("user-token");

        if (url.pathname === "/v1/me/library/songs" && url.searchParams.get("limit") === "1") {
          return jsonResponse({ data: [], meta: { total: 3 } });
        }
        if (url.pathname === "/v1/me/library/playlists") {
          return jsonResponse({
            data: [
              { id: "p.own", attributes: { name: "Roadtrip", canEdit: true } },
              { id: "p.saved", attributes: { name: "Saved playlist", canEdit: false } },
              { id: "p.own2", attributes: { name: "No flag playlist" } },
            ],
            meta: { total: 3 },
            next: null,
          });
        }
        if (url.pathname === "/v1/me/library/songs") {
          const offset = Number(url.searchParams.get("offset") ?? 0);
          if (offset === 0) {
            return jsonResponse({
              data: [
                {
                  id: "i.song1",
                  type: "library-songs",
                  attributes: {
                    name: "Fix You",
                    artistName: "Coldplay",
                    albumName: "X&Y",
                    releaseDate: "2005-06-07",
                  },
                },
                {
                  id: "i.song2",
                  type: "library-songs",
                  attributes: { name: "Another 45 Miles", artistName: "Golden Earring" },
                },
              ],
              meta: { total: 3 },
              next: "/v1/me/library/songs?offset=2",
            });
          }
          return jsonResponse({
            data: [
              {
                id: "i.song3",
                type: "library-songs",
                attributes: { name: "Roller Coaster", artistName: "Danny Vera" },
              },
            ],
            meta: { total: 3 },
            next: null,
          });
        }
        if (url.pathname === "/v1/me/library/playlists/p.own/tracks") {
          return jsonResponse({
            data: [
              {
                id: "i.song1",
                type: "library-songs",
                attributes: { name: "Fix You", artistName: "Coldplay" },
              },
            ],
            meta: { total: 1 },
            next: null,
          });
        }
        throw new Error(`Unexpected request: ${url}`);
      }),
    );

    const overview = await getAppleOverview("user-token");
    expect(overview.provider).toBe("apple");
    expect(overview.likedCount).toBe(3);
    expect(overview.playlists).toEqual([
      { id: "p.own", name: "Roadtrip", trackCount: null },
      { id: "p.own2", name: "No flag playlist", trackCount: null },
    ]);

    const page1 = await getAppleLikedPage("user-token", 0);
    expect(page1.tracks[0]).toEqual({
      id: "i.song1",
      title: "Fix You",
      artist: "Coldplay",
      album: "X&Y",
      year: 2005,
    });
    expect(page1.tracks[1]?.year).toBeNull();
    expect(page1.nextOffset).toBe(2);
    expect(page1.processed).toBe(2);

    const page2 = await getAppleLikedPage("user-token", 2);
    expect(page2.tracks).toHaveLength(1);
    expect(page2.nextOffset).toBeNull();

    const playlistPage = await getApplePlaylistPage("user-token", "p.own", 0);
    expect(playlistPage.tracks[0]).toMatchObject({ id: "i.song1", title: "Fix You" });
    expect(playlistPage.nextOffset).toBeNull();
  });

  it("asks the user to reconnect when Apple rejects the user token", async () => {
    vi.stubGlobal(
      "fetch",
      vi.fn(async () =>
        jsonResponse({ errors: [{ title: "Unauthorized", detail: "Invalid authentication" }] }, 401),
      ),
    );
    await expect(getAppleLikedPage("expired-token", 0)).rejects.toMatchObject({
      name: "ProviderError",
      code: "reauth_required",
      status: 401,
    });
  });

  it("throws a typed configuration error when the signing key is malformed", async () => {
    process.env.APPLE_MUSIC_PRIVATE_KEY = "not-a-key";
    await expect(getAppleDeveloperToken()).rejects.toBeInstanceOf(ProviderError);
  });
});
