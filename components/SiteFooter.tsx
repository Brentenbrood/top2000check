import Link from "next/link";
import { ArrowUpRight } from "lucide-react";
import { RibbonBackdrop } from "./RibbonBackdrop";

export function SiteFooter() {
  return (
    <footer className="site-footer">
      <RibbonBackdrop variant="footer" />
      <div className="container site-footer__inner">
        <div className="site-footer__brand">
          <p className="eyebrow eyebrow--light">Top 2000 Checker</p>
          <p className="site-footer__statement">
            Your music. The list. <em>One honest check.</em>
          </p>
        </div>
        <div className="site-footer__meta">
          <p>
            Song list: NPO Radio 2 Top 2000, editie 2026. Your library is read only, compared in
            your browser and never saved on our server.
          </p>
          <div className="site-footer__links">
            <Link href="/privacy">Privacy &amp; data</Link>
            <a
              href="https://www.nporadio2.nl/top2000"
              target="_blank"
              rel="noreferrer"
              className="site-footer__external"
            >
              NPO Radio 2 Top 2000 <ArrowUpRight size={14} aria-hidden="true" />
            </a>
          </div>
          <p className="site-footer__fine">
            Independent project. Not affiliated with NPO Radio 2, Spotify, Deezer or Apple. All
            trademarks belong to their respective owners.
          </p>
        </div>
      </div>
    </footer>
  );
}
