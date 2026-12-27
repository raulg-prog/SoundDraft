import { useMemo, useState } from "react";
import { SCORING_VERSION, type Roster } from "@shared/types";
import {
  ArrowLeftRight,
  Disc3,
  Info,
  LayoutList,
  Sparkles,
  Swords,
  Wand2,
  X,
  Zap,
} from "lucide-react";
import { GenreBadge, SlotBadge } from "@/components/GenreBadge";
import { ScoreBar } from "@/components/ScoreBar";
import {
  BENCH_SLOT_DEFS,
  STARTER_SLOT_DEFS,
  USER_ID,
  type SlotDefinition,
} from "@/lib/constants";
import {
  ARTIST_MAP,
  describeSlotRequirement,
  formatPts,
} from "@/lib/data";
import {
  buildRosterSlotMap,
  canSwapOrMove,
  summarizeTeamScore,
} from "@/lib/engine";

interface RosterViewProps {
  userLabelName: string;
  roster: Roster[];
  onSwapSlots: (fromSlot: SlotDefinition, toSlot: SlotDefinition) => void;
  onOptimizeLineup: () => void;
  onSelectArtist: (artistId: string) => void;
  onGoToDraft: () => void;
  onQuickSimDraft: () => void;
  onGoToMatchup: () => void;
}

export function RosterView({
  userLabelName,
  roster,
  onSwapSlots,
  onOptimizeLineup,
  onSelectArtist,
  onGoToDraft,
  onQuickSimDraft,
  onGoToMatchup,
}: RosterViewProps) {
  const [selectedSlot, setSelectedSlot] = useState<SlotDefinition | null>(null);

  const userRoster = useMemo(
    () => roster.filter((r) => r.user_id === USER_ID),
    [roster]
  );
  const slotMap = useMemo(
    () => buildRosterSlotMap(roster, USER_ID),
    [roster]
  );
  const summary = useMemo(
    () => summarizeTeamScore(roster, USER_ID),
    [roster]
  );

  if (userRoster.length === 0) {
    return (
      <div className="mx-auto max-w-2xl py-16 text-center animate-fade-in-up">
        <div className="mx-auto mb-5 flex h-16 w-16 items-center justify-center rounded-2xl border border-emerald-500/25 bg-emerald-500/10 text-emerald-400">
          <Disc3 className="h-8 w-8" />
        </div>
        <h1 className="text-2xl font-bold tracking-tight text-white">
          Your Record Label Has No Artists Yet
        </h1>
        <p className="mx-auto mt-2 max-w-md text-sm text-zinc-400">
          Run a 9-round snake draft against 7 CPU labels to fill your 6 active starter slots
          and 3 bench spots.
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

  const handleSlotAction = (slotDef: SlotDefinition) => {
    if (!selectedSlot) {
      // Only start a swap from an occupied slot
      if (!slotMap.has(slotDef.key)) return;
      setSelectedSlot(slotDef);
      return;
    }

    if (selectedSlot.key === slotDef.key) {
      setSelectedSlot(null);
      return;
    }

    const check = canSwapOrMove(userRoster, selectedSlot, slotDef);
    if (check.allowed) {
      onSwapSlots(selectedSlot, slotDef);
      setSelectedSlot(null);
    }
  };

  const renderSlotRow = (def: SlotDefinition) => {
    const entry = slotMap.get(def.key);
    const artist = entry ? ARTIST_MAP.get(entry.artist_id) ?? null : null;
    const sc = artist?.score ?? null;

    const isSelected = selectedSlot?.key === def.key;
    const swapCheck =
      selectedSlot && !isSelected
        ? canSwapOrMove(userRoster, selectedSlot, def)
        : null;
    const isValidTarget = Boolean(swapCheck?.allowed);
    const isInvalidTarget = Boolean(selectedSlot && !isSelected && !swapCheck?.allowed);

    return (
      <div
        key={def.key}
        className={`group flex flex-wrap items-center gap-4 rounded-2xl border px-4 py-3.5 transition-all ${
          isSelected
            ? "border-emerald-400 bg-emerald-500/14 shadow-lg shadow-emerald-500/10"
            : isValidTarget
              ? "border-emerald-400/50 bg-emerald-500/[0.07] hover:bg-emerald-500/12 cursor-pointer"
              : isInvalidTarget
                ? "border-white/[0.04] bg-white/[0.015] opacity-45"
                : def.isStarter
                  ? "border-white/[0.08] bg-[#111116] hover:border-white/15"
                  : "border-white/[0.06] bg-[#0e0e13] hover:border-white/12"
        }`}
        onClick={() => {
          if (selectedSlot && isValidTarget) handleSlotAction(def);
        }}
      >
        {/* Slot Pill */}
        <div className="w-[82px] shrink-0">
          <SlotBadge
            slot={def.slot}
            label={def.slot === "BN" ? `BN ${def.slot_number}` : def.label}
            size="md"
          />
          <div className="mt-1 text-[10px] text-zinc-500 truncate">{def.hint}</div>
        </div>

        {/* Artist Info */}
        <div className="min-w-[200px] flex-1">
          {artist ? (
            <div className="flex flex-col gap-1">
              <div className="flex flex-wrap items-center gap-2">
                <button
                  type="button"
                  onClick={(e) => {
                    e.stopPropagation();
                    onSelectArtist(artist.id);
                  }}
                  className="text-base font-bold text-white transition-colors hover:text-emerald-300 text-left"
                >
                  {artist.name}
                </button>
                <GenreBadge genre={artist.primary_genre} size="xs" showDot />
                {artist.overallRank && (
                  <span className="font-mono text-[10px] text-zinc-500 tabular-nums">
                    #{artist.overallRank} OVR
                  </span>
                )}
              </div>
              <div className="max-w-[280px]">
                <ScoreBar
                  apple={sc?.apple_pts ?? null}
                  deezer={sc?.deezer_pts ?? null}
                  release={sc?.release_pts ?? null}
                  youtube={sc?.youtube_pts ?? null}
                  wiki={sc?.wiki_pts ?? null}
                  maxScale={95}
                />
              </div>
            </div>
          ) : (
            <div className="text-sm font-medium text-zinc-600">
              Empty slot · {describeSlotRequirement(def.slot)}
            </div>
          )}
        </div>

        {/* Component Scores */}
        <div className="hidden lg:grid grid-cols-5 gap-3 text-right font-mono text-xs tabular-nums">
          <div>
            <div className="text-[9px] uppercase text-zinc-600">Apple</div>
            <div className="text-rose-300/90">{artist ? formatPts(sc?.apple_pts) : "—"}</div>
          </div>
          <div>
            <div className="text-[9px] uppercase text-zinc-600">Deezer</div>
            <div className="text-violet-300/90">{artist ? formatPts(sc?.deezer_pts) : "—"}</div>
          </div>
          <div>
            <div className="text-[9px] uppercase text-zinc-600">Rel</div>
            <div className={(sc?.release_pts ?? 0) > 0 ? "text-emerald-300 font-bold" : "text-zinc-500"}>
              {artist ? formatPts(sc?.release_pts) : "—"}
            </div>
          </div>
          <div>
            <div className="text-[9px] uppercase text-zinc-600">YT</div>
            <div className="text-amber-300/90">{artist ? formatPts(sc?.youtube_pts) : "—"}</div>
          </div>
          <div>
            <div className="text-[9px] uppercase text-zinc-600">Wiki</div>
            <div className="text-sky-300/90">{artist ? formatPts(sc?.wiki_pts) : "—"}</div>
          </div>
        </div>

        {/* Total Points */}
        <div className="w-[74px] text-right">
          <div className="font-mono text-lg font-bold text-white tabular-nums">
            {artist ? formatPts(sc?.total_pts) : "—"}
          </div>
          <div className="text-[10px] text-zinc-500">
            {def.isStarter ? "active" : "bench"}
          </div>
        </div>

        {/* Swap Action Button */}
        <div className="w-[108px] flex justify-end shrink-0">
          {isSelected ? (
            <button
              type="button"
              onClick={(e) => {
                e.stopPropagation();
                setSelectedSlot(null);
              }}
              className="inline-flex items-center gap-1 rounded-xl border border-emerald-400/50 bg-emerald-500/20 px-3 py-1.5 text-xs font-bold text-emerald-200 hover:bg-emerald-500/30"
            >
              <X className="h-3.5 w-3.5" />
              Cancel
            </button>
          ) : isValidTarget ? (
            <button
              type="button"
              onClick={(e) => {
                e.stopPropagation();
                handleSlotAction(def);
              }}
              className="inline-flex items-center gap-1 rounded-xl bg-emerald-500 px-3 py-1.5 text-xs font-bold text-zinc-950 hover:bg-emerald-400"
            >
              <ArrowLeftRight className="h-3.5 w-3.5" />
              {artist ? "Swap Here" : "Move Here"}
            </button>
          ) : isInvalidTarget ? (
            <span
              className="text-right text-[10px] leading-tight text-zinc-500"
              title={swapCheck?.reason}
            >
              Ineligible
            </span>
          ) : artist ? (
            <button
              type="button"
              onClick={(e) => {
                e.stopPropagation();
                handleSlotAction(def);
              }}
              className="inline-flex items-center gap-1.5 rounded-xl border border-white/10 bg-white/[0.04] px-3 py-1.5 text-xs font-semibold text-zinc-300 transition-colors hover:border-emerald-500/40 hover:bg-emerald-500/12 hover:text-emerald-200"
            >
              <ArrowLeftRight className="h-3.5 w-3.5" />
              Move
            </button>
          ) : null}
        </div>
      </div>
    );
  };

  return (
    <div className="space-y-6 animate-fade-in-up">
      {/* Header */}
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <div className="flex items-center gap-2 text-xs font-semibold uppercase tracking-wider text-emerald-400">
            <Sparkles className="h-3.5 w-3.5" />
            My Record Label
          </div>
          <h1 className="mt-1 text-2xl font-bold tracking-tight text-white">
            {userLabelName}
          </h1>
          <p className="mt-1 text-sm text-zinc-400">
            Click <span className="font-semibold text-zinc-200">Move</span> on any artist to
            swap slots. Genre eligibility is strictly enforced for core positions.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2.5">
          <button
            type="button"
            onClick={() => {
              onOptimizeLineup();
              setSelectedSlot(null);
            }}
            className="inline-flex items-center gap-2 rounded-xl border border-white/12 bg-white/[0.05] px-4 py-2 text-xs font-semibold text-zinc-200 transition-colors hover:bg-white/[0.1]"
          >
            <Wand2 className="h-3.5 w-3.5 text-violet-300" />
            Auto-Set Best Lineup
          </button>
          <button
            type="button"
            onClick={onGoToMatchup}
            className="inline-flex items-center gap-2 rounded-xl bg-emerald-500 px-4 py-2 text-xs font-bold text-zinc-950 transition-colors hover:bg-emerald-400"
          >
            <Swords className="h-3.5 w-3.5" />
            View Matchup
          </button>
        </div>
      </div>

      {/* Team Score Summary Card */}
      <div className="grid gap-4 md:grid-cols-3">
        <div className="rounded-2xl border border-emerald-500/25 bg-gradient-to-br from-emerald-500/12 to-[#111116] p-5 md:col-span-2">
          <div className="flex flex-wrap items-end justify-between gap-4">
            <div>
              <div className="text-xs font-semibold uppercase tracking-wider text-emerald-300">
                Active Lineup Total (6 Starters)
              </div>
              <div className="mt-1 flex items-baseline gap-2.5">
                <span className="font-mono text-4xl font-extrabold tracking-tight text-white tabular-nums">
                  {summary.unknownCount > 0 ? "—" : formatPts(summary.total)}
                </span>
                <span className="text-sm text-zinc-400">
                  {summary.unknownCount > 0
                    ? `Incomplete (${summary.unknownCount} unknown)`
                    : `pts · ${SCORING_VERSION}`}
                </span>
              </div>
            </div>

            <div className="flex flex-wrap items-center gap-4 font-mono text-xs tabular-nums">
              <div className="text-right">
                <div className="text-[10px] uppercase text-zinc-500">Apple</div>
                <div className="font-bold text-rose-300">{formatPts(summary.apple)}</div>
              </div>
              <div className="text-right">
                <div className="text-[10px] uppercase text-zinc-500">Deezer</div>
                <div className="font-bold text-violet-300">{formatPts(summary.deezer)}</div>
              </div>
              <div className="text-right">
                <div className="text-[10px] uppercase text-zinc-500">Release</div>
                <div className="font-bold text-emerald-300">{formatPts(summary.release)}</div>
              </div>
              <div className="text-right">
                <div className="text-[10px] uppercase text-zinc-500">YouTube</div>
                <div className="font-bold text-amber-300">{formatPts(summary.youtube)}</div>
              </div>
              <div className="text-right">
                <div className="text-[10px] uppercase text-zinc-500">Wiki</div>
                <div className="font-bold text-sky-300">{formatPts(summary.wiki)}</div>
              </div>
            </div>
          </div>
        </div>

        <div className="rounded-2xl border border-white/[0.07] bg-[#111116] p-5 flex flex-col justify-between">
          <div className="text-xs font-semibold uppercase tracking-wider text-zinc-400">
            Bench Subtotal (Excluded)
          </div>
          <div className="mt-1 flex items-baseline justify-between gap-2">
            <span className="font-mono text-2xl font-bold text-zinc-300 tabular-nums">
              {summary.benchUnknownCount > 0 ? "—" : formatPts(summary.benchSubtotal)}
            </span>
            <span className="font-mono text-xs text-zinc-500 tabular-nums">
              {summary.filledCount}/6 Starters
            </span>
          </div>
        </div>
      </div>

      {/* Swap Mode Banner */}
      {selectedSlot && (
        <div className="flex items-center justify-between gap-3 rounded-xl border border-emerald-400/40 bg-emerald-500/12 px-4 py-2.5 text-sm text-emerald-100">
          <div className="flex items-center gap-2">
            <Info className="h-4 w-4 text-emerald-300 shrink-0" />
            <span>
              Moving{" "}
              <span className="font-bold text-white">
                {ARTIST_MAP.get(slotMap.get(selectedSlot.key)?.artist_id ?? "")?.name}
              </span>{" "}
              from <span className="font-mono font-bold">{selectedSlot.label}</span> — click a
              highlighted slot to swap.
            </span>
          </div>
          <button
            type="button"
            onClick={() => setSelectedSlot(null)}
            className="rounded-lg bg-black/30 px-2.5 py-1 text-xs font-semibold text-zinc-200 hover:bg-black/50"
          >
            Cancel
          </button>
        </div>
      )}

      {/* Active Starters */}
      <section className="space-y-2.5">
        <div className="flex items-center justify-between px-1">
          <h2 className="text-xs font-semibold uppercase tracking-wider text-zinc-300">
            Active Starters (6)
          </h2>
          <span className="text-[11px] text-zinc-500">Counts toward weekly matchup</span>
        </div>
        <div className="space-y-2">
          {STARTER_SLOT_DEFS.map(renderSlotRow)}
        </div>
      </section>

      {/* Bench */}
      <section className="space-y-2.5">
        <div className="flex items-center justify-between px-1">
          <h2 className="text-xs font-semibold uppercase tracking-wider text-zinc-400">
            Bench (3)
          </h2>
          <span className="text-[11px] text-zinc-500">Does not count in matchup</span>
        </div>
        <div className="space-y-2">
          {BENCH_SLOT_DEFS.map(renderSlotRow)}
        </div>
      </section>
    </div>
  );
}
