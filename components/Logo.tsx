import Link from "next/link";

export function Logo({ light = false }: { light?: boolean }) {
  return (
    <Link href="/" className={`logo${light ? " logo--light" : ""}`} aria-label="Top 2000 Checker — home">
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
