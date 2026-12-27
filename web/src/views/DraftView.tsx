import { useMemo, useState } from "react";
import { SCORING_VERSION, type DraftPick, type Genre, type Roster } from "@shared/types";
import {
  ArrowDown,
  ArrowUp,
  Bot,
  CheckCircle2,
  Disc3,
  FastForward,
  Pause,
  Play,
  RotateCcw,
  Search,
  Star,
  Swords,
  Trash2,
  Zap,
} from "lucide-react";
import { GenreBadge, SlotBadge } from "@/components/GenreBadge";
import { ScoreBar } from "@/components/ScoreBar";
import {
  DISPLAY_GENRES,
  ROSTER_SLOT_DEFS,
  TOTAL_PICKS,
  TOTAL_ROUNDS,
  TOTAL_TEAMS,
  USER_ID,
  type LeagueTeam,
} from "@/lib/constants";
import {
  ARTIST_MAP,
  ARTISTS,
  GENRE_META,
  canArtistFillSlot,
  formatPts,
  type ArtistRecord,
} from "@/lib/data";
import {
  buildRosterSlotMap,
  getColumnForPick,
  getRoundForPick,
  getTeamForPick,
} from "@/lib/engine";
import type { DraftPhase } from "@/lib/storage";

interface DraftViewProps {
  teams: LeagueTeam[];
  userDraftSlot: number;
  onChangeDraftSlot: (slot: number) => void;
  draftPhase: DraftPhase;
  draftPicks: DraftPick[];
  roster: Roster[];
  draftQueue: string[];
  botAutoPick: boolean;
  onToggleBotAutoPick: () => void;
  onStartDraft: () => void;
  onRestartDraft: () => void;
  onDraftArtist: (artistId: string) => void;
  onStepBotPick: () => void;
  onSkipToMyTurn: () => void;
  onAutoFinishDraft: () => void;
  onToggleQueue: (artistId: string) => void;
  onMoveQueueItem: (artistId: string, dir: "up" | "down") => void;
  onSelectArtist: (artistId: string) => void;
  onGoToRoster: () => void;
  onGoToMatchup: () => void;
}

export function DraftView({
  teams,
  userDraftSlot,
  onChangeDraftSlot,
  draftPhase,
  draftPicks,
  roster,
  draftQueue,
  botAutoPick,
  onToggleBotAutoPick,
  onStartDraft,
  onRestartDraft,
  onDraftArtist,
  onStepBotPick,
  onSkipToMyTurn,
  onAutoFinishDraft,
  onToggleQueue,
  onMoveQueueItem,
  onSelectArtist,
  onGoToRoster,
  onGoToMatchup,
}: DraftViewProps) {
  const [search, setSearch] = useState("");
  const [genreFilter, setGenreFilter] = useState<Genre | "ALL">("ALL");
  const [showOnlyNeeds, setShowOnlyNeeds] = useState(false);

  const currentPickNumber = draftPicks.length + 1;
  const isComplete = draftPhase === "complete" || draftPicks.length >= TOTAL_PICKS;
  const onClockTeam =
    draftPhase === "drafting" && !isComplete ? getTeamForPick(currentPickNumber, teams) : null;
  const isUserTurn = Boolean(onClockTeam?.is_user);

  const draftedIds = useMemo(() => new Set(draftPicks.map((p) => p.artist_id)), [draftPicks]);
  const teamById = useMemo(() => new Map(teams.map((t) => [t.user_id, t])), [teams]);

  const mySlotMap = useMemo(() => buildRosterSlotMap(roster, USER_ID), [roster]);
  const openCoreSlots = useMemo(
    () =>
      ROSTER_SLOT_DEFS.filter(
        (d) => d.slot !== "FLEX" && d.slot !== "BN" && !mySlotMap.has(d.key)
      ),
    [mySlotMap]
  );

  const availableArtists = useMemo(() => {
    const q = search.trim().toLowerCase();
    return ARTISTS.filter((artist) => {
      if (draftedIds.has(artist.id)) return false;
      if (genreFilter !== "ALL" && artist.primary_genre !== genreFilter) return false;
      if (q && !artist.name.toLowerCase().includes(q) && !artist.primary_genre.toLowerCase().includes(q)) {
        return false;
      }
      if (showOnlyNeeds && openCoreSlots.length > 0) {
        const fills = openCoreSlots.some((s) => canArtistFillSlot(artist, s.slot));
        if (!fills) return false;
      }
      return true;
    }).sort((a: ArtistRecord, b: ArtistRecord) => {
      const aPts = a.score?.total_pts ?? -1;
      const bPts = b.score?.total_pts ?? -1;
      return bPts !== aPts ? bPts - aPts : a.name.localeCompare(b.name);
    });
  }, [draftedIds, search, genreFilter, showOnlyNeeds, openCoreSlots]);

  const queueArtists = useMemo(
    () =>
      draftQueue
        .map((id) => ARTIST_MAP.get(id))
        .filter((a): a is ArtistRecord => Boolean(a) && !draftedIds.has(a!.id)),
    [draftQueue, draftedIds]
  );

  // Build 9x8 draft board grid indexed by [round-1][column]
  const boardGrid = useMemo(() => {
    const grid: Array<Array<DraftPick | null>> = Array.from({ length: TOTAL_ROUNDS }, () =>
      Array.from({ length: TOTAL_TEAMS }, () => null)
    );
    for (const pick of draftPicks) {
      const rIdx = pick.round - 1;
      const cIdx = getColumnForPick(pick.pick_number);
      if (grid[rIdx] && cIdx >= 0 && cIdx < TOTAL_TEAMS) {
        grid[rIdx][cIdx] = pick;
      }
    }
    return grid;
  }, [draftPicks]);

  const activeCell =
    draftPhase === "drafting" && !isComplete
      ? {
          round: getRoundForPick(currentPickNumber),
          col: getColumnForPick(currentPickNumber),
        }
      : null;

  // --- PRE-DRAFT SETUP ---
  if (draftPhase === "setup") {
    return (
      <div className="mx-auto max-w-4xl space-y-6 animate-fade-in-up">
        <div>
          <h1 className="text-2xl font-bold tracking-tight text-white">Mock Draft Room</h1>
          <p className="mt-1 text-sm text-zinc-400">
            Practice a live 9-round snake draft against 7 simulated CPU record labels using
            real <span className="font-mono text-zinc-200">{SCORING_VERSION}</span> artist scores.
          </p>
        </div>

        <div className="rounded-3xl border border-white/[0.08] bg-gradient-to-br from-[#14141b] to-[#0e0e13] p-8 shadow-2xl">
          <div className="grid gap-8 md:grid-cols-2">
            <div className="space-y-5">
              <div>
                <span className="inline-flex items-center gap-1.5 rounded-full border border-emerald-500/25 bg-emerald-500/10 px-3 py-1 text-[11px] font-semibold uppercase tracking-wider text-emerald-300">
                  8 Teams · 9 Rounds · 72 Picks
                </span>
                <h2 className="mt-3 text-xl font-bold text-white">Choose Your Draft Position</h2>
                <p className="mt-1 text-sm text-zinc-400">
                  Snake order reverses every round: Pick #1 also gets #16, #17, #32, and so on.
                </p>
              </div>

              <div className="grid grid-cols-4 gap-2.5">
                {Array.from({ length: TOTAL_TEAMS }, (_, i) => i + 1).map((slot) => {
                  const selected = userDraftSlot === slot;
                  return (
                    <button
                      key={slot}
                      type="button"
                      onClick={() => onChangeDraftSlot(slot)}
                      className={`rounded-xl border py-3 font-mono text-base font-bold transition-all ${
                        selected
                          ? "border-emerald-400 bg-emerald-500/20 text-emerald-200 shadow-lg shadow-emerald-500/15"
                          : "border-white/10 bg-white/[0.03] text-zinc-300 hover:border-white/20 hover:bg-white/[0.06]"
                      }`}
                    >
                      #{slot}
                    </button>
                  );
                })}
              </div>

              <div className="flex flex-wrap gap-3 pt-2">
                <button
                  type="button"
                  onClick={onStartDraft}
                  className="inline-flex flex-1 items-center justify-center gap-2 rounded-xl bg-emerald-500 px-5 py-3 text-sm font-bold text-zinc-950 transition-colors hover:bg-emerald-400"
                >
                  <Play className="h-4 w-4 fill-zinc-950" />
                  Start Snake Draft
                </button>
                <button
                  type="button"
                  onClick={onAutoFinishDraft}
                  className="inline-flex items-center justify-center gap-2 rounded-xl border border-white/12 bg-white/[0.05] px-4 py-3 text-sm font-semibold text-zinc-200 transition-colors hover:bg-white/[0.1]"
                >
                  <Zap className="h-4 w-4 text-amber-300" />
                  Quick Sim All
                </button>
              </div>
            </div>

            {/* Draft Order Preview */}
            <div className="rounded-2xl border border-white/[0.07] bg-[#0a0a0e] p-5">
              <div className="mb-3 text-xs font-semibold uppercase tracking-wider text-zinc-400">
                Round 1 Draft Order
              </div>
              <div className="space-y-2">
                {teams.map((team, idx) => (
                  <div
                    key={team.user_id}
                    className={`flex items-center justify-between rounded-xl border px-3 py-2 text-sm ${
                      team.is_user
                        ? "border-emerald-500/35 bg-emerald-500/12 text-white"
                        : "border-white/[0.05] bg-white/[0.025] text-zinc-300"
                    }`}
                  >
                    <div className="flex items-center gap-2.5 min-w-0">
                      <span className="w-6 font-mono text-xs font-bold text-zinc-500 tabular-nums">
                        {idx + 1}.
                      </span>
                      <span
                        className="h-2.5 w-2.5 shrink-0 rounded-full"
                        style={{ backgroundColor: team.accent }}
                      />
                      <span className="truncate font-semibold">{team.label_name}</span>
                    </div>
                    <span className="shrink-0 text-[11px] text-zinc-500">
                      {team.is_user ? "YOU" : team.short_code}
                    </span>
                  </div>
                ))}
              </div>
              <div className="mt-4 border-t border-white/[0.06] pt-3 text-[11px] text-zinc-500">
                Roster slots: <span className="font-mono text-zinc-300">RAP · POP · RNB · RCK · ALT/EDM · FLEX · 3× BN</span>
              </div>
            </div>
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="space-y-5 animate-fade-in-up">
      {/* Top Draft Status Bar */}
      <div
        className={`flex flex-wrap items-center justify-between gap-4 rounded-2xl border p-4 transition-colors ${
          isComplete
            ? "border-emerald-500/30 bg-emerald-500/10"
            : isUserTurn
              ? "border-emerald-400/50 bg-gradient-to-r from-emerald-500/18 via-emerald-500/8 to-[#111116]"
              : "border-white/[0.08] bg-[#111116]"
        }`}
      >
        <div className="flex items-center gap-4">
          {isComplete ? (
            <div className="flex h-11 w-11 items-center justify-center rounded-xl bg-emerald-500/20 text-emerald-300">
              <CheckCircle2 className="h-6 w-6" />
            </div>
          ) : (
            <div className="flex flex-col items-center justify-center rounded-xl border border-white/10 bg-black/40 px-3.5 py-2">
              <span className="font-mono text-[10px] font-semibold uppercase tracking-wider text-zinc-400">
                R{getRoundForPick(currentPickNumber)}
              </span>
              <span className="font-mono text-lg font-bold leading-none text-white tabular-nums">
                P{currentPickNumber}
              </span>
            </div>
          )}

          <div>
            {isComplete ? (
              <>
                <div className="text-base font-bold text-white">Draft Complete!</div>
                <div className="text-xs text-emerald-200/80">
                  All 72 picks locked across 8 labels. Set your lineup or challenge any CPU label.
                </div>
              </>
            ) : (
              <>
                <div className="flex items-center gap-2">
                  <span
                    className={`h-2.5 w-2.5 rounded-full ${
                      isUserTurn ? "animate-pulse bg-emerald-400" : "bg-amber-400"
                    }`}
                  />
                  <span className="text-base font-bold text-white">
                    {isUserTurn ? "You're On The Clock!" : `${onClockTeam?.label_name} is picking…`}
                  </span>
                </div>
                <div className="mt-0.5 text-xs text-zinc-400 tabular-nums">
                  Pick {currentPickNumber} of {TOTAL_PICKS} · Round {getRoundForPick(currentPickNumber)}{" "}
                  ({getRoundForPick(currentPickNumber) % 2 === 1 ? "→" : "←"} snake)
                </div>
              </>
            )}
          </div>
        </div>

        {/* Action Controls */}
        <div className="flex flex-wrap items-center gap-2">
          {isComplete ? (
            <>
              <button
                type="button"
                onClick={onGoToRoster}
                className="inline-flex items-center gap-1.5 rounded-xl bg-emerald-500 px-3.5 py-2 text-xs font-bold text-zinc-950 transition-colors hover:bg-emerald-400"
              >
                <Disc3 className="h-3.5 w-3.5" />
                Manage My Label
              </button>
              <button
                type="button"
                onClick={onGoToMatchup}
                className="inline-flex items-center gap-1.5 rounded-xl border border-white/15 bg-white/[0.06] px-3.5 py-2 text-xs font-semibold text-white transition-colors hover:bg-white/[0.12]"
              >
                <Swords className="h-3.5 w-3.5" />
                Weekly Matchup
              </button>
            </>
          ) : (
            <>
              <button
                type="button"
                onClick={onToggleBotAutoPick}
                className={`inline-flex items-center gap-1.5 rounded-xl border px-3 py-2 text-xs font-semibold transition-colors ${
                  botAutoPick
                    ? "border-violet-500/35 bg-violet-500/15 text-violet-200"
                    : "border-white/10 bg-white/[0.04] text-zinc-400 hover:text-zinc-200"
                }`}
                title="Toggle automatic CPU picks"
              >
                {botAutoPick ? <Pause className="h-3.5 w-3.5" /> : <Bot className="h-3.5 w-3.5" />}
                Bots: {botAutoPick ? "Auto" : "Manual"}
              </button>
              {!isUserTurn && !botAutoPick && (
                <button
                  type="button"
                  onClick={onStepBotPick}
                  className="inline-flex items-center gap-1.5 rounded-xl border border-white/10 bg-white/[0.06] px-3 py-2 text-xs font-semibold text-white hover:bg-white/[0.1]"
                >
                  <Play className="h-3.5 w-3.5" />
                  Bot Pick
                </button>
              )}
              {!isUserTurn && (
                <button
                  type="button"
                  onClick={onSkipToMyTurn}
                  className="inline-flex items-center gap-1.5 rounded-xl border border-white/10 bg-white/[0.06] px-3 py-2 text-xs font-semibold text-zinc-200 hover:bg-white/[0.1]"
                >
                  <FastForward className="h-3.5 w-3.5" />
                  Skip to Me
                </button>
              )}
              <button
                type="button"
                onClick={onAutoFinishDraft}
                className="inline-flex items-center gap-1.5 rounded-xl border border-amber-500/25 bg-amber-500/10 px-3 py-2 text-xs font-semibold text-amber-200 hover:bg-amber-500/20"
              >
                <Zap className="h-3.5 w-3.5" />
                Auto-Finish
              </button>
            </>
          )}
          <button
            type="button"
            onClick={onRestartDraft}
            className="inline-flex items-center gap-1.5 rounded-xl border border-white/10 bg-white/[0.03] px-3 py-2 text-xs font-semibold text-zinc-400 transition-colors hover:bg-white/[0.08] hover:text-white"
            title="Start a new mock draft"
          >
            <RotateCcw className="h-3.5 w-3.5" />
            New Draft
          </button>
        </div>
      </div>

      {/* Live 9x8 Snake Draft Board */}
      <div className="overflow-hidden rounded-2xl border border-white/[0.07] bg-[#111116]">
        <div className="flex items-center justify-between border-b border-white/[0.07] px-4 py-2.5">
          <div className="text-xs font-semibold uppercase tracking-wider text-zinc-300">
            Live Snake Draft Board
          </div>
          <div className="text-[11px] text-zinc-500 tabular-nums">
            {draftPicks.length} / {TOTAL_PICKS} drafted
          </div>
        </div>
        <div className="overflow-x-auto p-3">
          <div className="min-w-[880px] space-y-1">
            {/* Team headers */}
            <div className="grid grid-cols-[36px_repeat(8,minmax(0,1fr))] gap-1 pb-1">
              <div className="flex items-center justify-center font-mono text-[10px] text-zinc-600">
                RD
              </div>
              {teams.map((team, idx) => (
                <div
                  key={team.user_id}
                  className={`flex flex-col items-center rounded-lg border px-2 py-1.5 text-center ${
                    team.is_user
                      ? "border-emerald-500/35 bg-emerald-500/12"
                      : "border-white/[0.06] bg-white/[0.03]"
                  }`}
                >
                  <span className="truncate w-full text-[11px] font-bold text-zinc-100">
                    {team.is_user ? "YOU" : team.short_code}
                  </span>
                  <span className="truncate w-full text-[9px] text-zinc-500">
                    #{idx + 1} · {team.label_name.split(" ")[0]}
                  </span>
                </div>
              ))}
            </div>

            {/* 9 Rounds */}
            {boardGrid.map((row, rIdx) => {
              const round = rIdx + 1;
              return (
                <div
                  key={round}
                  className="grid grid-cols-[36px_repeat(8,minmax(0,1fr))] gap-1"
                >
                  <div className="flex items-center justify-center rounded-md bg-white/[0.025] font-mono text-[10px] font-semibold text-zinc-500">
                    R{round}
                  </div>
                  {row.map((pick, cIdx) => {
                    const isCurrent = activeCell?.round === round && activeCell.col === cIdx;
                    const artist = pick ? ARTIST_MAP.get(pick.artist_id) : null;
                    const team = teams[cIdx];
                    const gMeta = artist ? GENRE_META[artist.primary_genre] : null;

                    if (pick && artist && gMeta) {
                      return (
                        <button
                          key={cIdx}
                          type="button"
                          onClick={() => onSelectArtist(artist.id)}
                          className={`flex flex-col justify-between rounded-lg border px-2 py-1.5 text-left transition-colors hover:brightness-110 ${
                            team.is_user
                              ? "border-emerald-500/30 bg-emerald-500/10"
                              : "border-white/[0.06] bg-white/[0.035]"
                          }`}
                          style={{ borderLeftColor: gMeta.hex, borderLeftWidth: 3 }}
                          title={`Pick #${pick.pick_number} · ${artist.name} (${artist.primary_genre})`}
                        >
                          <div className="flex items-center justify-between gap-1 w-full">
                            <span className="font-mono text-[9px] font-semibold text-zinc-400">
                              {artist.primary_genre}
                            </span>
                            <span className="font-mono text-[9px] text-zinc-500 tabular-nums">
                              #{pick.pick_number}
                            </span>
                          </div>
                          <div className="truncate w-full text-[11px] font-semibold text-zinc-100 leading-tight mt-0.5">
                            {artist.name}
                          </div>
                        </button>
                      );
                    }

                    return (
                      <div
                        key={cIdx}
                        className={`flex h-[42px] items-center justify-center rounded-lg border text-[10px] font-mono ${
                          isCurrent
                            ? "animate-pulse border-emerald-400 bg-emerald-500/18 font-bold text-emerald-300"
                            : team.is_user
                              ? "border-emerald-500/15 bg-emerald-500/[0.03] text-zinc-700"
                              : "border-white/[0.04] bg-white/[0.015] text-zinc-700"
                        }`}
                      >
                        {isCurrent ? "PICK" : "·"}
                      </div>
                    );
                  })}
                </div>
              );
            })}
          </div>
        </div>
      </div>

      {/* Lower Split: Available Pool + Queue/Needs/Recent */}
      {!isComplete && (
        <div className="grid gap-5 xl:grid-cols-[minmax(0,1fr)_340px]">
          {/* Available Artists Pool */}
          <div className="flex flex-col overflow-hidden rounded-2xl border border-white/[0.07] bg-[#111116]">
            <div className="space-y-3 border-b border-white/[0.07] p-4">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <div className="text-sm font-bold text-white">
                  Available Artists{" "}
                  <span className="font-mono text-xs font-normal text-zinc-500">
                    ({availableArtists.length})
                  </span>
                </div>
                {openCoreSlots.length > 0 && (
                  <button
                    type="button"
                    onClick={() => setShowOnlyNeeds((v) => !v)}
                    className={`rounded-lg border px-2.5 py-1 text-[11px] font-semibold transition-colors ${
                      showOnlyNeeds
                        ? "border-emerald-500/40 bg-emerald-500/15 text-emerald-300"
                        : "border-white/10 bg-white/[0.03] text-zinc-400 hover:text-zinc-200"
                    }`}
                  >
                    Filter: My Core Needs ({openCoreSlots.length})
                  </button>
                )}
              </div>

              <div className="flex flex-wrap items-center gap-2">
                <div className="relative min-w-[200px] flex-1">
                  <Search className="pointer-events-none absolute left-3 top-1/2 h-3.5 w-3.5 -translate-y-1/2 text-zinc-500" />
                  <input
                    type="text"
                    value={search}
                    onChange={(e) => setSearch(e.target.value)}
                    placeholder="Find an artist to draft or queue…"
                    className="w-full rounded-xl border border-white/10 bg-[#09090d] py-1.5 pl-8 pr-3 text-xs text-white placeholder-zinc-500 outline-none focus:border-emerald-500/50"
                  />
                </div>
                <div className="flex flex-wrap gap-1">
                  <button
                    type="button"
                    onClick={() => setGenreFilter("ALL")}
                    className={`rounded-md border px-2 py-1 font-mono text-[10px] font-semibold uppercase ${
                      genreFilter === "ALL"
                        ? "border-emerald-500/40 bg-emerald-500/15 text-emerald-300"
                        : "border-white/[0.08] text-zinc-400 hover:text-white"
                    }`}
                  >
                    All
                  </button>
                  {DISPLAY_GENRES.map((g) => (
                    <button
                      key={g}
                      type="button"
                      onClick={() => setGenreFilter(genreFilter === g ? "ALL" : g)}
                      className={`rounded-md border px-2 py-1 font-mono text-[10px] font-semibold uppercase ${
                        genreFilter === g
                          ? "border-emerald-500/40 bg-emerald-500/15 text-emerald-300"
                          : "border-white/[0.08] text-zinc-400 hover:text-white"
                      }`}
                    >
                      {g}
                    </button>
                  ))}
                </div>
              </div>
            </div>

            <div className="max-h-[460px] divide-y divide-white/[0.045] overflow-y-auto">
              {availableArtists.length === 0 ? (
                <div className="px-4 py-10 text-center text-xs text-zinc-500">
                  No available artists match your filter.
                </div>
              ) : (
                availableArtists.map((artist) => {
                  const sc = artist.score;
                  const queued = draftQueue.includes(artist.id);
                  const fillsCore = openCoreSlots.some((s) => canArtistFillSlot(artist, s.slot));
                  return (
                    <div
                      key={artist.id}
                      className="flex items-center gap-3 px-4 py-2.5 transition-colors hover:bg-white/[0.035]"
                    >
                      <button
                        type="button"
                        onClick={() => onToggleQueue(artist.id)}
                        className={`rounded-lg p-1.5 transition-colors ${
                          queued
                            ? "text-amber-300 hover:bg-amber-500/15"
                            : "text-zinc-600 hover:bg-white/[0.06] hover:text-zinc-300"
                        }`}
                        title={queued ? "Remove from queue" : "Add to queue"}
                      >
                        <Star className={`h-4 w-4 ${queued ? "fill-amber-300" : ""}`} />
                      </button>

                      <button
                        type="button"
                        onClick={() => onSelectArtist(artist.id)}
                        className="min-w-0 flex-1 text-left"
                      >
                        <div className="flex items-center gap-2">
                          <span className="truncate text-sm font-semibold text-zinc-100 hover:text-emerald-300">
                            {artist.name}
                          </span>
                          <GenreBadge genre={artist.primary_genre} size="xs" />
                          {fillsCore && (
                            <span className="rounded bg-emerald-500/12 px-1.5 py-px font-mono text-[9px] font-bold uppercase text-emerald-300">
                              Need
                            </span>
                          )}
                        </div>
                        <div className="mt-1 flex items-center gap-3 max-w-[260px]">
                          <ScoreBar
                            apple={sc?.apple_pts ?? null}
                            deezer={sc?.deezer_pts ?? null}
                            release={sc?.release_pts ?? null}
                            youtube={sc?.youtube_pts ?? null}
                            wiki={sc?.wiki_pts ?? null}
                            maxScale={95}
                          />
                        </div>
                      </button>

                      <div className="hidden sm:flex items-center gap-2.5 font-mono text-[11px] tabular-nums">
                        <span className="text-rose-300/80 w-9 text-right" title="Apple">{formatPts(sc?.apple_pts, 0)}</span>
                        <span className="text-violet-300/80 w-9 text-right" title="Deezer">{formatPts(sc?.deezer_pts, 1)}</span>
                        <span className="text-amber-300/80 w-9 text-right" title="YouTube">{formatPts(sc?.youtube_pts, 1)}</span>
                        <span className="text-sky-300/80 w-9 text-right" title="Wiki">{formatPts(sc?.wiki_pts, 1)}</span>
                      </div>

                      <div className="w-16 text-right font-mono text-sm font-bold text-white tabular-nums">
                        {formatPts(sc?.total_pts)}
                      </div>

                      <button
                        type="button"
                        disabled={!isUserTurn}
                        onClick={() => onDraftArtist(artist.id)}
                        className="shrink-0 rounded-lg bg-emerald-500 px-3 py-1.5 text-xs font-bold text-zinc-950 transition-colors hover:bg-emerald-400 disabled:cursor-not-allowed disabled:bg-white/[0.06] disabled:text-zinc-600"
                      >
                        Draft
                      </button>
                    </div>
                  );
                })
              )}
            </div>
          </div>

          {/* Right Column: My Roster Needs + Queue + Recent Picks */}
          <div className="space-y-4">
            {/* My Roster Needs */}
            <div className="rounded-2xl border border-white/[0.07] bg-[#111116] p-4">
              <div className="mb-3 flex items-center justify-between">
                <h3 className="text-xs font-semibold uppercase tracking-wider text-zinc-300">
                  My Roster Needs
                </h3>
                <span className="font-mono text-[11px] text-zinc-500 tabular-nums">
                  {mySlotMap.size} / 9
                </span>
              </div>
              <div className="space-y-1.5">
                {ROSTER_SLOT_DEFS.map((def) => {
                  const entry = mySlotMap.get(def.key);
                  const artist = entry ? ARTIST_MAP.get(entry.artist_id) : null;
                  return (
                    <div
                      key={def.key}
                      className="flex items-center justify-between gap-2 rounded-lg bg-white/[0.025] px-2.5 py-1.5"
                    >
                      <SlotBadge slot={def.slot} label={def.label} size="xs" />
                      <span
                        className={`min-w-0 flex-1 truncate text-xs ${
                          artist ? "font-semibold text-zinc-100" : "text-zinc-600"
                        }`}
                      >
                        {artist ? artist.name : "Open"}
                      </span>
                      <span className="font-mono text-[11px] text-zinc-400 tabular-nums">
                        {artist ? formatPts(artist.score?.total_pts) : "—"}
                      </span>
                    </div>
                  );
                })}
              </div>
            </div>

            {/* Draft Queue */}
            <div className="rounded-2xl border border-white/[0.07] bg-[#111116] p-4">
              <div className="mb-3 flex items-center justify-between">
                <h3 className="text-xs font-semibold uppercase tracking-wider text-zinc-300">
                  My Queue
                </h3>
                <span className="font-mono text-[11px] text-amber-300 tabular-nums">
                  {queueArtists.length}
                </span>
              </div>
              {queueArtists.length === 0 ? (
                <p className="text-xs text-zinc-500">
                  Star any artist to queue them for your upcoming pick.
                </p>
              ) : (
                <div className="space-y-1.5">
                  {queueArtists.map((artist, idx) => (
                    <div
                      key={artist.id}
                      className="flex items-center gap-2 rounded-lg border border-amber-500/15 bg-amber-500/[0.05] px-2.5 py-1.5"
                    >
                      <span className="font-mono text-[10px] font-bold text-amber-300/80 w-4">
                        {idx + 1}.
                      </span>
                      <div className="min-w-0 flex-1">
                        <div className="truncate text-xs font-semibold text-zinc-100">
                          {artist.name}
                        </div>
                        <div className="font-mono text-[10px] text-zinc-500">
                          {artist.primary_genre} · {formatPts(artist.score?.total_pts)}
                        </div>
                      </div>
                      <div className="flex items-center gap-0.5">
                        <button
                          type="button"
                          disabled={idx === 0}
                          onClick={() => onMoveQueueItem(artist.id, "up")}
                          className="rounded p-1 text-zinc-500 hover:text-white disabled:opacity-30"
                        >
                          <ArrowUp className="h-3 w-3" />
                        </button>
                        <button
                          type="button"
                          disabled={idx === queueArtists.length - 1}
                          onClick={() => onMoveQueueItem(artist.id, "down")}
                          className="rounded p-1 text-zinc-500 hover:text-white disabled:opacity-30"
                        >
                          <ArrowDown className="h-3 w-3" />
                        </button>
                        <button
                          type="button"
                          onClick={() => onToggleQueue(artist.id)}
                          className="rounded p-1 text-zinc-500 hover:text-rose-300"
                        >
                          <Trash2 className="h-3 w-3" />
                        </button>
                      </div>
                      {isUserTurn && (
                        <button
                          type="button"
                          onClick={() => onDraftArtist(artist.id)}
                          className="rounded bg-emerald-500 px-2 py-1 text-[10px] font-bold text-zinc-950 hover:bg-emerald-400"
                        >
                          Pick
                        </button>
                      )}
                    </div>
                  ))}
                </div>
              )}
            </div>

            {/* Recent Picks Feed */}
            {draftPicks.length > 0 && (
              <div className="rounded-2xl border border-white/[0.07] bg-[#111116] p-4">
                <h3 className="mb-2.5 text-xs font-semibold uppercase tracking-wider text-zinc-300">
                  Recent Picks
                </h3>
                <div className="space-y-1.5">
                  {[...draftPicks]
                    .reverse()
                    .slice(0, 5)
                    .map((pick) => {
                      const artist = ARTIST_MAP.get(pick.artist_id);
                      const team = teamById.get(pick.user_id);
                      if (!artist || !team) return null;
                      return (
                        <div
                          key={pick.pick_number}
                          className="flex items-center justify-between gap-2 text-xs"
                        >
                          <div className="flex items-center gap-2 min-w-0">
                            <span className="font-mono text-[10px] text-zinc-500 w-6 tabular-nums">
                              #{pick.pick_number}
                            </span>
                            <span className="truncate font-medium text-zinc-200">
                              {artist.name}
                            </span>
                          </div>
                          <span
                            className={`shrink-0 text-[10px] font-semibold ${
                              team.is_user ? "text-emerald-400" : "text-zinc-500"
                            }`}
                          >
                            {team.is_user ? "YOU" : team.short_code}
                          </span>
                        </div>
                      );
                    })}
                </div>
              </div>
            )}
          </div>
        </div>
      )}
    </div>
  );
}
