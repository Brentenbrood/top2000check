"use client";

import Link from "next/link";
import { useI18n } from "@/lib/i18n";
import { LanguageSwitcher } from "./LanguageSwitcher";
import { Logo } from "./Logo";

export function SiteHeader({
  minimal = false,
  actions,
}: {
  minimal?: boolean;
  actions?: React.ReactNode;
}) {
  const { t } = useI18n();

  return (
    <header className="site-header">
      <div className="container site-header__inner">
        <Logo light />
        {minimal ? (
          <nav className="site-header__nav" aria-label={t.nav.primaryAria}>
            <Link href="/">{t.nav.home}</Link>
            <Link href="/privacy">{t.nav.privacy}</Link>
          </nav>
        ) : (
          <nav className="site-header__nav" aria-label={t.nav.primaryAria}>
            <a href="#how-it-works">{t.nav.howItWorks}</a>
            <a href="#providers">{t.nav.services}</a>
            <Link href="/privacy">{t.nav.privacy}</Link>
          </nav>
        )}
        <div className="site-header__actions">
          <LanguageSwitcher />
          {actions}
        </div>
      </div>
    </header>
  );
}
