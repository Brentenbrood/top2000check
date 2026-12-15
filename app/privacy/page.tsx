import type { Metadata } from "next";
import Link from "next/link";
import { ArrowLeft, Check, ShieldCheck } from "lucide-react";
import { RibbonBackdrop } from "@/components/RibbonBackdrop";
import { SiteFooter } from "@/components/SiteFooter";
import { SiteHeader } from "@/components/SiteHeader";

export const metadata: Metadata = {
  title: "Privacy & data",
  description: "How Top 2000 Checker handles your streaming library, tokens and session data.",
};

export default function PrivacyPage() {
  return (
    <div className="legal-page">
      <SiteHeader minimal />
      <section className="legal-hero">
        <RibbonBackdrop variant="cta" />
        <div className="container legal-hero__inner">
          <Link href="/" className="back-link back-link--light">
            <ArrowLeft size={15} aria-hidden="true" /> Back to the checker
          </Link>
          <p className="eyebrow eyebrow--light">Privacy &amp; data</p>
          <h1>
            Your library is read. <em>Nothing more.</em>
          </h1>
          <p className="legal__lead">
            Top 2000 Checker is a read-only comparison tool. There are no user accounts, no
            database of songs and no tracking or advertising scripts. This page explains exactly
            what happens when you connect a streaming service.
          </p>
        </div>
      </section>

      <main className="container legal">
        <div className="legal__highlights">
          <div>
            <ShieldCheck size={20} aria-hidden="true" />
            <strong>Read-only</strong>
            <span>We never modify your library, playlists or follows.</span>
          </div>
          <div>
            <ShieldCheck size={20} aria-hidden="true" />
            <strong>Not stored</strong>
            <span>Your song list is only held in memory in your browser tab.</span>
          </div>
          <div>
            <ShieldCheck size={20} aria-hidden="true" />
            <strong>Disconnect anytime</strong>
            <span>Clearing the session removes the tokens and the scan immediately.</span>
          </div>
        </div>

        <section>
          <h2>What we read</h2>
          <ul className="legal__list">
            <li>
              <Check size={16} aria-hidden="true" /> Your saved songs: Liked Songs on Spotify,
              Favourite tracks on Deezer, or Library Songs on Apple Music.
            </li>
            <li>
              <Check size={16} aria-hidden="true" /> The playlists you own, created or can edit,
              plus the tracks inside them. Playlists you merely follow are not scanned.
            </li>
            <li>
              <Check size={16} aria-hidden="true" /> Your basic profile identifier and display name
              so the app can show whose library is connected.
            </li>
          </ul>
          <p>
            We do not request email addresses, friends, listening history, playback control or any
            permission that can change your account.
          </p>
        </section>

        <section>
          <h2>How your songs are processed</h2>
          <p>
            When you start a scan, your browser asks this app&apos;s server for one page of songs
            at a time. The server uses your access token to fetch that page from your streaming
            provider and immediately passes the song details back to your browser. It does not
            write them to a database, disk or log.
          </p>
          <p>
            The comparison with the 2,000 songs of the Top 2000 happens entirely in your browser.
            The song list and results disappear when you close or refresh the tab, disconnect, or
            start a new scan.
          </p>
          <p>
            Song metadata is sent to your streaming provider as part of the normal API requests.
            Your hosting provider may keep standard server access logs, such as IP address, time and
            requested URL, to operate and secure the site. Those logs do not contain your library
            or access tokens.
          </p>
        </section>

        <section>
          <h2>Cookies and browser storage</h2>
          <div className="legal__table-wrap">
            <table className="legal__table">
              <thead>
                <tr>
                  <th>Name</th>
                  <th>Where</th>
                  <th>Why</th>
                </tr>
              </thead>
              <tbody>
                <tr>
                  <td>
                    <code>t2k_oauth</code>
                  </td>
                  <td>Encrypted, HTTP-only cookie</td>
                  <td>Protects the sign-in round trip. Deleted after sign-in and expires after 10 minutes.</td>
                </tr>
                <tr>
                  <td>
                    <code>t2k_session</code>
                  </td>
                  <td>Encrypted, HTTP-only cookie</td>
                  <td>
                    Holds your Spotify or Deezer access token for the current session. Expires when
                    you disconnect or after 8 hours.
                  </td>
                </tr>
                <tr>
                  <td>
                    <code>t2k_apple_music_user_token</code>
                  </td>
                  <td>sessionStorage (Apple Music only)</td>
                  <td>
                    Keeps your Apple Music user token for this browser tab so a page refresh does
                    not ask you to sign in again. Cleared when the tab closes or you disconnect.
                  </td>
                </tr>
              </tbody>
            </table>
          </div>
          <p>
            There are no analytics, advertising or preference cookies. The session cookie is
            encrypted and authenticated so its contents cannot be read or altered by your browser
            or by third parties.
          </p>
        </section>

        <section>
          <h2>Third-party services</h2>
          <p>
            Signing in sends you to Spotify, Deezer or Apple. Those services process your sign-in
            under their own privacy policies. For Apple Music, the page loads Apple&apos;s MusicKit
            script from Apple&apos;s CDN so the Apple sign-in window can open; it is only loaded
            when Apple Music is enabled on this deployment. The Top 2000 song list is bundled with
            the app and no request is made to NPO Radio 2 while you use it.
          </p>
        </section>

        <section>
          <h2>Removing access</h2>
          <p>
            Choose <strong>Disconnect</strong> in the app to clear the session cookie and any
            Apple token held in the tab. You can also revoke the app&apos;s access from your
            streaming account&apos;s connected-apps settings (for example, Spotify&apos;s
            &ldquo;Apps with access to your account&rdquo;). Revoking access there makes the
            session unusable immediately.
          </p>
        </section>

        <section>
          <h2>Source &amp; independence</h2>
          <p>
            The song list comes from the NPO Radio 2 Top 2000 editie 2026 workbook supplied with
            this app. Top 2000 Checker is an independent project and is not affiliated with,
            endorsed by or sponsored by NPO Radio 2, Spotify, Deezer or Apple. All trademarks
            belong to their respective owners.
          </p>
        </section>

        <p className="legal__updated">Last updated: December 2026</p>
      </main>
      <SiteFooter />
    </div>
  );
}
