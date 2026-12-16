"use client";

import { AudioLines, Disc3, Heart, ListMusic, Music2, Sparkles } from "lucide-react";
import { useI18n } from "@/lib/i18n";
import type { SourceRef, ProviderId } from "@/lib/top2000/types";

export const PROVIDER_META: Record<ProviderId, { name: string }> = {
  spotify: { name: "Spotify" },
  deezer: { name: "Deezer" },
  apple: { name: "Apple Music" },
  demo: { name: "Demo library" },
};

export function ProviderGlyph({
  provider,
  size = 20,
  className = "",
}: {
  provider: ProviderId;
  size?: number;
  className?: string;
}) {
  const props = { size, "aria-hidden": true as const, className };
  switch (provider) {
    case "spotify":
      return <Music2 {...props} />;
    case "deezer":
      return <AudioLines {...props} />;
    case "apple":
      return <Disc3 {...props} />;
    case "demo":
      return <Sparkles {...props} />;
  }
}

export function ProviderBadge({
  provider,
  label,
  compact = false,
}: {
  provider: ProviderId;
  label?: string;
  compact?: boolean;
}) {
  const { t } = useI18n();
  const display = label ?? (provider === "demo" ? t.providers.demo : PROVIDER_META[provider].name);

  return (
    <span
      className={`provider-badge provider-badge--${provider}${
        compact ? " provider-badge--compact" : ""
      }`}
    >
      <ProviderGlyph provider={provider} size={compact ? 13 : 15} />
      {display}
    </span>
  );
}

export function SourceChips({
  sources,
  provider,
  max,
  className = "",
}: {
  sources: SourceRef[];
  provider: ProviderId;
  max?: number;
  className?: string;
}) {
  const { t } = useI18n();
  const visible = typeof max === "number" ? sources.slice(0, max) : sources;
  const hidden = sources.length - visible.length;

  return (
    <span className={`source-chips ${className}`}>
      {visible.map((source) =>
        source.kind === "liked" ? (
          <span className="source-chip source-chip--liked" key="liked">
            <Heart size={12} aria-hidden="true" />
            {t.sources.liked(provider)}
          </span>
        ) : (
          <span className="source-chip" key={`playlist:${source.id}`} title={source.name}>
            <ListMusic size={12} aria-hidden="true" />
            {source.name}
          </span>
        ),
      )}
      {hidden > 0 ? <span className="source-chip source-chip--more">+{hidden}</span> : null}
    </span>
  );
}
