import { AudioLines, Disc3, Heart, ListMusic, Music2, Sparkles } from "lucide-react";
import type { SourceRef, ProviderId } from "@/lib/top2000/types";

export const PROVIDER_META: Record<
  ProviderId,
  { name: string; shortName: string; sourceNoun: string }
> = {
  spotify: { name: "Spotify", shortName: "Spotify", sourceNoun: "Liked Songs" },
  deezer: { name: "Deezer", shortName: "Deezer", sourceNoun: "Favourite tracks" },
  apple: { name: "Apple Music", shortName: "Apple Music", sourceNoun: "Library Songs" },
  demo: { name: "Demo library", shortName: "Demo", sourceNoun: "Liked Songs" },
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
  return (
    <span className={`provider-badge provider-badge--${provider}${compact ? " provider-badge--compact" : ""}`}>
      <ProviderGlyph provider={provider} size={compact ? 13 : 15} />
      {label ?? PROVIDER_META[provider].name}
    </span>
  );
}

export function likedLabel(provider: ProviderId): string {
  return provider === "deezer" || provider === "apple" ? PROVIDER_META[provider].sourceNoun : "Liked Songs";
}

export function sourceDisplayName(source: SourceRef, provider: ProviderId): string {
  return source.kind === "liked" ? likedLabel(provider) : source.name;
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
  const visible = typeof max === "number" ? sources.slice(0, max) : sources;
  const hidden = sources.length - visible.length;
  return (
    <span className={`source-chips ${className}`}>
      {visible.map((source) =>
        source.kind === "liked" ? (
          <span className="source-chip source-chip--liked" key="liked">
            <Heart size={12} aria-hidden="true" />
            {likedLabel(provider)}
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
