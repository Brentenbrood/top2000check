"use client";

import { usePathname } from "next/navigation";
import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useState,
  type ReactNode,
} from "react";
import { messages, type Locale, type Messages } from "./messages";

const STORAGE_KEY = "t2k_locale";
const COOKIE_NAME = "t2k_locale";
const nlNumbers = new Intl.NumberFormat("nl-NL");
const enNumbers = new Intl.NumberFormat("en-US");

interface I18nValue {
  locale: Locale;
  setLocale: (locale: Locale) => void;
  t: Messages;
  formatNumber: (value: number) => string;
}

const I18nContext = createContext<I18nValue | null>(null);

function readStoredLocale(): Locale | null {
  try {
    const stored = window.localStorage.getItem(STORAGE_KEY);
    if (stored === "nl" || stored === "en") return stored;
  } catch {
    // Private browsing or disabled storage; fall through to the cookie.
  }
  const match = document.cookie.match(/(?:^|; )t2k_locale=(nl|en)(?:;|$)/);
  if (match) return match[1] as Locale;
  return null;
}

export function I18nProvider({ children }: { children: ReactNode }) {
  // Dutch is the default on both server and client; a saved preference is
  // applied after mount and persisted in both localStorage and a cookie.
  const [locale, setLocaleState] = useState<Locale>("nl");
  const pathname = usePathname();

  const setLocale = useCallback((next: Locale) => {
    setLocaleState(next);
    try {
      window.localStorage.setItem(STORAGE_KEY, next);
    } catch {
      // The cookie below still remembers the preference.
    }
  }, []);

  useEffect(() => {
    const stored = readStoredLocale();
    if (stored) setLocaleState(stored);
  }, []);

  useEffect(() => {
    document.documentElement.lang = locale;
    document.cookie = `${COOKIE_NAME}=${locale}; Path=/; Max-Age=31536000; SameSite=Lax`;

    const copy = messages[locale];
    const isPrivacy = pathname.startsWith("/privacy");
    document.title = isPrivacy ? copy.meta.privacyTitle : copy.meta.homeTitle;
    const description = document.querySelector('meta[name="description"]');
    if (description) {
      description.setAttribute(
        "content",
        isPrivacy ? copy.meta.privacyDescription : copy.meta.homeDescription,
      );
    }
  }, [locale, pathname]);

  const value = useMemo<I18nValue>(
    () => ({
      locale,
      setLocale,
      t: messages[locale],
      formatNumber: (number: number) =>
        (locale === "nl" ? nlNumbers : enNumbers).format(number),
    }),
    [locale, setLocale],
  );

  return <I18nContext.Provider value={value}>{children}</I18nContext.Provider>;
}

export function useI18n(): I18nValue {
  const context = useContext(I18nContext);
  if (!context) throw new Error("useI18n must be used inside I18nProvider");
  return context;
}

export type { Locale, Messages };
