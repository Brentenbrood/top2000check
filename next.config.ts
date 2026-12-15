import type { NextConfig } from "next";

const isDev = process.env.NODE_ENV !== "production";

// Scripts/styles need inline allowances for Next.js hydration payloads and
// React style props. Apple Music's MusicKit script, popup and API endpoints are
// the only external origins allowed, because the Apple provider loads them
// directly in the browser.
const contentSecurityPolicy = [
  "default-src 'self'",
  `script-src 'self' 'unsafe-inline'${isDev ? " 'unsafe-eval'" : ""} https://js-cdn.music.apple.com`,
  "style-src 'self' 'unsafe-inline'",
  "img-src 'self' data: blob: https://*.apple.com https://*.mzstatic.com",
  "font-src 'self' data: https://js-cdn.music.apple.com https://*.apple.com",
  `connect-src 'self'${isDev ? " ws: wss:" : ""} https://*.apple.com https://*.music.apple.com https://js-cdn.music.apple.com`,
  "frame-src https://*.apple.com https://js-cdn.music.apple.com",
  "media-src 'self' blob: https://*.apple.com",
  "worker-src 'self' blob:",
  "manifest-src 'self'",
  "object-src 'none'",
  "base-uri 'self'",
  "form-action 'self'",
  "frame-ancestors 'none'",
].join("; ");

const nextConfig: NextConfig = {
  output: "standalone",
  poweredByHeader: false,
  async headers() {
    const securityHeaders = [
      { key: "Content-Security-Policy", value: contentSecurityPolicy },
      { key: "X-Content-Type-Options", value: "nosniff" },
      { key: "Referrer-Policy", value: "strict-origin-when-cross-origin" },
      { key: "X-Frame-Options", value: "DENY" },
      {
        key: "Permissions-Policy",
        value: "camera=(), microphone=(), geolocation=(), browsing-topics=()",
      },
    ];
    if (!isDev) {
      securityHeaders.push({
        key: "Strict-Transport-Security",
        value: "max-age=31536000",
      });
    }
    return [
      {
        source: "/(.*)",
        headers: securityHeaders,
      },
    ];
  },
};

export default nextConfig;
