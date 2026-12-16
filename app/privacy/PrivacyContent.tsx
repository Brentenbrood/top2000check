"use client";

import Link from "next/link";
import { ArrowLeft, Check, ShieldCheck } from "lucide-react";
import { useI18n } from "@/lib/i18n";
import { RibbonBackdrop } from "@/components/RibbonBackdrop";
import { SiteFooter } from "@/components/SiteFooter";
import { SiteHeader } from "@/components/SiteHeader";

export function PrivacyContent() {
  const { t } = useI18n();
  const p = t.privacy;

  return (
    <div className="legal-page">
      <SiteHeader minimal />
      <section className="legal-hero">
        <RibbonBackdrop variant="cta" />
        <div className="container legal-hero__inner">
          <Link href="/" className="back-link back-link--light">
            <ArrowLeft size={15} aria-hidden="true" /> {p.back}
          </Link>
          <p className="eyebrow eyebrow--light">{p.eyebrow}</p>
          <h1>
            {p.titleA} <em>{p.titleEm}</em>
          </h1>
          <p className="legal__lead">{p.lead}</p>
        </div>
      </section>

      <main className="container legal">
        <div className="legal__highlights">
          {p.highlights.map((item) => (
            <div key={item.title}>
              <ShieldCheck size={20} aria-hidden="true" />
              <strong>{item.title}</strong>
              <span>{item.text}</span>
            </div>
          ))}
        </div>

        <section>
          <h2>{p.readTitle}</h2>
          <ul className="legal__list">
            {p.readList.map((item) => (
              <li key={item}>
                <Check size={16} aria-hidden="true" /> {item}
              </li>
            ))}
          </ul>
          <p>{p.readNote}</p>
        </section>

        <section>
          <h2>{p.processTitle}</h2>
          <p>{p.processP1}</p>
          <p>{p.processP2}</p>
          <p>{p.processP3}</p>
        </section>

        <section>
          <h2>{p.cookiesTitle}</h2>
          <div className="legal__table-wrap">
            <table className="legal__table">
              <thead>
                <tr>
                  {p.tableHeaders.map((header) => (
                    <th key={header}>{header}</th>
                  ))}
                </tr>
              </thead>
              <tbody>
                {p.cookieRows.map((row) => (
                  <tr key={row.name}>
                    <td>
                      <code>{row.name}</code>
                    </td>
                    <td>{row.where}</td>
                    <td>{row.why}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
          <p>{p.cookiesP}</p>
        </section>

        <section>
          <h2>{p.thirdTitle}</h2>
          <p>{p.thirdP}</p>
        </section>

        <section>
          <h2>{p.removeTitle}</h2>
          <p>{p.removeP}</p>
        </section>

        <section>
          <h2>{p.sourceTitle}</h2>
          <p>{p.sourceP}</p>
        </section>

        <p className="legal__updated">{p.updated}</p>
      </main>
      <SiteFooter />
    </div>
  );
}
