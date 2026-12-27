import type { Genre, RosterSlot } from "@shared/types";

export const LEAGUE_ID = "00000000-0000-4000-8000-000000000001";
export const USER_ID = "user-local-manager";
export const DEFAULT_USER_LABEL = "Midnight Vinyl Records";

export const TOTAL_TEAMS = 8;
export const TOTAL_ROUNDS = 9;
export const TOTAL_PICKS = TOTAL_TEAMS * TOTAL_ROUNDS; // 72

export interface LeagueTeam {
  user_id: string;
  label_name: string;
  short_code: string;
  manager_name: string;
  is_user: boolean;
  accent: string; // CSS hex for subtle team tags
}

export const CPU_TEAMS: LeagueTeam[] = [
  {
    user_id: "cpu-1",
    label_name: "Neon Subpop",
    short_code: "NSP",
    manager_name: "Bot · Chart Hawk",
    is_user: false,
    accent: "#a78bfa",
  },
  {
    user_id: "cpu-2",
    label_name: "Velvet Echo",
    short_code: "VEC",
    manager_name: "Bot · R&B Purist",
    is_user: false,
    accent: "#fb7185",
  },
  {
    user_id: "cpu-3",
    label_name: "Analog Syndicate",
    short_code: "ANS",
    manager_name: "Bot · Indie Scout",
    is_user: false,
    accent: "#38bdf8",
  },
  {
    user_id: "cpu-4",
    label_name: "Apex Tempo",
    short_code: "APT",
    manager_name: "Bot · Beat Chaser",
    is_user: false,
    accent: "#f59e0b",
  },
  {
    user_id: "cpu-5",
    label_name: "Gold Groove",
    short_code: "GLD",
    manager_name: "Bot · Value Drafter",
    is_user: false,
    accent: "#eab308",
  },
  {
    user_id: "cpu-6",
    label_name: "Static & Soul",
    short_code: "SAS",
    manager_name: "Bot · Global Ear",
    is_user: false,
    accent: "#2dd4bf",
  },
  {
    user_id: "cpu-7",
    label_name: "Obsidian Press",
    short_code: "OBS",
    manager_name: "Bot · Best Available",
    is_user: false,
    accent: "#f472b6",
  },
];

export const DISPLAY_GENRES: Genre[] = [
  "RAP",
  "POP",
  "RNB",
  "RCK",
  "ALT",
  "EDM",
  "LAT",
  "CTY",
  "KPOP",
  "WLD",
];

export interface SlotDefinition {
  key: string;
  slot: RosterSlot;
  slot_number: 1 | 2 | 3;
  label: string;
  hint: string;
  isStarter: boolean;
}

export const ROSTER_SLOT_DEFS: SlotDefinition[] = [
  { key: "RAP-1", slot: "RAP", slot_number: 1, label: "RAP", hint: "Hip-Hop / Rap", isStarter: true },
  { key: "POP-1", slot: "POP", slot_number: 1, label: "POP", hint: "Pop", isStarter: true },
  { key: "RNB-1", slot: "RNB", slot_number: 1, label: "RNB", hint: "R&B / Soul", isStarter: true },
  { key: "RCK-1", slot: "RCK", slot_number: 1, label: "RCK", hint: "Rock / Metal", isStarter: true },
  {
    key: "ALT_EDM-1",
    slot: "ALT_EDM",
    slot_number: 1,
    label: "ALT/EDM",
    hint: "Alternative or Electronic",
    isStarter: true,
  },
  { key: "FLEX-1", slot: "FLEX", slot_number: 1, label: "FLEX", hint: "Any Genre", isStarter: true },
  { key: "BN-1", slot: "BN", slot_number: 1, label: "BN", hint: "Bench (Unscored)", isStarter: false },
  { key: "BN-2", slot: "BN", slot_number: 2, label: "BN", hint: "Bench (Unscored)", isStarter: false },
  { key: "BN-3", slot: "BN", slot_number: 3, label: "BN", hint: "Bench (Unscored)", isStarter: false },
];

export const STARTER_SLOT_DEFS = ROSTER_SLOT_DEFS.filter((d) => d.isStarter);
export const BENCH_SLOT_DEFS = ROSTER_SLOT_DEFS.filter((d) => !d.isStarter);

export const COMPONENT_COLORS = {
  apple: { text: "text-rose-400", bg: "bg-rose-400", border: "border-rose-400/25", soft: "bg-rose-400/12", hex: "#fb7185" },
  deezer: { text: "text-violet-400", bg: "bg-violet-400", border: "border-violet-400/25", soft: "bg-violet-400/12", hex: "#a78bfa" },
  release: { text: "text-emerald-400", bg: "bg-emerald-400", border: "border-emerald-400/25", soft: "bg-emerald-400/12", hex: "#34d399" },
  youtube: { text: "text-amber-400", bg: "bg-amber-400", border: "border-amber-400/25", soft: "bg-amber-400/12", hex: "#fbbf24" },
  wiki: { text: "text-sky-400", bg: "bg-sky-400", border: "border-sky-400/25", soft: "bg-sky-400/12", hex: "#38bdf8" },
} as const;

export function buildLeagueTeams(userLabelName: string, userDraftSlot: number): LeagueTeam[] {
  const userTeam: LeagueTeam = {
    user_id: USER_ID,
    label_name: userLabelName.trim() || DEFAULT_USER_LABEL,
    short_code: makeShortCode(userLabelName.trim() || DEFAULT_USER_LABEL),
    manager_name: "You",
    is_user: true,
    accent: "#10b981",
  };
  const clampedSlot = Math.max(1, Math.min(TOTAL_TEAMS, userDraftSlot)) - 1;
  const teams = [...CPU_TEAMS];
  teams.splice(clampedSlot, 0, userTeam);
  return teams;
}

function makeShortCode(name: string): string {
  const words = name.trim().split(/\s+/).filter(Boolean);
  if (words.length >= 3) {
    return (words[0][0] + words[1][0] + words[2][0]).toUpperCase();
  }
  if (words.length === 2) {
    return (words[0].slice(0, 2) + words[1][0]).toUpperCase();
  }
  return name.slice(0, 3).toUpperCase() || "YOU";
}
