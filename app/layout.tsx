import type { Metadata, Viewport } from "next";
import "@fontsource-variable/archivo";
import "./globals.css";

export const metadata: Metadata = {
  title: {
    default: "Top 2000 Checker — How much of your music made the list?",
    template: "%s · Top 2000 Checker",
  },
  description:
    "Connect Spotify, Deezer or Apple Music and check whether your Liked Songs and own playlists appear in the NPO Radio 2 Top 2000 2026.",
  applicationName: "Top 2000 Checker",
};

export const viewport: Viewport = {
  themeColor: "#d9151b",
  width: "device-width",
  initialScale: 1,
};

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en">
      <body>{children}</body>
    </html>
  );
}
