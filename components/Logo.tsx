"use client";

import Link from "next/link";
import { useI18n } from "@/lib/i18n";

export function Logo({ light = false }: { light?: boolean }) {
  const { t } = useI18n();

  return (
    <Link href="/" className={`logo${light ? " logo--light" : ""}`} aria-label={t.common.logoAria}>
      <span className="logo-mark" aria-hidden="true">
        <span className="logo-digit logo-digit--accent">2</span>
        <span className="logo-digit">0</span>
        <span className="logo-digit">0</span>
        <span className="logo-digit">0</span>
      </span>
      <span className="logo-word">
        Top 2000 <em>Checker</em>
      </span>
    </Link>
  );
}
