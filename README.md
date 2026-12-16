# Top 2000 Checker

Connect a streaming account and find out how many of your liked songs and own playlists appear in the **NPO Radio 2 Top 2000 — editie 2026**.

Built with Next.js 16 (App Router), TypeScript and plain CSS. The song dataset is generated from the supplied Excel workbook. Libraries are read through official provider APIs, compared against the list **in the browser**, and never stored in a database.

## What works

- **Spotify** — OAuth 2.0 Authorization Code + PKCE. Reads Liked Songs, playlists you own or collaborate on, and their items.
- **Deezer** — OAuth. Reads favourite tracks, playlists you created, and their tracks.
- **Apple Music** — MusicKit JS sign-in with a server-signed ES256 developer token. Reads Library Songs and playlists you can edit.
- **Demo library** — a built-in 49-song sample across 4 sources that works with no credentials and demonstrates every part of the result.
- **Results** — headline count, highest entry, per-source breakdown, search, source filter, and separate tabs for counted matches, possible matches, different versions and songs not in the list. Focus moves to the result summary when a scan finishes.
- **Loading modal** — every provider connection shows a blocking branded progress dialog: while the OAuth URL is prepared, during the provider redirect, while Apple Music opens, and while sign-in completes on return.
- **Resilient scans** — provider requests time out after 15 seconds, rate limits and transient failures are retried, and “Try again” resumes from the failed source/page instead of restarting completed sources.
- **Dutch by default, English on demand** — a compact NL/EN picker in every header switches the entire interface, errors, privacy page and document metadata. The choice is stored in `localStorage` and the `t2k_locale` cookie.
- **Privacy-first** — no database, no analytics. Provider tokens live in an encrypted HTTP-only cookie (Spotify/Deezer) or `sessionStorage` (Apple Music user token) and are cleared on disconnect.

| Provider | Needs credentials? | Notes |
| --- | --- | --- |
| Demo | No | Always available |
| Spotify | `SPOTIFY_CLIENT_ID` | Development Mode limits apply — see below |
| Deezer | `DEEZER_APP_ID`, `DEEZER_APP_SECRET` | New app registration has been intermittently closed by Deezer |
| Apple Music | `APPLE_TEAM_ID`, `APPLE_KEY_ID`, `APPLE_MUSIC_PRIVATE_KEY` | Paid Apple Developer Program membership + active Apple Music subscription |

**YouTube Music is intentionally not implemented as a login provider.** It has no official API for Liked Music or the YouTube Music library; unofficial libraries rely on extracted browser credentials and break easily. A future import route could accept public playlist links, but it would not cover Liked Music.

## Quick start

Requires Node.js 22.12+, 24, or 26+ (matching the Vitest 5 toolchain; tested on Node 26).

```bash
npm install
cp .env.example .env.local   # optional for demo mode
npm run dev
```

Open <http://localhost:3000> and choose **Open demo library**. No credentials are needed to try the complete flow.

Validation commands:

```bash
npm test          # 47 unit/integration tests (Vitest)
npm run typecheck
npm run build
npm run import:data
```

## Environment variables

Copy `.env.example` to `.env.local` and fill in only the providers you want to enable. The landing page only renders streaming services whose credentials are configured; when none are configured it shows the demo option and a short setup note instead.

| Variable | Purpose |
| --- | --- |
| `SESSION_SECRET` | **Required in production.** Long random string used to encrypt session/state cookies. Generate with `openssl rand -base64 48`. In development an insecure built-in fallback is used. |
| `NEXT_PUBLIC_APP_URL` | **Required in production.** Public origin, e.g. `https://top2000.example.com` or `http://localhost:3000`. OAuth redirect URIs are built from it; production refuses to fall back to request `Host` headers. In development the request origin (or localhost) is used as a fallback. |
| `SPOTIFY_CLIENT_ID` | Spotify app client ID (PKCE, so no client secret). |
| `DEEZER_APP_ID` | Deezer application ID. |
| `DEEZER_APP_SECRET` | Deezer application secret. |
| `APPLE_TEAM_ID` | Apple Developer Team ID. |
| `APPLE_KEY_ID` | Key ID of the MusicKit signing key. |
| `APPLE_MUSIC_PRIVATE_KEY` | Contents of the `.p8` MusicKit key. Literal newlines or `\n` escapes both work. |

Never commit `.env.local`.

## Provider setup

### Spotify

1. Create an app in the [Spotify Developer Dashboard](https://developer.spotify.com/dashboard).
2. Add the redirect URI exactly as it will be called:
   - Local: `http://127.0.0.1:3000/api/auth/spotify/callback` (or `http://localhost:3000/...`; it must match `NEXT_PUBLIC_APP_URL` and the dashboard entry)
   - Production: `https://your-domain.example/api/auth/spotify/callback`
3. Put the Client ID in `SPOTIFY_CLIENT_ID`.

Requested scopes are read-only: `user-library-read`, `playlist-read-private`, `playlist-read-collaborative`, `user-read-private`.

The adapter uses the current Web API shapes:

- `GET /v1/me/tracks` for saved songs.
- `GET /v1/me/playlists` for playlists; only items owned by the user or marked collaborative are listed.
- `GET /v1/playlists/{id}/items` for playlist contents, with a fallback to `/tracks` for existing Development Mode apps that still receive the pre-migration route.
- Playlist item wrappers are read from `item` or `track`; episodes, local files and null entries are skipped.

**Important Development Mode limits (2026):** the app owner needs an active Spotify Premium subscription and new Development Mode apps are limited to five authorized users (who must be added in the dashboard). Extended Quota Mode is aimed at established organizations with very large audiences and is not a realistic path for a small project. For a public launch beyond a handful of testers you would need another arrangement with Spotify; the app surfaces 403/allowlist errors clearly when this bites.

Tokens refresh transparently; a rotated refresh token replaces the old one in the encrypted session cookie.

### Deezer

1. Create an application in the [Deezer developer portal](https://developers.deezer.com/myapps) and note the Application ID and Secret Key.
2. Register the redirect URI:
   - Local: `http://localhost:3000/api/auth/deezer/callback`
   - Production: `https://your-domain.example/api/auth/deezer/callback`
3. Set `DEEZER_APP_ID` and `DEEZER_APP_SECRET`.

The authorization URL requests `basic_access,offline_access` only: read profile/favourites/playlists and a token that does not expire on its own. `manage_library` (write access) is **not** requested. The session cookie still expires after 8 hours and is cleared by Disconnect.

Deezer's developer portal has intermittently stopped accepting new app registrations. If you cannot create an app or the env vars are absent, Deezer is not shown as an option on the landing page. The adapter reads favourite tracks through the `tracklist` URL returned by `/user/me`, lists own playlists via `/user/me/playlists` (filtered by creator ID), and reads playlist tracks via `/playlist/{id}/tracks`. Deezer error objects returned with HTTP 200 are converted to typed errors (rate limit, re-auth, not found).

### Apple Music

Apple Music requires a **paid Apple Developer Program membership** (for the MusicKit signing key) and each listener needs an active Apple Music subscription.

1. In Certificates, Identifiers & Profiles, create a **MusicKit key** and download the `.p8` file once. Note the Key ID and your Team ID.
2. Set `APPLE_TEAM_ID`, `APPLE_KEY_ID`, and `APPLE_MUSIC_PRIVATE_KEY` (paste the `.p8` PEM contents).
3. If you later add a custom domain, configure it for MusicKit in the Apple Developer portal.

How it works:

- The server signs a one-hour ES256 developer token with the `.p8` key (`jose`).
- When Apple Music is enabled, the page preloads MusicKit JS (`https://js-cdn.music.apple.com/musickit/v3/musickit.js`) and calls `MusicKit.configure()`.
- Clicking **Continue with Apple Music** calls `music.authorize()`. The resulting Music User Token is kept in `sessionStorage` for that tab only and sent to this app's API routes via the `x-apple-music-user-token` header.
- The server proxies `/v1/me/library/songs`, `/v1/me/library/playlists` and `/v1/me/library/playlists/{id}/tracks` using both tokens.

Scope details:

- Saved songs are read from **Library Songs**. Apple's Favorite Songs mechanism adds favourites to the library; songs that were only rated without being added are not exposed as a list by the API.
- Only library playlists with `canEdit !== false` are included, so saved/followed playlists that cannot be edited are excluded.
- Apple's playlist list endpoint does not include track counts, so those show “Counted during scan” and progress is estimated until each page returns.
- Music User Tokens expire and cannot be refreshed with a normal OAuth refresh flow. When Apple rejects a token the UI asks you to reconnect.

## The Top 2000 dataset

The source of truth is `NPORADIO2TOP2000-2026.xlsx` in the repository root. `npm run import:data` validates and converts it into `data/top2000/2026.json`:

- One sheet (`Sheet1`): title row, header row `Notering | Titel | Artiest | Jaartal`, then 2,000 songs.
- Checks: exactly 2,000 rows, integer ranks 1–2000 with no gaps or duplicates, non-empty title and artist, integer year between 1900 and the edition year, no duplicate normalized title + artist pair.
- Collapses extra whitespace (two cells have a double space before `(Albumversie)`).
- Records the source filename, SHA-256 hash, import timestamp, count and edition in the JSON.

Current import: 2,000 songs, SHA-256 `b3da2d504c4c573a4fb2f9f2d5626c7d2066d3ccd89b6e8b741ab8d9611dad86`.

The app never calls NPO Radio 2 at runtime.

## Matching rules

The matcher lives in `lib/top2000/normalize.ts` and `lib/top2000/match.ts`, with a golden test suite.

1. **Title normalisation** — case, diacritics, punctuation, apostrophes, `&`/`and`, leading “The”. Parenthetical and trailing-dash annotations are classified:
   - Ignored as edition noise: remaster, albumversie/album version, radio edit, single version, mono/stereo, bonus track, deluxe, explicit/clean, feat., soundtrack/from annotations.
   - Recorded as performance flags: live, acoustic/unplugged/naked, remix, demo, instrumental, a cappella, karaoke, cover, reprise.
   - Unknown brackets stay part of the title (e.g. `Slaap Lekker (Fantastig Toch)` or `(I've Had) The Time Of My Life`).
2. **Artist compatibility** — a cover by an unrelated artist must not count. The matcher compares full artist token sets, then primary-artist tokens (splitting `feat.`, `ft.`, `with`, `&`, `,`), then allows a partial overlap only for the “possible match” bucket.
3. **Candidates** — an exact-title index plus a character-bigram index; title similarity is the Sørensen–Dice coefficient on compacted base titles.
4. **Classification**
   - Exact title + strong artist + same version flags → **match, exact** (counted).
   - Dice ≥ 0.88 + strong artist + same flags → **match, fuzzy** (counted, badged “Close match”).
   - Same title/artist but different performance flags → **version mismatch** (not counted; explains which version is on the list).
   - Dice 0.80–0.88 with strong artist, or exact title with partial artist overlap → **possible match** (not counted; shown for review).
   - Otherwise → **not in the list**.
5. **Aggregation** — tracks are deduplicated by provider track ID before matching. Sources are merged per track. The headline counts unique Top 2000 entries; per-source cards count entries and tracks that appear in each source. A song in Liked Songs and three playlists counts once in the headline with all four source chips.

No manual “this is a match” override exists yet; uncertain items are surfaced separately instead of being silently counted.

## Design

The interface takes its visual cues from the [NPO Radio 2 Top 2000 site](https://www.nporadio2.nl/top2000):

- **Palette** — Top 2000 red `#d9151b`, deep ribbon reds (`#9c1b21`, `#5f2228`), broadcast charcoal (`#22282e`, `#353b41`), white, and light gray (`#e6e6e6`–`#f4f5f6`). Small blue/amber accents are used only for functional “needs a look” and rate-limit notices.
- **Typography** — a single bold broadcast sans throughout: self-hosted **Archivo Variable** (100–900), replacing the earlier serif/mono pairing.
- **Shapes** — red header and CTA bands, square-ish buttons (3px radius), top-accented cards, rectangular tabs, red/charcoal angled list headers, and white-on-red/charcoal sections.
- **Ribbon geometry** — `components/RibbonBackdrop.tsx` provides original rounded-diamond/ribbon SVG artwork inspired by the Top 2000 header, list and footer graphics. No NPO logos, brand fonts, images or SVG assets are copied into the project.

All scanning, matching, result tabs and provider flows are unchanged.

## Architecture

```
app/
  page.tsx                 Client orchestrator: loading → landing → setup → scanning → results
  privacy/page.tsx         Privacy & data page
  icon.svg                 Favicon
  globals.css              Design system and all component styles
  api/
    providers/             GET enabled-provider config
    session/               GET current session summary / DELETE disconnect
    auth/[provider]/       OAuth start (redirect or JSON authorizeUrl when ?format=json)
    auth/[provider]/callback/  Validates OAuth state and hands off via encrypted cookie
    auth/[provider]/complete/  Exchanges the code + loads profile while the finishing modal is shown
    apple/developer-token/ Signed MusicKit developer token
    library/[provider]/overview/
    library/[provider]/liked/
    library/[provider]/playlists/[playlistId]/
components/                Landing, SetupScreen, ScanningScreen, ResultsScreen, ConnectionModal, RibbonBackdrop, shared bits
lib/
  auth/                    Encrypted JWE cookies, PKCE/state helpers, sign-in completion
  i18n/                    Dutch (default) and English message catalogue + locale provider
  client/                  Browser API client, resumable scanner, matcher runner, Apple MusicKit loader
  providers/               Spotify, Deezer, Apple and demo adapters, timeout-aware fetch + server auth wrapper
  top2000/                 Types, normalisation, matcher
workers/match.worker.ts    Web Worker that compares libraries against the dataset
data/top2000/2026.json     Generated list
scripts/import-top2000.mjs Workbook importer (read-excel-file)
tests/                     Vitest suites
```

### Scan flow

1. The browser calls `/api/library/{provider}/overview` to list sources and counts.
2. The user chooses sources. The browser then requests one page at a time from `/api/library/{provider}/...`. This keeps every server request short (Vercel-friendly) and lets the user cancel immediately. Upstream provider calls have a 15-second timeout.
3. Rate limits (HTTP 429 or Deezer quota errors) are retried up to four times with the provider's `Retry-After` (or 2 seconds). Transient network/upstream failures are retried twice with exponential backoff. Notices appear in the scanning view while waiting.
4. If a scan still fails, the client keeps a resumable checkpoint (completed sources, current page offset, tracks collected so far). **Try again** continues from the failed source/page; completed sources are not requested again. Auth/permission errors still show Reconnect/Back actions.
5. The browser merges duplicate tracks and sends them to a Web Worker running `analyzeLibrary(tracks, dataset)` with a prebuilt matcher. A hidden main-thread fallback handles browsers where workers cannot start. Results stay in React state only; refreshing/closing the tab loses them.

There is no database or job queue.

### Session & token handling

- **Spotify / Deezer**: `t2k_oauth`, `t2k_oauth_completion` and `t2k_session` cookies are JWE encrypted (`dir` + `A256GCM`, key derived from `SESSION_SECRET`), `HttpOnly`, `SameSite=Lax`, `Secure` when the public origin is HTTPS, `Path=/` for the session and `/api/auth` for OAuth cookies. OAuth transactions expire after 10 minutes, the completion hand-off after 3 minutes, and sessions after 8 hours.
- **Two-step callback**: the provider callback validates `state` and immediately redirects to `/?auth=finishing&provider=…` with the authorization code inside the encrypted completion cookie. The app shows the “Finishing sign-in…” modal while `POST /api/auth/{provider}/complete` exchanges the code, loads the profile and sets the session cookie. The code never appears in the app URL, and completion is idempotent for refreshes.
- **OAuth CSRF**: random `state` stored inside the encrypted transaction cookie and compared with a timing-safe equality check on callback. Spotify also uses PKCE S256. Redirect URIs come from required `NEXT_PUBLIC_APP_URL` in production, never from callback parameters or `Host` headers.
- **Loading modal**: Spotify/Deezer fetch the authorize URL as JSON behind a “Connecting…” dialog, paint a “Taking you…” step, then navigate. Returning with the browser Back button restores the landing page cleanly (the modal is reset via `pageshow`). Apple Music uses the same dialog around MusicKit preparation, the sign-in popup and the initial library fetch.
- **Apple Music**: the developer token is short-lived and server-signed; the Music User Token never touches a cookie or server storage and is sent per request from `sessionStorage`.
- **Disconnect**: deletes the server session cookie, clears the Apple token if present, aborts any running scan and drops results from memory. Revoking the app in the streaming provider's account settings invalidates access independently.
- Provider errors never include tokens. Unexpected errors are logged without credentials or song metadata.
- **Security headers**: production responses include a Content-Security-Policy restricted to self plus Apple MusicKit / Apple sign-in origins (for workers and Apple Music), `nosniff`, strict referrer policy, `X-Frame-Options: DENY`, a modern Permissions-Policy and HSTS. Development adds the allowances needed for Next.js HMR.
- **Dependency hygiene**: the workbook importer uses `read-excel-file`; the old `xlsx` package is no longer installed.

## Deployment

Vercel (or any Node.js host that supports Next.js 16) works directly:

1. Import the repository and set the environment variables above.
2. Set `NEXT_PUBLIC_APP_URL` to the final HTTPS origin and register the matching callback URLs at each provider.
3. Generate a strong `SESSION_SECRET`.
4. Deploy and verify `/api/providers` shows the expected providers as enabled.

Provider credentials and redirect URIs must match the deployed origin. For local OAuth, use `http://localhost:3000` (or `http://127.0.0.1:3000`) consistently and register that exact URI.

### Docker

The repository includes a multi-stage `Dockerfile` that produces Next.js standalone output on `node:26-bookworm-slim`, running as a non-root user on port 3000. Build-time assets (fonts, workbook-derived JSON, static chunks) are baked into the image; `SESSION_SECRET`, `NEXT_PUBLIC_APP_URL` and provider credentials are read at runtime.

```bash
docker build -t top2000check:local .
docker run --rm -p 3000:3000 \
  -e SESSION_SECRET="$(openssl rand -base64 48)" \
  -e NEXT_PUBLIC_APP_URL="http://localhost:3000" \
  top2000check:local
```

The image health check requests `/api/providers`. In the homelab repository, `apps/compose.yaml` builds this directory using the context `../opencode/workspace/top2000check`, routes `top2000check.local.lan` through Caddy to port 3000, and reads optional settings from `apps/.env` (see `apps/.env.example` there).

## Known limitations

- Refresh/rescan is required to recover results because nothing is persisted — by design.
- Apple Music exposes saved library songs rather than a separate liked-songs endpoint; playlist counts are unknown up front.
- Real Spotify/Deezer/Apple calls require your own credentials and accounts. Unit tests cover response mapping, pagination, token handling and error translation with mocked fetch; the demo flow is covered end to end.
- Spotify Development Mode's 5-user cap prevents unrestricted public use.
- YouTube Music is not integrated; see the note above.
- The list is editie 2026 only. A new workbook can be dropped in and the import script adjusted for a future edition.

## Attribution

Song list: NPO Radio 2 Top 2000, editie 2026 (supplied workbook). This is an independent project and is not affiliated with, endorsed by or sponsored by NPO Radio 2, Spotify, Deezer or Apple. All trademarks belong to their respective owners.
