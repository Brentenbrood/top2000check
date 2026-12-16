"use client";

import Link from "next/link";
import { ArrowUpRight } from "lucide-react";
import { useI18n } from "@/lib/i18n";
import { RibbonBackdrop } from "./RibbonBackdrop";

export function SiteFooter() {
  const { t } = useI18n();

  return (
    <footer className="site-footer">
      <RibbonBackdrop variant="footer" />
      <div className="container site-footer__inner">
        <div className="site-footer__brand">
          <p className="eyebrow eyebrow--light">Top 2000 Checker</p>
          <p className="site-footer__statement">
            {t.footer.statementLead} <em>{t.footer.statementEm}</em>
          </p>
        </div>
        <div className="site-footer__meta">
          <p>{t.footer.meta}</p>
          <div className="site-footer__links">
            <Link href="/privacy">{t.footer.privacyLink}</Link>
            <a
              href="https://www.nporadio2.nl/top2000"
              target="_blank"
              rel="noreferrer"
              className="site-footer__external"
            >
              {t.footer.sourceLink} <ArrowUpRight size={14} aria-hidden="true" />
            </a>
          </div>
          <p className="site-footer__fine">{t.footer.finePrint}</p>
        </div>
      </div>
    </footer>
  );
}
