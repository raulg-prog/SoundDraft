import { COMPONENT_COLORS } from "@/lib/constants";

interface ScoreBarProps {
  apple: number | null;
  deezer: number | null;
  release: number | null;
  youtube: number | null;
  wiki: number | null;
  /** Denominator for visual scaling; defaults to 95 (v2.2 baseline ceiling without multi-release bonus). */
  maxScale?: number;
  height?: "sm" | "md" | "lg";
}

export function ScoreBar({
  apple,
  deezer,
  release,
  youtube,
  wiki,
  maxScale = 95,
  height = "sm",
}: ScoreBarProps) {
  const hClass = height === "lg" ? "h-3" : height === "md" ? "h-2" : "h-1.5";
  const segments = [
    { key: "apple", label: "Apple", value: apple ?? 0, color: COMPONENT_COLORS.apple.bg, missing: apple === null },
    { key: "deezer", label: "Deezer", value: deezer ?? 0, color: COMPONENT_COLORS.deezer.bg, missing: deezer === null },
    { key: "release", label: "Release", value: release ?? 0, color: COMPONENT_COLORS.release.bg, missing: release === null },
    { key: "youtube", label: "YouTube", value: youtube ?? 0, color: COMPONENT_COLORS.youtube.bg, missing: youtube === null },
    { key: "wiki", label: "Wiki", value: wiki ?? 0, color: COMPONENT_COLORS.wiki.bg, missing: wiki === null },
  ];

  const sum = segments.reduce((acc, s) => acc + Math.max(0, s.value), 0);
  const scale = Math.max(maxScale, sum, 1);

  return (
    <div
      className={`flex w-full overflow-hidden rounded-full bg-white/[0.06] ${hClass}`}
      role="img"
      aria-label="v2.2 score component breakdown"
    >
      {segments.map((seg) => {
        if (seg.missing || seg.value <= 0) return null;
        const pct = (seg.value / scale) * 100;
        return (
          <div
            key={seg.key}
            className={`${seg.color} h-full transition-all duration-300`}
            style={{ width: `${pct}%` }}
            title={`${seg.label}: ${seg.value.toFixed(2)} pts`}
          />
        );
      })}
    </div>
  );
}
