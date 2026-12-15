"use client";

export const APPLE_TOKEN_STORAGE_KEY = "t2k_apple_music_user_token";
const MUSICKIT_SCRIPT_URL = "https://js-cdn.music.apple.com/musickit/v3/musickit.js";

interface MusicKitInstance {
  authorize: () => Promise<string | undefined>;
  musicUserToken?: string;
  isAuthorized?: boolean;
}

interface MusicKitGlobal {
  configure: (config: {
    developerToken: string;
    app: { name: string; build: string };
  }) => unknown;
  getInstance: () => MusicKitInstance;
}

declare global {
  interface Window {
    MusicKit?: MusicKitGlobal;
  }
}

let preparePromise: Promise<MusicKitInstance> | null = null;
let configured = false;

function waitForGlobal(timeoutMs = 8000): Promise<MusicKitGlobal> {
  return new Promise((resolve, reject) => {
    const started = Date.now();
    const check = () => {
      if (window.MusicKit) {
        resolve(window.MusicKit);
        return;
      }
      if (Date.now() - started > timeoutMs) {
        reject(new Error("Apple Music sign-in took too long to load. Please try again."));
        return;
      }
      setTimeout(check, 50);
    };
    check();
  });
}

function loadScript(): Promise<void> {
  return new Promise((resolve, reject) => {
    const existing = document.querySelector<HTMLScriptElement>(
      `script[src="${MUSICKIT_SCRIPT_URL}"]`,
    );
    if (existing) {
      if (window.MusicKit) resolve();
      else {
        existing.addEventListener("load", () => resolve(), { once: true });
        existing.addEventListener(
          "error",
          () => reject(new Error("Could not load Apple Music sign-in.")),
          { once: true },
        );
      }
      return;
    }
    const script = document.createElement("script");
    script.src = MUSICKIT_SCRIPT_URL;
    script.async = true;
    script.crossOrigin = "anonymous";
    script.addEventListener("load", () => resolve(), { once: true });
    script.addEventListener(
      "error",
      () => reject(new Error("Could not load Apple Music sign-in. Check your connection.")),
      { once: true },
    );
    document.head.appendChild(script);
  });
}

async function prepareAppleMusic(): Promise<MusicKitInstance> {
  if (preparePromise) return preparePromise;
  preparePromise = (async () => {
    const response = await fetch("/api/apple/developer-token", { cache: "no-store" });
    const data: unknown = await response.json().catch(() => null);
    if (!response.ok) {
      const message =
        typeof data === "object" && data !== null && "error" in data
          ? (data as { error?: { message?: string } }).error?.message
          : undefined;
      throw new Error(message ?? "Apple Music is not available right now.");
    }
    const developerToken =
      typeof data === "object" && data !== null && "developerToken" in data
        ? (data as { developerToken?: string }).developerToken
        : undefined;
    if (!developerToken) throw new Error("Apple Music is not configured on this deployment.");

    if (!window.MusicKit) await loadScript();
    const MusicKit = await waitForGlobal();
    if (!configured) {
      await Promise.resolve(
        MusicKit.configure({
          developerToken,
          app: { name: "Top 2000 Checker", build: "1.0.0" },
        }),
      );
      configured = true;
    }
    return MusicKit.getInstance();
  })();

  try {
    return await preparePromise;
  } catch (error) {
    preparePromise = null;
    throw error;
  }
}

/** Starts loading MusicKit and fetching the developer token after page load. */
export function preloadAppleMusic(): void {
  void prepareAppleMusic().catch(() => {
    // Errors are retried when the user clicks the Apple Music button.
  });
}

export async function authorizeAppleMusic(): Promise<string> {
  let music: MusicKitInstance;
  try {
    music = await prepareAppleMusic();
  } catch (error) {
    throw new Error(error instanceof Error ? error.message : "Could not start Apple Music sign-in.");
  }

  let token: string | undefined;
  try {
    token = await music.authorize();
  } catch (error) {
    const name = error instanceof Error ? error.name : "";
    if (name === "USER_CANCELLED" || /cancel/i.test(error instanceof Error ? error.message : "")) {
      throw new Error("Apple Music sign-in was cancelled.");
    }
    throw new Error("Apple Music sign-in could not be completed. Make sure you are signed in and have an active Apple Music subscription.");
  }
  const resolved = token || music.musicUserToken;
  if (!resolved) throw new Error("Apple Music did not return a session. Please try again.");
  try {
    window.sessionStorage.setItem(APPLE_TOKEN_STORAGE_KEY, resolved);
  } catch {
    // Private browsing may disable sessionStorage; the in-memory token still works.
  }
  return resolved;
}

export function getStoredAppleToken(): string | null {
  try {
    return window.sessionStorage.getItem(APPLE_TOKEN_STORAGE_KEY);
  } catch {
    return null;
  }
}

export function clearStoredAppleToken(): void {
  try {
    window.sessionStorage.removeItem(APPLE_TOKEN_STORAGE_KEY);
  } catch {
    // Ignore storage failures.
  }
}
