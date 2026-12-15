import { ProviderError } from "./types";

/** Upstream provider requests should never hang a page or scan indefinitely. */
export const PROVIDER_TIMEOUT_MS = 15_000;

/**
 * Performs a server-side provider request with a hard timeout. Both slow
 * responses (TimeoutError) and failed connections become typed network
 * errors so routes can return a useful message and scans can retry them.
 */
export async function providerFetch(
  providerName: string,
  input: string | URL,
  init: RequestInit = {},
  timeoutMs = PROVIDER_TIMEOUT_MS,
): Promise<Response> {
  try {
    return await fetch(input, {
      ...init,
      signal: AbortSignal.timeout(timeoutMs),
    });
  } catch (error) {
    if (
      error instanceof DOMException &&
      (error.name === "TimeoutError" || error.name === "AbortError")
    ) {
      throw new ProviderError(
        "network_error",
        `${providerName} took too long to respond. Please try again.`,
      );
    }
    throw new ProviderError(
      "network_error",
      `Could not reach ${providerName}. Check your connection and try again.`,
    );
  }
}
