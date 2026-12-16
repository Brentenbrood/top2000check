import type { Metadata, Viewport } from "next";
import "@fontsource-variable/archivo";
import { I18nProvider } from "@/lib/i18n";
import "./globals.css";

export const metadata: Metadata = {
  title: {
    default: "Top 2000 Checker — Hoeveel van jouw muziek staat in de Top 2000?",
    template: "%s · Top 2000 Checker",
  },
  description:
    "Verbind Spotify, Deezer of Apple Music en controleer of je Liked Songs en eigen playlists in de NPO Radio 2 Top 2000 2026 staan.",
  applicationName: "Top 2000 Checker",
};

export const viewport: Viewport = {
  themeColor: "#d9151b",
  width: "device-width",
  initialScale: 1,
};

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="nl">
      <body>
        <I18nProvider>{children}</I18nProvider>
      </body>
    </html>
  );
}
