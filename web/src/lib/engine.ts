import type { DraftPick, Roster, RosterSlot } from "@shared/types";
import {
  LEAGUE_ID,
  ROSTER_SLOT_DEFS,
  STARTER_SLOT_DEFS,
  TOTAL_ROUNDS,
  TOTAL_TEAMS,
  type LeagueTeam,
  type SlotDefinition,
} from "./constants";
import { ARTIST_MAP, ARTISTS, canArtistFillSlot, type ArtistRecord } from "./data";

export function getRoundForPick(pickNumber: number): number {
  return Math.floor((pickNumber - 1) / TOTAL_TEAMS) + 1;
}

export function getColumnForPick(pickNumber: number): number {
  const round = getRoundForPick(pickNumber);
  const indexInRound = (pickNumber - 1) % TOTAL_TEAMS;
  return round % 2 === 1 ? indexInRound : TOTAL_TEAMS - 1 - indexInRound;
}

export function getTeamForPick(pickNumber: number, teams: LeagueTeam[]): LeagueTeam {
  const col = getColumnForPick(pickNumber);
  return teams[col];
}

export function getRosterSlotKey(slot: RosterSlot, slotNumber: 1 | 2 | 3): string {
  return `${slot}-${slotNumber}`;
}

export function buildRosterSlotMap(roster: Roster[], userId: string): Map<string, Roster> {
  const map = new Map<string, Roster>();
  for (const entry of roster) {
    if (entry.user_id !== userId) continue;
    map.set(getRosterSlotKey(entry.slot, entry.slot_number), entry);
  }
  return map;
}

export function findOpenSlotForArtist(
  artist: ArtistRecord,
  existingRoster: Roster[],
  userId: string
): SlotDefinition | null {
  const slotMap = buildRosterSlotMap(existingRoster, userId);

  // 1. Prefer matching core genre starter slot first.
  for (const def of ROSTER_SLOT_DEFS) {
    if (def.slot !== "FLEX" && def.slot !== "BN" && canArtistFillSlot(artist, def.slot)) {
      if (!slotMap.has(def.key)) return def;
    }
  }
  // 2. Otherwise FLEX if open.
  const flexDef = ROSTER_SLOT_DEFS.find((d) => d.slot === "FLEX");
  if (flexDef && !slotMap.has(flexDef.key)) return flexDef;

  // 3. Otherwise first open bench spot.
  for (const def of ROSTER_SLOT_DEFS) {
    if (def.slot === "BN" && !slotMap.has(def.key)) return def;
  }

  return null;
}

export function assignArtistToTeamRoster(
  roster: Roster[],
  userId: string,
  artistId: string,
  pickedAt: string
): Roster[] {
  const artist = ARTIST_MAP.get(artistId);
  if (!artist) return roster;

  const userRoster = roster.filter((r) => r.user_id === userId);
  const directSlot = findOpenSlotForArtist(artist, userRoster, userId);

  if (directSlot) {
    return [
      ...roster,
      {
        league_id: LEAGUE_ID,
        user_id: userId,
        artist_id: artistId,
        slot: directSlot.slot,
        slot_number: directSlot.slot_number,
        acquired_at: pickedAt,
      },
    ];
  }

  // If the new artist can fill a core slot currently occupied? Otherwise fallback to any open slot.
  const slotMap = buildRosterSlotMap(userRoster, userId);
  const fallback = ROSTER_SLOT_DEFS.find((d) => !slotMap.has(d.key) && canArtistFillSlot(artist, d.slot));
  if (!fallback) return roster;

  return [
    ...roster,
    {
      league_id: LEAGUE_ID,
      user_id: userId,
      artist_id: artistId,
      slot: fallback.slot,
      slot_number: fallback.slot_number,
      acquired_at: pickedAt,
    },
  ];
}

export function canSwapOrMove(
  userRoster: Roster[],
  fromSlot: SlotDefinition,
  toSlot: SlotDefinition
): { allowed: boolean; reason: string } {
  if (fromSlot.key === toSlot.key) {
    return { allowed: false, reason: "Same slot" };
  }

  const slotMap = buildRosterSlotMap(userRoster, userRoster[0]?.user_id ?? "");
  const fromEntry = slotMap.get(fromSlot.key);
  const toEntry = slotMap.get(toSlot.key);

  if (!fromEntry && !toEntry) {
    return { allowed: false, reason: "Both slots empty" };
  }

  if (fromEntry) {
    const fromArtist = ARTIST_MAP.get(fromEntry.artist_id);
    if (!fromArtist || !canArtistFillSlot(fromArtist, toSlot.slot)) {
      return {
        allowed: false,
        reason: `${fromArtist?.name ?? "Artist"} cannot play ${toSlot.label}`,
      };
    }
  }

  if (toEntry) {
    const toArtist = ARTIST_MAP.get(toEntry.artist_id);
    if (!toArtist || !canArtistFillSlot(toArtist, fromSlot.slot)) {
      return {
        allowed: false,
        reason: `${toArtist?.name ?? "Artist"} cannot play ${fromSlot.label}`,
      };
    }
  }

  return { allowed: true, reason: toEntry ? "Swap artists" : "Move to slot" };
}

export function executeRosterSwap(
  roster: Roster[],
  userId: string,
  fromSlot: SlotDefinition,
  toSlot: SlotDefinition
): Roster[] {
  const userRoster = roster.filter((r) => r.user_id === userId);
  if (!canSwapOrMove(userRoster, fromSlot, toSlot).allowed) return roster;

  return roster.map((entry) => {
    if (entry.user_id !== userId) return entry;
    const key = getRosterSlotKey(entry.slot, entry.slot_number);
    if (key === fromSlot.key) {
      return { ...entry, slot: toSlot.slot, slot_number: toSlot.slot_number };
    }
    if (key === toSlot.key) {
      return { ...entry, slot: fromSlot.slot, slot_number: fromSlot.slot_number };
    }
    return entry;
  });
}

export function optimizeTeamLineup(roster: Roster[], userId: string): Roster[] {
  const others = roster.filter((r) => r.user_id !== userId);
  const mine = roster.filter((r) => r.user_id === userId);

  const candidates = mine
    .map((entry) => ({ entry, artist: ARTIST_MAP.get(entry.artist_id) }))
    .filter((c): c is { entry: Roster; artist: ArtistRecord } => Boolean(c.artist))
    .sort((a, b) => {
      const aScore = a.artist.score?.total_pts;
      const bScore = b.artist.score?.total_pts;
      if (aScore === null || aScore === undefined) return 1;
      if (bScore === null || bScore === undefined) return -1;
      return bScore - aScore;
    });

  const usedArtistIds = new Set<string>();
  const assigned: Roster[] = [];

  // Fill core genre starters with highest-scoring eligible artist first.
  const coreDefs = STARTER_SLOT_DEFS.filter((d) => d.slot !== "FLEX");
  for (const def of coreDefs) {
    const match = candidates.find(
      (c) => !usedArtistIds.has(c.artist.id) && canArtistFillSlot(c.artist, def.slot)
    );
    if (match) {
      usedArtistIds.add(match.artist.id);
      assigned.push({ ...match.entry, slot: def.slot, slot_number: def.slot_number });
    }
  }

  // Fill FLEX with highest remaining artist.
  const flexDef = STARTER_SLOT_DEFS.find((d) => d.slot === "FLEX")!;
  const flexMatch = candidates.find((c) => !usedArtistIds.has(c.artist.id));
  if (flexMatch) {
    usedArtistIds.add(flexMatch.artist.id);
    assigned.push({ ...flexMatch.entry, slot: flexDef.slot, slot_number: flexDef.slot_number });
  }

  // Remaining go to Bench.
  const benchDefs = ROSTER_SLOT_DEFS.filter((d) => !d.isStarter);
  let benchIdx = 0;
  for (const c of candidates) {
    if (usedArtistIds.has(c.artist.id)) continue;
    const def = benchDefs[benchIdx] ?? benchDefs[benchDefs.length - 1];
    assigned.push({ ...c.entry, slot: def.slot, slot_number: def.slot_number });
    benchIdx += 1;
  }

  return [...others, ...assigned];
}

// Deterministic pseudo-random helper for gentle draft variety without chaos.
function seededNoise(seedStr: string): number {
  let h = 2166136261;
  for (let i = 0; i < seedStr.length; i += 1) {
    h ^= seedStr.charCodeAt(i);
    h = Math.imul(h, 16777619);
  }
  return ((h >>> 0) % 1000) / 1000;
}

export function chooseCpuDraftPick(
  availableArtists: ArtistRecord[],
  cpuUserId: string,
  roster: Roster[],
  pickNumber: number
): ArtistRecord | null {
  if (availableArtists.length === 0) return null;

  const myRoster = roster.filter((r) => r.user_id === cpuUserId);
  const slotMap = buildRosterSlotMap(myRoster, cpuUserId);
  const openCoreSlots = ROSTER_SLOT_DEFS.filter(
    (d) => d.slot !== "FLEX" && d.slot !== "BN" && !slotMap.has(d.key)
  );
  const round = getRoundForPick(pickNumber);

  let bestArtist: ArtistRecord | null = null;
  let bestUtility = -Infinity;

  for (const artist of availableArtists) {
    const rawPts = artist.score?.total_pts ?? 0;
    const fillsCore = openCoreSlots.some((s) => canArtistFillSlot(artist, s.slot));
    const coreBonus = fillsCore ? (round >= 4 ? 14 : 6) : 0;

    // Slight variance based on team & pick number so each CPU feels distinct
    const noise = (seededNoise(`${cpuUserId}-${artist.id}-${pickNumber}`) - 0.5) * 6.5;

    // Encourage filling all 5 core slots before grabbing late-round FLEX/BN dupes
    const latePenalty = !fillsCore && openCoreSlots.length >= TOTAL_ROUNDS - round + 1 ? -18 : 0;

    const utility = rawPts + coreBonus + latePenalty + noise;
    if (utility > bestUtility) {
      bestUtility = utility;
      bestArtist = artist;
    }
  }

  return bestArtist;
}

export interface TeamScoreSummary {
  total: number | null;
  knownSubtotal: number;
  unknownCount: number;
  filledCount: number;
  apple: number | null;
  deezer: number | null;
  release: number | null;
  youtube: number | null;
  wiki: number | null;
  benchSubtotal: number;
  benchUnknownCount: number;
}

export function summarizeTeamScore(roster: Roster[], userId: string): TeamScoreSummary {
  const slotMap = buildRosterSlotMap(roster, userId);

  let knownSubtotal = 0;
  let unknownCount = 0;
  let filledCount = 0;

  let appleSum = 0;
  let appleUnknown = false;
  let deezerSum = 0;
  let deezerUnknown = false;
  let releaseSum = 0;
  let releaseUnknown = false;
  let youtubeSum = 0;
  let youtubeUnknown = false;
  let wikiSum = 0;
  let wikiUnknown = false;

  for (const def of STARTER_SLOT_DEFS) {
    const entry = slotMap.get(def.key);
    if (!entry) continue;
    filledCount += 1;
    const artist = ARTIST_MAP.get(entry.artist_id);
    const sc = artist?.score;
    if (!sc || sc.total_pts === null) {
      unknownCount += 1;
    } else {
      knownSubtotal += sc.total_pts;
    }

    if (!sc || sc.apple_pts === null) appleUnknown = true;
    else appleSum += sc.apple_pts;

    if (!sc || sc.deezer_pts === null) deezerUnknown = true;
    else deezerSum += sc.deezer_pts;

    if (!sc || sc.release_pts === null) releaseUnknown = true;
    else releaseSum += sc.release_pts;

    if (!sc || sc.youtube_pts === null) youtubeUnknown = true;
    else youtubeSum += sc.youtube_pts;

    if (!sc || sc.wiki_pts === null) wikiUnknown = true;
    else wikiSum += sc.wiki_pts;
  }

  let benchSubtotal = 0;
  let benchUnknownCount = 0;
  for (const def of ROSTER_SLOT_DEFS.filter((d) => !d.isStarter)) {
    const entry = slotMap.get(def.key);
    if (!entry) continue;
    const sc = ARTIST_MAP.get(entry.artist_id)?.score;
    if (!sc || sc.total_pts === null) benchUnknownCount += 1;
    else benchSubtotal += sc.total_pts;
  }

  return {
    total: unknownCount === 0 ? knownSubtotal : null,
    knownSubtotal,
    unknownCount,
    filledCount,
    apple: appleUnknown ? null : appleSum,
    deezer: deezerUnknown ? null : deezerSum,
    release: releaseUnknown ? null : releaseSum,
    youtube: youtubeUnknown ? null : youtubeSum,
    wiki: wikiUnknown ? null : wikiSum,
    benchSubtotal,
    benchUnknownCount,
  };
}

export interface MatchupSlotRow {
  def: SlotDefinition;
  homeArtist: ArtistRecord | null;
  awayArtist: ArtistRecord | null;
  homePts: number | null;
  awayPts: number | null;
  winner: "home" | "away" | "tie" | "pending";
  diff: number | null;
}

export function buildMatchupComparison(
  roster: Roster[],
  homeUserId: string,
  awayUserId: string
): {
  rows: MatchupSlotRow[];
  benchRows: MatchupSlotRow[];
  homeSummary: TeamScoreSummary;
  awaySummary: TeamScoreSummary;
  slotWins: number;
  slotLosses: number;
  slotTies: number;
} {
  const homeMap = buildRosterSlotMap(roster, homeUserId);
  const awayMap = buildRosterSlotMap(roster, awayUserId);

  const makeRow = (def: SlotDefinition): MatchupSlotRow => {
    const homeEntry = homeMap.get(def.key);
    const awayEntry = awayMap.get(def.key);
    const homeArtist = homeEntry ? ARTIST_MAP.get(homeEntry.artist_id) ?? null : null;
    const awayArtist = awayEntry ? ARTIST_MAP.get(awayEntry.artist_id) ?? null : null;
    const homePts = homeArtist ? homeArtist.score?.total_pts ?? null : null;
    const awayPts = awayArtist ? awayArtist.score?.total_pts ?? null : null;

    let winner: MatchupSlotRow["winner"] = "pending";
    let diff: number | null = null;

    if (homePts !== null && awayPts !== null) {
      diff = homePts - awayPts;
      if (Math.abs(diff) < 0.005) winner = "tie";
      else if (diff > 0) winner = "home";
      else winner = "away";
    }

    return { def, homeArtist, awayArtist, homePts, awayPts, winner, diff };
  };

  const rows = STARTER_SLOT_DEFS.map(makeRow);
  const benchRows = ROSTER_SLOT_DEFS.filter((d) => !d.isStarter).map(makeRow);

  let slotWins = 0;
  let slotLosses = 0;
  let slotTies = 0;
  for (const r of rows) {
    if (r.winner === "home") slotWins += 1;
    else if (r.winner === "away") slotLosses += 1;
    else if (r.winner === "tie") slotTies += 1;
  }

  return {
    rows,
    benchRows,
    homeSummary: summarizeTeamScore(roster, homeUserId),
    awaySummary: summarizeTeamScore(roster, awayUserId),
    slotWins,
    slotLosses,
    slotTies,
  };
}

export function simulateRemainingDraft(
  existingPicks: DraftPick[],
  existingRoster: Roster[],
  teams: LeagueTeam[],
  startPickNumber: number,
  userQueue: string[] = []
): { picks: DraftPick[]; roster: Roster[] } {
  const picks = [...existingPicks];
  let roster = [...existingRoster];
  const draftedIds = new Set(existingPicks.map((p) => p.artist_id));
  const now = new Date().toISOString();

  for (let p = startPickNumber; p <= TOTAL_TEAMS * TOTAL_ROUNDS; p += 1) {
    const team = getTeamForPick(p, teams);
    const available = ARTISTS.filter((a) => !draftedIds.has(a.id));
    if (available.length === 0) break;

    let chosen: ArtistRecord | null = null;
    if (team.is_user && userQueue.length > 0) {
      const queuedId = userQueue.find((id) => !draftedIds.has(id));
      if (queuedId) chosen = ARTIST_MAP.get(queuedId) ?? null;
    }
    if (!chosen) {
      chosen = chooseCpuDraftPick(available, team.user_id, roster, p);
    }
    if (!chosen) break;

    draftedIds.add(chosen.id);
    picks.push({
      league_id: LEAGUE_ID,
      pick_number: p,
      round: getRoundForPick(p),
      user_id: team.user_id,
      artist_id: chosen.id,
      picked_at: now,
    });
    roster = assignArtistToTeamRoster(roster, team.user_id, chosen.id, now);
  }

  return { picks, roster };
}
