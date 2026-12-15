import Link from "next/link";
import { Logo } from "./Logo";

export function SiteHeader({
  minimal = false,
  actions,
}: {
  minimal?: boolean;
  actions?: React.ReactNode;
}) {
  return (
    <header className="site-header">
      <div className="container site-header__inner">
        <Logo light />
        {minimal ? (
          <nav className="site-header__nav" aria-label="Primary">
            <Link href="/">Home</Link>
            <Link href="/privacy">Privacy</Link>
          </nav>
        ) : (
          <nav className="site-header__nav" aria-label="Primary">
            <a href="#how-it-works">How it works</a>
            <a href="#providers">Services</a>
            <Link href="/privacy">Privacy</Link>
          </nav>
        )}
        {actions ? <div className="site-header__actions">{actions}</div> : null}
      </div>
    </header>
  );
}
