/**
 * Original decorative ribbon / diamond artwork inspired by the angular
 * red-to-charcoal broadcast graphics on the NPO Radio 2 Top 2000 site.
 * Purely presentational; all content sits above it.
 */
export function RibbonBackdrop({
  variant,
  className = "",
}: {
  variant: "hero" | "results" | "footer" | "cta" | "panel" | "aside";
  className?: string;
}) {
  if (variant === "hero") {
    return (
      <svg
        className={`ribbon-backdrop ${className}`}
        viewBox="0 0 1440 760"
        preserveAspectRatio="xMidYMid slice"
        aria-hidden="true"
        focusable="false"
      >
        <defs>
          <linearGradient id="rb-hero-red" x1="0" y1="0" x2="1" y2="1">
            <stop offset="0" stopColor="#f02a30" />
            <stop offset="0.45" stopColor="#d9151b" />
            <stop offset="1" stopColor="#7a1a21" />
          </linearGradient>
          <linearGradient id="rb-hero-deep" x1="1" y1="0" x2="0" y2="1">
            <stop offset="0" stopColor="#b7181e" />
            <stop offset="1" stopColor="#5f2228" />
          </linearGradient>
          <linearGradient id="rb-hero-dark" x1="0" y1="0" x2="1" y2="1">
            <stop offset="0" stopColor="#22282e" />
            <stop offset="1" stopColor="#5f2228" />
          </linearGradient>
        </defs>
        <rect x="930" y="-390" width="760" height="760" rx="170" transform="rotate(45 1310 -10)" fill="url(#rb-hero-deep)" opacity="0.72" />
        <rect x="1010" y="-310" width="600" height="600" rx="130" transform="rotate(45 1310 10)" fill="none" stroke="url(#rb-hero-red)" strokeWidth="96" opacity="0.95" />
        <rect x="1090" y="-230" width="440" height="440" rx="100" transform="rotate(45 1310 10)" fill="#9c1b21" opacity="0.55" />
        <rect x="-310" y="430" width="650" height="650" rx="150" transform="rotate(45 15 755)" fill="url(#rb-hero-dark)" opacity="0.7" />
        <rect x="-250" y="490" width="530" height="530" rx="120" transform="rotate(45 15 755)" fill="none" stroke="#d9151b" strokeWidth="74" opacity="0.72" />
        <path d="M-80 0 L340 0 L80 760 L-340 760 Z" fill="#7a1a21" opacity="0.28" />
        <path d="M420 0 L530 0 L270 760 L160 760 Z" fill="#f02a30" opacity="0.14" />
      </svg>
    );
  }

  if (variant === "results") {
    return (
      <svg
        className={`ribbon-backdrop ${className}`}
        viewBox="0 0 1440 620"
        preserveAspectRatio="xMidYMid slice"
        aria-hidden="true"
        focusable="false"
      >
        <defs>
          <linearGradient id="rb-res-red" x1="0" y1="0" x2="1" y2="1">
            <stop offset="0" stopColor="#e11b22" />
            <stop offset="1" stopColor="#6f1a22" />
          </linearGradient>
          <linearGradient id="rb-res-fade" x1="0" y1="0" x2="1" y2="1">
            <stop offset="0" stopColor="#22282e" />
            <stop offset="1" stopColor="#353b41" />
          </linearGradient>
        </defs>
        <rect x="990" y="-420" width="840" height="840" rx="190" transform="rotate(45 1410 0)" fill="url(#rb-res-red)" opacity="0.42" />
        <rect x="1080" y="-330" width="660" height="660" rx="150" transform="rotate(45 1410 0)" fill="none" stroke="#d9151b" strokeWidth="96" opacity="0.34" />
        <rect x="1160" y="-250" width="500" height="500" rx="115" transform="rotate(45 1410 0)" fill="#7a1a21" opacity="0.4" />
        <path d="M-120 620 L250 620 L610 -20 L240 -20 Z" fill="#9c1b21" opacity="0.34" />
        <path d="M260 620 L420 620 L780 -20 L620 -20 Z" fill="#d9151b" opacity="0.2" />
        <path d="M720 620 L1440 620 L1440 430 Z" fill="url(#rb-res-fade)" opacity="0.32" />
      </svg>
    );
  }

  if (variant === "footer") {
    return (
      <svg
        className={`ribbon-backdrop ${className}`}
        viewBox="0 0 1440 460"
        preserveAspectRatio="xMidYMid slice"
        aria-hidden="true"
        focusable="false"
      >
        <defs>
          <linearGradient id="rb-foot-red" x1="0" y1="0" x2="1" y2="1">
            <stop offset="0" stopColor="#d9151b" />
            <stop offset="1" stopColor="#732026" />
          </linearGradient>
        </defs>
        <rect x="960" y="-340" width="720" height="720" rx="165" transform="rotate(45 1320 20)" fill="url(#rb-foot-red)" opacity="0.36" />
        <rect x="1040" y="-260" width="560" height="560" rx="128" transform="rotate(45 1320 20)" fill="none" stroke="#d9151b" strokeWidth="76" opacity="0.4" />
        <path d="M-40 460 L420 460 L840 -40 L380 -40 Z" fill="#d9151b" opacity="0.2" />
        <path d="M420 460 L540 460 L960 -40 L840 -40 Z" fill="#9c1b21" opacity="0.34" />
      </svg>
    );
  }

  if (variant === "cta") {
    return (
      <svg
        className={`ribbon-backdrop ${className}`}
        viewBox="0 0 1440 560"
        preserveAspectRatio="xMidYMid slice"
        aria-hidden="true"
        focusable="false"
      >
        <defs>
          <linearGradient id="rb-cta-red" x1="0" y1="0" x2="1" y2="1">
            <stop offset="0" stopColor="#f02a30" />
            <stop offset="0.5" stopColor="#d9151b" />
            <stop offset="1" stopColor="#7a1a21" />
          </linearGradient>
          <linearGradient id="rb-cta-deep" x1="0" y1="0" x2="1" y2="1">
            <stop offset="0" stopColor="#a8171e" />
            <stop offset="1" stopColor="#5f2228" />
          </linearGradient>
        </defs>
        <rect x="930" y="-300" width="720" height="720" rx="165" transform="rotate(45 1290 60)" fill="url(#rb-cta-deep)" opacity="0.7" />
        <rect x="1010" y="-220" width="560" height="560" rx="128" transform="rotate(45 1290 60)" fill="none" stroke="url(#rb-cta-red)" strokeWidth="88" opacity="0.9" />
        <rect x="1100" y="-130" width="380" height="380" rx="88" transform="rotate(45 1290 60)" fill="#5f2228" opacity="0.48" />
        <path d="M-160 560 L220 560 L580 -20 L200 -20 Z" fill="#f02a30" opacity="0.16" />
        <path d="M230 560 L330 560 L690 -20 L590 -20 Z" fill="#5f2228" opacity="0.26" />
      </svg>
    );
  }

  if (variant === "panel") {
    return (
      <svg
        className={`ribbon-backdrop ${className}`}
        viewBox="0 0 1440 520"
        preserveAspectRatio="xMidYMid slice"
        aria-hidden="true"
        focusable="false"
      >
        <defs>
          <linearGradient id="rb-panel-red" x1="0" y1="0" x2="1" y2="1">
            <stop offset="0" stopColor="#d9151b" />
            <stop offset="1" stopColor="#732026" />
          </linearGradient>
        </defs>
        <rect x="1030" y="-360" width="760" height="760" rx="175" transform="rotate(45 1410 20)" fill="url(#rb-panel-red)" opacity="0.42" />
        <rect x="1110" y="-280" width="600" height="600" rx="138" transform="rotate(45 1410 20)" fill="none" stroke="#d9151b" strokeWidth="76" opacity="0.34" />
        <path d="M-80 520 L200 520 L460 -20 L180 -20 Z" fill="#9c1b21" opacity="0.3" />
      </svg>
    );
  }

  return (
    <svg
      className={`ribbon-backdrop ${className}`}
      viewBox="0 0 560 520"
      preserveAspectRatio="xMidYMid slice"
      aria-hidden="true"
      focusable="false"
    >
      <defs>
        <linearGradient id="rb-aside-red" x1="0" y1="0" x2="1" y2="1">
          <stop offset="0" stopColor="#d9151b" />
          <stop offset="1" stopColor="#732026" />
        </linearGradient>
      </defs>
      <rect x="310" y="-210" width="470" height="470" rx="110" transform="rotate(45 545 -20)" fill="url(#rb-aside-red)" opacity="0.5" />
      <rect x="370" y="-150" width="350" height="350" rx="82" transform="rotate(45 545 -20)" fill="none" stroke="#d9151b" strokeWidth="52" opacity="0.34" />
    </svg>
  );
}
