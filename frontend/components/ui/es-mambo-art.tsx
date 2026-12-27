import type { FlavorKey } from "@database/types";

const PALETTES: Record<
  FlavorKey,
  { top: string; bottom: string; highlight: string; tie: string; label: string }
> = {
  mangga: {
    top: "#ffe17d",
    bottom: "#f59e0b",
    highlight: "#fff7d6",
    tie: "#9a5b00",
    label: "Mangga",
  },
  stroberi: {
    top: "#ff9ebb",
    bottom: "#d6285a",
    highlight: "#ffe4ed",
    tie: "#881337",
    label: "Stroberi",
  },
  cokelat: {
    top: "#9c6644",
    bottom: "#5c3420",
    highlight: "#d6b59f",
    tie: "#381e10",
    label: "Cokelat",
  },
  melon: {
    top: "#a7f3c1",
    bottom: "#16a34a",
    highlight: "#e8fff0",
    tie: "#14532d",
    label: "Melon",
  },
  alpukat: {
    top: "#d9f99d",
    bottom: "#4d7c0f",
    highlight: "#f3ffe0",
    tie: "#365314",
    label: "Alpukat",
  },
  susu: {
    top: "#eef4ff",
    bottom: "#93c5fd",
    highlight: "#ffffff",
    tie: "#1e40af",
    label: "Susu",
  },
};

/**
 * Authored clean Es Mambo pouch illustration (plastic knot + chilled gradient + subtle frost lines).
 */
export function EsMamboPouch({
  flavor,
  className = "",
}: {
  flavor: FlavorKey;
  className?: string;
}) {
  const p = PALETTES[flavor];
  const gradId = `pouch-${flavor}`;
  return (
    <svg
      viewBox="0 0 120 180"
      className={className}
      role="img"
      aria-label={`Ilustrasi Es Mambo rasa ${p.label}`}
    >
      <defs>
        <linearGradient id={gradId} x1="0" y1="0" x2="1" y2="1">
          <stop offset="0%" stopColor={p.top} />
          <stop offset="100%" stopColor={p.bottom} />
        </linearGradient>
      </defs>
      {/* Clear plastic top flare */}
      <path
        d="M44 14 L76 14 L66 36 L54 36 Z"
        fill="#ffffff"
        fillOpacity="0.65"
        stroke={p.tie}
        strokeOpacity="0.25"
        strokeWidth="1.5"
      />
      {/* Rubber knot band */}
      <rect x="49" y="34" width="22" height="6" rx="3" fill={p.tie} />
      {/* Pouch body */}
      <rect
        x="34"
        y="40"
        width="52"
        height="122"
        rx="20"
        fill={`url(#${gradId})`}
      />
      {/* Chilled plastic gloss streak */}
      <rect
        x="43"
        y="52"
        width="8"
        height="90"
        rx="4"
        fill={p.highlight}
        fillOpacity="0.58"
      />
      {/* Bottom seal seam */}
      <path
        d="M36 154 L84 154"
        stroke={p.highlight}
        strokeOpacity="0.45"
        strokeWidth="2"
        strokeLinecap="round"
      />
      {/* Tiny frost dots */}
      <circle cx="72" cy="70" r="2.2" fill="#ffffff" fillOpacity="0.55" />
      <circle cx="67" cy="96" r="1.6" fill="#ffffff" fillOpacity="0.45" />
      <circle cx="74" cy="126" r="2.4" fill="#ffffff" fillOpacity="0.5" />
    </svg>
  );
}
