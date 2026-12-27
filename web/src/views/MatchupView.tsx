import { useMemo, useState } from "react";
import { SCORING_VERSION, type Roster } from "@shared/types";
import {
  ChevronDown,
  ChevronUp,
  LayoutList,
  Swords,
  Trophy,
  Zap,
} from "lucide-react";
import { GenreBadge, SlotBadge } from "@/components/GenreBadge";
import { ScoreBar } from "@/components/ScoreBar";
import { COMPONENT_COLORS, USER_ID, type LeagueTeam } from "@/lib/constants";
import { SNAPSHOT, formatPts, formatShortDate } from "@/lib/data";
import { buildMatchupComparison, summarizeTeamScore } from "@/lib/engine";

interface MatchupViewProps {
  teams: LeagueTeam[];
  roster: Roster[];
  selectedOpponentId: string;
  onSelectOpponent: (cpuUserId: string) => void;
  onSelectArtist: (artistId: string) => void;
  onGoToDraft: () => void;
  onQuickSimDraft: () => void;
}

export function MatchupView({
  teams,
  roster,
  selectedOpponentId,
  onSelectOpponent,
  onSelectArtist,
  onGoToDraft,
  onQuickSimDraft,
}: MatchupViewProps) {
  const [showBench, setShowBench] = useState(false);

  const userTeam = teams.find((t) => t.is_user)!;
  const cpuTeams = useMemo(() => teams.filter((t) => !t.is_user), [teams]);
  const opponentTeam =
    cpuTeams.find((t) => t.user_id === selectedOpponentId) ?? cpuTeams[0];

  const hasDrafted = roster.length > 0;

  const comparison = useMemo(
    () => buildMatchupComparison(roster, USER_ID, opponentTeam.user_id),
    [roster, opponentTeam.user_id]
  );

  const cpuSummaries = useMemo(() => {
    const map = new Map<string, number | null>();
    for (const cpu of cpuTeams) {
      map.set(cpu.user_id, summarizeTeamScore(roster, cpu.user_id).total);
    }
    return map;
  }, [cpuTeams, roster]);

  if (!hasDrafted) {
    return (
      <div className="mx-auto max-w-2xl py-16 text-center animate-fade-in-up">
        <div className="mx-auto mb-5 flex h-16 w-16 items-center justify-center rounded-2xl border border-violet-500/25 bg-violet-500/10 text-violet-400">
          <Swords className="h-8 w-8" />
        </div>
        <h1 className="text-2xl font-bold tracking-tight text-white">
          No Matchup Ready Yet
        </h1>
        <p className="mx-auto mt-2 max-w-md text-sm text-zinc-400">
          Complete a mock draft (or auto-draft the league in one click) to pit your 6 active
          starters head-to-head against any CPU record label.
        </p>
        <div className="mt-6 flex flex-wrap items-center justify-center gap-3">
          <button
            type="button"
            onClick={onGoToDraft}
            className="inline-flex items-center gap-2 rounded-xl bg-emerald-500 px-5 py-2.5 text-sm font-bold text-zinc-950 transition-colors hover:bg-emerald-400"
          >
            <LayoutList className="h-4 w-4" />
            Enter Mock Draft
          </button>
          <button
            type="button"
            onClick={onQuickSimDraft}
            className="inline-flex items-center gap-2 rounded-xl border border-white/12 bg-white/[0.05] px-5 py-2.5 text-sm font-semibold text-zinc-200 transition-colors hover:bg-white/[0.1]"
          >
            <Zap className="h-4 w-4 text-amber-300" />
            Auto-Draft Full League
          </button>
        </div>
      </div>
    );
  }

  const { homeSummary, awaySummary, rows, benchRows, slotWins, slotLosses, slotTies } =
    comparison;

  const homeTotal = homeSummary.total;
  const awayTotal = awaySummary.total;
  const bothKnown = homeTotal !== null && awayTotal !== null;
  const margin = bothKnown ? homeTotal - awayTotal : null;
  const status: "WIN" | "LOSS" | "TIE" | "INCOMPLETE" = !bothKnown
    ? "INCOMPLETE"
    : Math.abs(margin!) < 0.005
      ? "TIE"
      : margin! > 0
        ? "WIN"
        : "LOSS";

  const combined = bothKnown ? Math.max(homeTotal + awayTotal, 1) : 1;
  const homeShare = bothKnown ? (homeTotal / combined) * 100 : 50;

  const sourceComparisons = [
    {
      label: "Apple Music US",
      home: homeSummary.apple,
      away: awaySummary.apple,
      color: COMPONENT_COLORS.apple,
    },
    {
      label: "Deezer Percentile",
      home: homeSummary.deezer,
      away: awaySummary.deezer,
      color: COMPONENT_COLORS.deezer,
    },
    {
      label: "MusicBrainz Releases",
      home: homeSummary.release,
      away: awaySummary.release,
      color: COMPONENT_COLORS.release,
    },
    {
      label: "YouTube Views",
      home: homeSummary.youtube,
      away: awaySummary.youtube,
      color: COMPONENT_COLORS.youtube,
    },
    {
      label: "Wikimedia Views",
      home: homeSummary.wiki,
      away: awaySummary.wiki,
      color: COMPONENT_COLORS.wiki,
    },
  ];

  return (
    <div className="space-y-6 animate-fade-in-up">
      {/* Header */}
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <div className="text-xs font-semibold uppercase tracking-wider text-zinc-400">
            Week 1 · Provisional {SCORING_VERSION} ({formatShortDate(SNAPSHOT.releases_and_views[0])}–
            {formatShortDate(SNAPSHOT.releases_and_views[1])})
          </div>
          <h1 className="mt-1 text-2xl font-bold tracking-tight text-white">
            Weekly Head-to-Head Matchup
          </h1>
        </div>

        {/* Opponent Picker */}
        <div className="flex flex-wrap items-center gap-1.5">
          {cpuTeams.map((cpu) => {
            const active = cpu.user_id === opponentTeam.user_id;
            const cpuScore = cpuSummaries.get(cpu.user_id);
            return (
              <button
                key={cpu.user_id}
                type="button"
                onClick={() => onSelectOpponent(cpu.user_id)}
                className={`rounded-xl border px-3 py-1.5 text-left transition-all ${
                  active
                    ? "border-violet-400/50 bg-violet-500/18 text-white"
                    : "border-white/[0.08] bg-white/[0.025] text-zinc-400 hover:border-white/15 hover:text-zinc-200"
                }`}
              >
                <div className="flex items-center gap-1.5">
                  <span
                    className="h-2 w-2 rounded-full"
                    style={{ backgroundColor: cpu.accent }}
                  />
                  <span className="font-mono text-[11px] font-bold">{cpu.short_code}</span>
                </div>
                <div className="font-mono text-[10px] text-zinc-500 tabular-nums">
                  {formatPts(cpuScore)}
                </div>
              </button>
            );
          })}
        </div>
      </div>

      {/* Main Scoreboard Hero */}
      <div className="rounded-3xl border border-white/[0.09] bg-gradient-to-br from-[#14151e] via-[#101016] to-[#17121b] p-6 shadow-2xl">
        <div className="grid grid-cols-1 items-center gap-6 md:grid-cols-[1fr_auto_1fr]">
          {/* Home (User) */}
          <div className="flex flex-col items-start md:items-start">
            <div className="flex items-center gap-2">
              <span className="rounded-md border border-emerald-500/30 bg-emerald-500/15 px-2 py-0.5 font-mono text-[10px] font-bold uppercase text-emerald-300">
                Your Label
              </span>
              {status === "WIN" && (
                <Trophy className="h-4 w-4 text-amber-400" />
              )}
            </div>
            <div className="mt-2 text-xl font-bold text-white">{userTeam.label_name}</div>
            <div className="mt-1 font-mono text-5xl font-extrabold tracking-tight text-emerald-300 tabular-nums">
              {formatPts(homeTotal)}
            </div>
            <div className="mt-1 text-xs text-zinc-500 tabular-nums">
              {homeSummary.filledCount}/6 starters active
            </div>
          </div>

          {/* Center Status Pill */}
          <div className="flex flex-col items-center justify-center text-center">
            <div
              className={`rounded-full border px-4 py-1 font-mono text-xs font-bold uppercase tracking-widest ${
                status === "WIN"
                  ? "border-emerald-400/40 bg-emerald-500/18 text-emerald-300"
                  : status === "LOSS"
                    ? "border-rose-400/40 bg-rose-500/18 text-rose-300"
                    : status === "TIE"
                      ? "border-amber-400/40 bg-amber-500/15 text-amber-300"
                      : "border-white/15 bg-white/[0.06] text-zinc-300"
              }`}
            >
              {status === "WIN"
                ? "LEADING"
                : status === "LOSS"
                  ? "TRAILING"
                  : status === "TIE"
                    ? "TIED"
                    : "INCOMPLETE"}
            </div>
            <div className="mt-2 font-mono text-lg font-bold text-zinc-200 tabular-nums">
              {margin === null
                ? "VS"
                : `${margin > 0 ? "+" : ""}${margin.toFixed(2)} pts`}
            </div>
            <div className="mt-1 text-[11px] font-medium text-zinc-500 tabular-nums">
              Slots: <span className="text-emerald-400">{slotWins}W</span> –{" "}
              <span className="text-rose-400">{slotLosses}L</span>
              {slotTies > 0 ? ` – ${slotTies}T` : ""}
            </div>
          </div>

          {/* Away (CPU) */}
          <div className="flex flex-col items-start md:items-end md:text-right">
            <div className="flex items-center gap-2">
              {status === "LOSS" && (
                <Trophy className="h-4 w-4 text-amber-400" />
              )}
              <span className="rounded-md border border-white/10 bg-white/[0.06] px-2 py-0.5 font-mono text-[10px] font-bold uppercase text-zinc-300">
                CPU · {opponentTeam.short_code}
              </span>
            </div>
            <div className="mt-2 text-xl font-bold text-white">{opponentTeam.label_name}</div>
            <div className="mt-1 font-mono text-5xl font-extrabold tracking-tight text-violet-300 tabular-nums">
              {formatPts(awayTotal)}
            </div>
            <div className="mt-1 text-xs text-zinc-500 tabular-nums">
              {awaySummary.filledCount}/6 starters active
            </div>
          </div>
        </div>

        {/* Tug-of-war bar */}
        <div className="mt-6">
          <div className="flex h-2.5 w-full overflow-hidden rounded-full bg-white/[0.07]">
            <div
              className="h-full bg-gradient-to-r from-emerald-500 to-teal-400 transition-all duration-500"
              style={{ width: `${homeShare}%` }}
            />
            <div
              className="h-full bg-gradient-to-r from-violet-400 to-purple-500 transition-all duration-500"
              style={{ width: `${100 - homeShare}%` }}
            />
          </div>
        </div>

        {/* Source-by-source mini breakdown */}
        <div className="mt-5 grid grid-cols-2 gap-3 border-t border-white/[0.07] pt-5 lg:grid-cols-5">
          {sourceComparisons.map((src) => {
            const h = src.home ?? 0;
            const a = src.away ?? 0;
            const lead =
              src.home === null || src.away === null
                ? "none"
                : h > a
                  ? "home"
                  : a > h
                    ? "away"
                    : "tie";
            return (
              <div
                key={src.label}
                className="rounded-xl border border-white/[0.06] bg-black/25 px-3.5 py-2.5"
              >
                <div className="text-[10px] font-semibold uppercase tracking-wider text-zinc-500">
                  {src.label}
                </div>
                <div className="mt-1.5 flex items-baseline justify-between font-mono text-sm tabular-nums">
                  <span
                    className={
                      lead === "home" ? "font-bold text-emerald-300" : "text-zinc-300"
                    }
                  >
                    {formatPts(src.home)}
                  </span>
                  <span className="text-[10px] text-zinc-600">vs</span>
                  <span
                    className={
                      lead === "away" ? "font-bold text-violet-300" : "text-zinc-300"
                    }
                  >
                    {formatPts(src.away)}
                  </span>
                </div>
              </div>
            );
          })}
        </div>
      </div>

      {/* Slot-by-Slot Comparison */}
      <div className="overflow-hidden rounded-2xl border border-white/[0.07] bg-[#111116]">
        <div className="flex items-center justify-between border-b border-white/[0.07] px-5 py-3">
          <h2 className="text-xs font-semibold uppercase tracking-wider text-zinc-300">
            Slot-by-Slot Starters Comparison
          </h2>
          <span className="text-[11px] text-zinc-500">Click any artist for full breakdown</span>
        </div>

        <div className="divide-y divide-white/[0.05]">
          {rows.map((row) => {
            const hSc = row.homeArtist?.score ?? null;
            const aSc = row.awayArtist?.score ?? null;
            return (
              <div
                key={row.def.key}
                className="grid grid-cols-[minmax(0,1fr)_96px_minmax(0,1fr)] items-center gap-3 px-4 py-3.5 sm:gap-5 sm:px-5"
              >
                {/* Home Artist */}
                <div
                  className={`flex items-center justify-between gap-3 rounded-xl border px-3.5 py-2.5 transition-colors ${
                    row.winner === "home"
                      ? "border-emerald-500/30 bg-emerald-500/[0.08]"
                      : "border-white/[0.05] bg-white/[0.02]"
                  }`}
                >
                  <div className="min-w-0 flex-1">
                    {row.homeArtist ? (
                      <>
                        <div className="flex items-center gap-2">
                          <button
                            type="button"
                            onClick={() => onSelectArtist(row.homeArtist!.id)}
                            className="truncate text-sm font-bold text-white hover:text-emerald-300 text-left"
                          >
                            {row.homeArtist.name}
                          </button>
                          <GenreBadge genre={row.homeArtist.primary_genre} size="xs" />
                        </div>
                        <div className="mt-1.5 max-w-[200px]">
                          <ScoreBar
                            apple={hSc?.apple_pts ?? null}
                            deezer={hSc?.deezer_pts ?? null}
                            release={hSc?.release_pts ?? null}
                            youtube={hSc?.youtube_pts ?? null}
                            wiki={hSc?.wiki_pts ?? null}
                            maxScale={95}
                          />
                        </div>
                      </>
                    ) : (
                      <span className="text-xs text-zinc-600">Empty slot</span>
                    )}
                  </div>
                  <div
                    className={`font-mono text-lg font-bold tabular-nums ${
                      row.winner === "home" ? "text-emerald-300" : "text-zinc-200"
                    }`}
                  >
                    {formatPts(row.homePts)}
                  </div>
                </div>

                {/* Center Slot + Margin */}
                <div className="flex flex-col items-center justify-center text-center">
                  <SlotBadge slot={row.def.slot} label={row.def.label} size="sm" />
                  <div
                    className={`mt-1.5 font-mono text-[10px] font-bold tabular-nums ${
                      row.winner === "home"
                        ? "text-emerald-400"
                        : row.winner === "away"
                          ? "text-rose-400"
                          : "text-zinc-500"
                    }`}
                  >
                    {row.diff === null
                      ? "—"
                      : row.winner === "tie"
                        ? "TIE"
                        : `${row.diff > 0 ? "+" : ""}${row.diff.toFixed(1)}`}
                  </div>
                </div>

                {/* Away Artist */}
                <div
                  className={`flex items-center justify-between gap-3 rounded-xl border px-3.5 py-2.5 transition-colors ${
                    row.winner === "away"
                      ? "border-violet-500/35 bg-violet-500/[0.09]"
                      : "border-white/[0.05] bg-white/[0.02]"
                  }`}
                >
                  <div
                    className={`font-mono text-lg font-bold tabular-nums ${
                      row.winner === "away" ? "text-violet-300" : "text-zinc-200"
                    }`}
                  >
                    {formatPts(row.awayPts)}
                  </div>
                  <div className="min-w-0 flex-1 text-right">
                    {row.awayArtist ? (
                      <>
                        <div className="flex items-center justify-end gap-2">
                          <GenreBadge genre={row.awayArtist.primary_genre} size="xs" />
                          <button
                            type="button"
                            onClick={() => onSelectArtist(row.awayArtist!.id)}
                            className="truncate text-sm font-bold text-white hover:text-violet-300 text-right"
                          >
                            {row.awayArtist.name}
                          </button>
                        </div>
                        <div className="mt-1.5 ml-auto max-w-[200px]">
                          <ScoreBar
                            apple={aSc?.apple_pts ?? null}
                            deezer={aSc?.deezer_pts ?? null}
                            release={aSc?.release_pts ?? null}
                            youtube={aSc?.youtube_pts ?? null}
                            wiki={aSc?.wiki_pts ?? null}
                            maxScale={95}
                          />
                        </div>
                      </>
                    ) : (
                      <span className="text-xs text-zinc-600">Empty slot</span>
                    )}
                  </div>
                </div>
              </div>
            );
          })}
        </div>
      </div>

      {/* Collapsible Bench Comparison */}
      <div className="overflow-hidden rounded-2xl border border-white/[0.06] bg-[#0e0e13]">
        <button
          type="button"
          onClick={() => setShowBench((v) => !v)}
          className="flex w-full items-center justify-between px-5 py-3 text-left text-xs font-semibold uppercase tracking-wider text-zinc-400 hover:bg-white/[0.02] hover:text-zinc-200"
        >
          <span>Bench Comparison (Not Counted in Matchup)</span>
          {showBench ? <ChevronUp className="h-4 w-4" /> : <ChevronDown className="h-4 w-4" />}
        </button>

        {showBench && (
          <div className="divide-y divide-white/[0.04] border-t border-white/[0.06]">
            {benchRows.map((row) => (
              <div
                key={row.def.key}
                className="grid grid-cols-[minmax(0,1fr)_96px_minmax(0,1fr)] items-center gap-3 px-5 py-2.5 text-xs"
              >
                <div className="flex items-center justify-between gap-2 min-w-0">
                  {row.homeArtist ? (
                    <button
                      type="button"
                      onClick={() => onSelectArtist(row.homeArtist!.id)}
                      className="truncate font-medium text-zinc-300 hover:text-emerald-300"
                    >
                      {row.homeArtist.name}
                    </button>
                  ) : (
                    <span className="text-zinc-600">Empty</span>
                  )}
                  <span className="font-mono text-zinc-400 tabular-nums">
                    {formatPts(row.homePts)}
                  </span>
                </div>
                <div className="flex justify-center">
                  <SlotBadge slot="BN" label={`BN ${row.def.slot_number}`} size="xs" />
                </div>
                <div className="flex items-center justify-between gap-2 min-w-0">
                  <span className="font-mono text-zinc-400 tabular-nums">
                    {formatPts(row.awayPts)}
                  </span>
                  {row.awayArtist ? (
                    <button
                      type="button"
                      onClick={() => onSelectArtist(row.awayArtist!.id)}
                      className="truncate font-medium text-zinc-300 hover:text-violet-300 text-right"
                    >
                      {row.awayArtist.name}
                    </button>
                  ) : (
                    <span className="text-zinc-600">Empty</span>
                  )}
                </div>
              </div>
            ))}
          </div>
        )}
      </div>
    </div>
  );
}
