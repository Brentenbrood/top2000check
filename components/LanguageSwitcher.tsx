"use client";

import { useI18n } from "@/lib/i18n";

export function LanguageSwitcher() {
  const { locale, setLocale, t } = useI18n();

  return (
    <div className="lang-switch" role="group" aria-label={t.language.label}>
      <button
        type="button"
        className={`lang-switch__option${locale === "nl" ? " is-active" : ""}`}
        aria-pressed={locale === "nl"}
        aria-label={t.language.dutch}
        title={t.language.dutch}
        lang="nl"
        onClick={() => setLocale("nl")}
      >
        NL
      </button>
      <button
        type="button"
        className={`lang-switch__option${locale === "en" ? " is-active" : ""}`}
        aria-pressed={locale === "en"}
        aria-label={t.language.english}
        title={t.language.english}
        lang="en"
        onClick={() => setLocale("en")}
      >
        EN
      </button>
    </div>
  );
}
