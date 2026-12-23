import { useState } from "react";
import type { TopItem } from "../../../domain/models/TopItem";
import { symbolPath } from "../../../data/assets/logoDefinitions";

export function BrandMark() {
  return (
    <svg className="brand-mark" viewBox="0 0 40 36" aria-hidden="true">
      <path d={symbolPath} fill="currentColor" />
    </svg>
  );
}

export function Artwork({
  item,
  priority = false,
  wide = false,
}: {
  item: TopItem;
  priority?: boolean;
  wide?: boolean;
}) {
  const [failed, setFailed] = useState(false);
  const local =
    item.imageUrl.startsWith("/artwork/") && item.imageUrl.endsWith(".webp");
  const base = item.imageUrl.slice(0, -5);
  const smallCover = /\/(brawl-stars|geometry-dash|mobile-legends|subnautica-2)$/.test(base);
  const banner =
    wide &&
    local &&
    ["goku-ultra-instinct", "elden-ring", "interstellar"].includes(
      base.split("/").pop()!,
    );
  const srcSet = banner
    ? base + "-wide-800.webp 800w, " + base + "-wide-1600.webp 1600w"
    : local && !priority
      ? smallCover
        ? base + "-640.webp"
        : [320, 480, 640].map(w => `${base}-${w}.webp ${w}w`).join(", ")
      : undefined;
  if (failed || !item.imageUrl)
    return (
      <div className="artwork-fallback">
        <BrandMark />
        {item.title}
      </div>
    );
  return (
    <img
      className="artwork-image"
      src={banner ? base + "-wide-1600.webp" : item.imageUrl}
      srcSet={srcSet}
      sizes={
        wide
          ? "(max-width: 700px) 100vw, 78vw"
          : "(max-width: 600px) 44vw, (max-width: 950px) 30vw, 21vw"
      }
      alt={item.title}
      loading={priority ? "eager" : "lazy"}
      fetchPriority={priority ? "high" : "low"}
      onError={() => setFailed(true)}
    />
  );
}
