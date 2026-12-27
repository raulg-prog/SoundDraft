import rawSeed from "@shared/mock_seed.json";
import type { Artist, Genre, MockSeed, RosterSlot, WeeklyScore } from "@shared/types";

export const MOCK_SEED = rawSeed as MockSeed;

export interface ArtistRecord extends Artist {
  score: WeeklyScore | null;
  overallRank: number | null;
  genreRank: number | null;
  genreCount: number;
}

export interface GenreMeta {
  code: Genre;
  name: string;
  slotGroup: "RAP" | "POP" | "RNB" | "RCK" | "ALT_EDM" | "FLEX";
  badgeClass: string;
  dotClass: string;
  hex: string;
}

export const GENRE_META: Record<Genre, GenreMeta> = {
  RAP: {
    code: "RAP",
    name: "Hip-Hop / Rap",
    slotGroup: "RAP",
    badgeClass: "bg-amber-500/12 text-amber-300 border-amber-500/25",
    dotClass: "bg-amber-400",
    hex: "#fbbf24",
  },
  POP: {
    code: "POP",
    name: "Pop",
    slotGroup: "POP",
    badgeClass: "bg-pink-500/12 text-pink-300 border-pink-500/25",
    dotClass: "bg-pink-400",
    hex: "#f472b6",
  },
  RNB: {
    code: "RNB",
    name: "R&B / Soul",
    slotGroup: "RNB",
    badgeClass: "bg-purple-500/12 text-purple-300 border-purple-500/25",
    dotClass: "bg-purple-400",
    hex: "#c084fc",
  },
  RCK: {
    code: "RCK",
    name: "Rock / Metal",
    slotGroup: "RCK",
    badgeClass: "bg-red-500/12 text-red-300 border-red-500/25",
    dotClass: "bg-red-400",
    hex: "#f87171",
  },
  ALT: {
    code: "ALT",
    name: "Alternative / Indie",
    slotGroup: "ALT_EDM",
    badgeClass: "bg-teal-500/12 text-teal-300 border-teal-500/25",
    dotClass: "bg-teal-400",
    hex: "#2dd4bf",
  },
  EDM: {
    code: "EDM",
    name: "Electronic / Dance",
    slotGroup: "ALT_EDM",
    badgeClass: "bg-cyan-500/12 text-cyan-300 border-cyan-500/25",
    dotClass: "bg-cyan-400",
    hex: "#22d3ee",
  },
  LAT: {
    code: "LAT",
    name: "Latin",
    slotGroup: "FLEX",
    badgeClass: "bg-orange-500/12 text-orange-300 border-orange-500/25",
    dotClass: "bg-orange-400",
    hex: "#fb923c",
  },
  CTY: {
    code: "CTY",
    name: "Country",
    slotGroup: "FLEX",
    badgeClass: "bg-yellow-500/12 text-yellow-300 border-yellow-500/25",
    dotClass: "bg-yellow-400",
    hex: "#facc15",
  },
  KPOP: {
    code: "KPOP",
    name: "K-Pop",
    slotGroup: "FLEX",
    badgeClass: "bg-fuchsia-500/12 text-fuchsia-300 border-fuchsia-500/25",
    dotClass: "bg-fuchsia-400",
    hex: "#e879f9",
  },
  WLD: {
    code: "WLD",
    name: "World / Global",
    slotGroup: "FLEX",
    badgeClass: "bg-indigo-500/12 text-indigo-300 border-indigo-500/25",
    dotClass: "bg-indigo-400",
    hex: "#818cf8",
  },
};

export const SLOT_BADGE_CLASS: Record<RosterSlot, string> = {
  RAP: GENRE_META.RAP.badgeClass,
  POP: GENRE_META.POP.badgeClass,
  RNB: GENRE_META.RNB.badgeClass,
  RCK: GENRE_META.RCK.badgeClass,
  ALT_EDM: "bg-cyan-500/12 text-cyan-300 border-cyan-500/25",
  FLEX: "bg-emerald-500/12 text-emerald-300 border-emerald-500/25",
  BN: "bg-zinc-500/12 text-zinc-400 border-zinc-500/25",
};

const scoreByArtistId = new Map<string, WeeklyScore>();
for (const ws of MOCK_SEED.weekly_scores) {
  scoreByArtistId.set(ws.artist_id, ws);
}

// Compute deterministic overall and within-genre ranks (missing/null totals stay unranked).
function computeRanks() {
  const withScores = MOCK_SEED.artists.map((artist) => ({
    artist,
    score: scoreByArtistId.get(artist.id) ?? null,
  }));

  const overallSorted = [...withScores]
    .filter((item) => item.score?.total_pts !== null && item.score?.total_pts !== undefined)
    .sort((a, b) => {
      const diff = (b.score!.total_pts as number) - (a.score!.total_pts as number);
      return diff !== 0 ? diff : a.artist.name.localeCompare(b.artist.name);
    });

  const overallRankMap = new Map<string, number>();
  overallSorted.forEach((item, idx) => overallRankMap.set(item.artist.id, idx + 1));

  const genreCountMap = new Map<Genre, number>();
  const genreRankMap = new Map<string, number>();

  const byGenre = new Map<Genre, typeof withScores>();
  for (const item of withScores) {
    const list = byGenre.get(item.artist.primary_genre) ?? [];
    list.push(item);
    byGenre.set(item.artist.primary_genre, list);
  }

  for (const [genre, list] of byGenre.entries()) {
    genreCountMap.set(genre, list.length);
    const ranked = list
      .filter((item) => item.score?.total_pts !== null && item.score?.total_pts !== undefined)
      .sort((a, b) => {
        const diff = (b.score!.total_pts as number) - (a.score!.total_pts as number);
        return diff !== 0 ? diff : a.artist.name.localeCompare(b.artist.name);
      });
    ranked.forEach((item, idx) => genreRankMap.set(item.artist.id, idx + 1));
  }

  return MOCK_SEED.artists.map<ArtistRecord>((artist) => ({
    ...artist,
    score: scoreByArtistId.get(artist.id) ?? null,
    overallRank: overallRankMap.get(artist.id) ?? null,
    genreRank: genreRankMap.get(artist.id) ?? null,
    genreCount: genreCountMap.get(artist.primary_genre) ?? 0,
  }));
}

export const ARTISTS: ArtistRecord[] = computeRanks();

export const ARTIST_MAP = new Map<string, ArtistRecord>(ARTISTS.map((a) => [a.id, a]));

export const SNAPSHOT = MOCK_SEED.snapshot;

export function canArtistFillSlot(artist: Artist, slot: RosterSlot): boolean {
  if (slot === "FLEX" || slot === "BN") return true;
  if (slot === "ALT_EDM") {
    return artist.eligible_genres.includes("ALT") || artist.eligible_genres.includes("EDM");
  }
  return artist.eligible_genres.includes(slot);
}

export function describeSlotRequirement(slot: RosterSlot): string {
  switch (slot) {
    case "ALT_EDM":
      return "Requires ALT or EDM";
    case "FLEX":
      return "Any genre eligible";
    case "BN":
      return "Bench · any genre";
    default:
      return `Requires ${slot}`;
  }
}

export function formatPts(value: number | null | undefined, digits = 2): string {
  if (value === null || value === undefined || Number.isNaN(value)) return "—";
  return value.toFixed(digits);
}

export function formatCompactNumber(value: number | null | undefined): string {
  if (value === null || value === undefined || Number.isNaN(value)) return "—";
  const abs = Math.abs(value);
  const sign = value < 0 ? "-" : "";
  if (abs >= 1_000_000_000) return `${sign}${(abs / 1_000_000_000).toFixed(1).replace(/\.0$/, "")}B`;
  if (abs >= 1_000_000) return `${sign}${(abs / 1_000_000).toFixed(1).replace(/\.0$/, "")}M`;
  if (abs >= 1_000) return `${sign}${(abs / 1_000).toFixed(1).replace(/\.0$/, "")}K`;
  return value.toLocaleString("en-US");
}

export function formatShortDate(iso: string): string {
  const [y, m, d] = iso.split("-").map(Number);
  if (!y || !m || !d) return iso;
  const date = new Date(Date.UTC(y, m - 1, d));
  return date.toLocaleDateString("en-US", {
    month: "short",
    day: "numeric",
    timeZone: "UTC",
  });
}

export function formatFullDate(iso: string): string {
  const [y, m, d] = iso.split("-").map(Number);
  if (!y || !m || !d) return iso;
  const date = new Date(Date.UTC(y, m - 1, d));
  return date.toLocaleDateString("en-US", {
    month: "short",
    day: "numeric",
    year: "numeric",
    timeZone: "UTC",
  });
}

export function estimateWeeklyWikiViews(wikiPts: number | null): string {
  if (wikiPts === null) return "Unknown";
  if (wikiPts >= 20) return "100,000+ (capped)";
  const est = Math.round(wikiPts * 5000);
  return `~${est.toLocaleString("en-US")} views`;
}

export function describeApplePlacement(applePts: number | null): string {
  if (applePts === null) return "Unknown";
  if (applePts >= 15) return "Top 10 US placement";
  if (applePts >= 10) return "Rank 11–25 US placement";
  if (applePts >= 6) return "Rank 26–50 US placement";
  if (applePts >= 3) return "Rank 51–100 US placement";
  return "No US Top 100 credit";
}

export function compareNullableNumber(
  a: number | null | undefined,
  b: number | null | undefined,
  dir: "asc" | "desc"
): number {
  const aMissing = a === null || a === undefined;
  const bMissing = b === null || b === undefined;
  if (aMissing && bMissing) return 0;
  if (aMissing) return 1; // Always push unknown values to the bottom
  if (bMissing) return -1;
  return dir === "asc" ? a - b : b - a;
}
