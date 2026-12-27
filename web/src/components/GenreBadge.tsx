import type { Genre, RosterSlot } from "@shared/types";
import { GENRE_META, SLOT_BADGE_CLASS } from "@/lib/data";

interface GenreBadgeProps {
  genre: Genre;
  size?: "xs" | "sm" | "md";
  showDot?: boolean;
}

export function GenreBadge({ genre, size = "sm", showDot = false }: GenreBadgeProps) {
  const meta = GENRE_META[genre];
  const sizeClass =
    size === "xs"
      ? "px-1.5 py-0.5 text-[10px] tracking-wider"
      : size === "md"
        ? "px-2.5 py-1 text-xs tracking-wider"
        : "px-2 py-0.5 text-[11px] tracking-wider";

  return (
    <span
      className={`inline-flex items-center gap-1.5 rounded-md border font-mono font-semibold uppercase leading-none ${meta.badgeClass} ${sizeClass}`}
      title={meta.name}
    >
      {showDot && <span className={`h-1.5 w-1.5 rounded-full ${meta.dotClass}`} />}
      {genre}
    </span>
  );
}

interface SlotBadgeProps {
  slot: RosterSlot;
  label?: string;
  size?: "xs" | "sm" | "md";
}

export function SlotBadge({ slot, label, size = "sm" }: SlotBadgeProps) {
  const display = label ?? (slot === "ALT_EDM" ? "ALT/EDM" : slot);
  const sizeClass =
    size === "xs"
      ? "px-1.5 py-0.5 text-[10px]"
      : size === "md"
        ? "px-2.5 py-1 text-xs"
        : "px-2 py-0.5 text-[11px]";

  return (
    <span
      className={`inline-flex items-center justify-center rounded-md border font-mono font-bold uppercase tracking-wider leading-none ${SLOT_BADGE_CLASS[slot]} ${sizeClass}`}
    >
      {display}
    </span>
  );
}
