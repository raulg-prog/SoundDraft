export const GENRES = ["RAP","POP","RNB","RCK","LAT","CTY","EDM","ALT","KPOP","WLD"] as const;
export type Genre = typeof GENRES[number];
export const CORE_SLOTS = ["RAP","POP","RNB","RCK","ALT_EDM"] as const;
export const ROSTER_SLOTS = [...CORE_SLOTS,"FLEX","BN","BN","BN"] as const;
export type RosterSlot = typeof ROSTER_SLOTS[number];
export const SCORING_VERSION = "v2.2";
export type UUID = string;
export type ISODate = string;
export type Timestamp = string;

export interface Artist {
  id: UUID;
  name: string;
  primary_genre: Genre;
  eligible_genres: Genre[];
  mbid: UUID | null;
  deezer_id: number | null;
  youtube_channel_id: string | null;
  wiki_slug: string | null;
}

export interface WeeklyScore {
  artist_id: UUID;
  week_start: ISODate;
  apple_pts: number | null;
  deezer_pts: number | null;
  release_pts: number | null;
  youtube_pts: number | null;
  youtube_views: number | null;
  youtube_subscribers: number | null;
  youtube_videos: number | null;
  delta_views: number | null;
  wiki_pts: number | null;
  readonly total_pts: number | null;
  status: "provisional" | "final";
  scoring_version: string;
}

export interface Profile {
  user_id: UUID;
  display_name: string;
  label_name: string;
}

export interface League {
  id: UUID;
  name: string;
  commissioner_id: UUID;
  invite_code: string;
  season_weeks: number;
  faab_budget: number;
  status: "pre_draft" | "drafting" | "active" | "completed";
}

export interface LeagueMember {
  league_id: UUID;
  user_id: UUID;
  label_name: string;
  faab_remaining: number;
  wins: number;
  losses: number;
  points_for: number;
}

export interface Roster {
  league_id: UUID;
  user_id: UUID;
  artist_id: UUID;
  slot: RosterSlot;
  /** 1 for starters, 1–3 for bench. */
  slot_number: 1 | 2 | 3;
  acquired_at: Timestamp;
}

export interface DraftPick {
  league_id: UUID;
  pick_number: number;
  round: number;
  user_id: UUID;
  artist_id: UUID;
  picked_at: Timestamp;
}

export interface Matchup {
  league_id: UUID;
  week_start: ISODate;
  home_user_id: UUID;
  away_user_id: UUID;
  home_score: number | null;
  away_score: number | null;
  status: "scheduled" | "provisional" | "final";
}

export interface MockSeed {
  snapshot: { youtube: ISODate | null; youtube_basis: "baseline" | "weekly"; charts_and_deezer: ISODate; releases_and_views: [ISODate, ISODate] };
  artists: Artist[];
  weekly_scores: WeeklyScore[];
}
