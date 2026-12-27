import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { CheckCircle2, Info } from "lucide-react";
import { ArtistDrawer } from "./components/ArtistDrawer";
import { Sidebar } from "./components/Sidebar";
import {
  LEAGUE_ID,
  TOTAL_PICKS,
  USER_ID,
  buildLeagueTeams,
  type LeagueTeam,
  type SlotDefinition,
} from "./lib/constants";
import { ARTIST_MAP, ARTISTS } from "./lib/data";
import {
  assignArtistToTeamRoster,
  chooseCpuDraftPick,
  executeRosterSwap,
  getRoundForPick,
  getTeamForPick,
  optimizeTeamLineup,
  simulateRemainingDraft,
  summarizeTeamScore,
} from "./lib/engine";
import {
  createDefaultState,
  loadAppState,
  saveAppState,
  type AppState,
  type NavTab,
} from "./lib/storage";
import { DraftView } from "./views/DraftView";
import { MatchupView } from "./views/MatchupView";
import { PlayersView } from "./views/PlayersView";
import { RosterView } from "./views/RosterView";

interface ToastMessage {
  id: number;
  text: string;
  tone: "emerald" | "neutral";
}

export default function App() {
  const [state, setState] = useState<AppState>(() => loadAppState());
  const [selectedArtistId, setSelectedArtistId] = useState<string | null>(null);
  const [toast, setToast] = useState<ToastMessage | null>(null);
  const toastCounter = useRef(0);

  const showToast = useCallback((text: string, tone: "emerald" | "neutral" = "emerald") => {
    toastCounter.current += 1;
    const id = toastCounter.current;
    setToast({ id, text, tone });
    window.setTimeout(() => {
      setToast((prev) => (prev?.id === id ? null : prev));
    }, 2800);
  }, []);

  // Persist to localStorage on every state update.
  useEffect(() => {
    saveAppState(state);
  }, [state]);

  // Close drawer on Escape.
  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === "Escape") setSelectedArtistId(null);
    };
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, []);

  const teams = useMemo(
    () => buildLeagueTeams(state.userLabelName, state.userDraftSlot),
    [state.userLabelName, state.userDraftSlot]
  );

  const teamById = useMemo(() => new Map(teams.map((t) => [t.user_id, t])), [teams]);

  const ownerByArtistId = useMemo(() => {
    const map = new Map<string, LeagueTeam>();
    for (const r of state.roster) {
      const t = teamById.get(r.user_id);
      if (t) map.set(r.artist_id, t);
    }
    return map;
  }, [state.roster, teamById]);

  const currentPickNumber = state.draftPicks.length + 1;
  const isDraftComplete =
    state.draftPhase === "complete" || state.draftPicks.length >= TOTAL_PICKS;
  const onClockTeam =
    state.draftPhase === "drafting" && !isDraftComplete
      ? getTeamForPick(currentPickNumber, teams)
      : null;
  const isUserTurn = Boolean(onClockTeam?.is_user);

  const userRosterCount = useMemo(
    () => state.roster.filter((r) => r.user_id === USER_ID).length,
    [state.roster]
  );
  const userSummary = useMemo(
    () => summarizeTeamScore(state.roster, USER_ID),
    [state.roster]
  );

  const performPick = useCallback(
    (artistId: string, expectedUserId?: string) => {
      setState((prev) => {
        if (prev.draftPhase !== "drafting") return prev;
        const pickNum = prev.draftPicks.length + 1;
        if (pickNum > TOTAL_PICKS) return { ...prev, draftPhase: "complete" };

        const currentTeams = buildLeagueTeams(prev.userLabelName, prev.userDraftSlot);
        const activeTeam = getTeamForPick(pickNum, currentTeams);
        if (expectedUserId && activeTeam.user_id !== expectedUserId) return prev;

        if (prev.draftPicks.some((p) => p.artist_id === artistId)) return prev;

        const now = new Date().toISOString();
        const nextPicks = [
          ...prev.draftPicks,
          {
            league_id: LEAGUE_ID,
            pick_number: pickNum,
            round: getRoundForPick(pickNum),
            user_id: activeTeam.user_id,
            artist_id: artistId,
            picked_at: now,
          },
        ];
        const nextRoster = assignArtistToTeamRoster(
          prev.roster,
          activeTeam.user_id,
          artistId,
          now
        );
        const nextQueue = prev.draftQueue.filter((id) => id !== artistId);
        const nextPhase = nextPicks.length >= TOTAL_PICKS ? "complete" : "drafting";

        return {
          ...prev,
          draftPicks: nextPicks,
          roster: nextRoster,
          draftQueue: nextQueue,
          draftPhase: nextPhase,
        };
      });
    },
    []
  );

  const handleStepBotPick = useCallback(() => {
    if (state.draftPhase !== "drafting" || isDraftComplete) return;
    const team = getTeamForPick(currentPickNumber, teams);
    if (team.is_user) return;
    const draftedIds = new Set(state.draftPicks.map((p) => p.artist_id));
    const available = ARTISTS.filter((a) => !draftedIds.has(a.id));
    const choice = chooseCpuDraftPick(available, team.user_id, state.roster, currentPickNumber);
    if (choice) {
      performPick(choice.id, team.user_id);
    }
  }, [state.draftPhase, state.draftPicks, state.roster, isDraftComplete, currentPickNumber, teams, performPick]);

  // Automatic bot pick loop while drafting.
  useEffect(() => {
    if (
      state.draftPhase !== "drafting" ||
      isDraftComplete ||
      !state.botAutoPick ||
      !onClockTeam ||
      onClockTeam.is_user
    ) {
      return;
    }

    const timer = window.setTimeout(() => {
      handleStepBotPick();
    }, 340);

    return () => window.clearTimeout(timer);
  }, [
    state.draftPhase,
    state.draftPicks.length,
    state.botAutoPick,
    isDraftComplete,
    onClockTeam,
    handleStepBotPick,
  ]);

  const handleUserDraft = (artistId: string) => {
    const artist = ARTIST_MAP.get(artistId);
    if (!artist || !isUserTurn) return;
    performPick(artistId, USER_ID);
    showToast(`Signed ${artist.name} to ${state.userLabelName}`);
  };

  const handleStartDraft = () => {
    setState((prev) => ({
      ...prev,
      draftPhase: "drafting",
      draftPicks: [],
      roster: [],
      draftQueue: [],
      activeTab: "draft",
    }));
    showToast("9-round snake draft started!");
  };

  const handleRestartDraft = () => {
    setState((prev) => ({
      ...prev,
      draftPhase: "setup",
      draftPicks: [],
      roster: [],
      draftQueue: [],
    }));
    showToast("Draft board reset", "neutral");
  };

  const handleSkipToMyTurn = () => {
    setState((prev) => {
      if (prev.draftPhase !== "drafting") return prev;
      const currentTeams = buildLeagueTeams(prev.userLabelName, prev.userDraftSlot);
      const picks = [...prev.draftPicks];
      let roster = [...prev.roster];
      const draftedIds = new Set(picks.map((p) => p.artist_id));
      const now = new Date().toISOString();

      while (picks.length < TOTAL_PICKS) {
        const nextPickNum = picks.length + 1;
        const activeTeam = getTeamForPick(nextPickNum, currentTeams);
        if (activeTeam.is_user) break;
        const available = ARTISTS.filter((a) => !draftedIds.has(a.id));
        const choice = chooseCpuDraftPick(available, activeTeam.user_id, roster, nextPickNum);
        if (!choice) break;
        draftedIds.add(choice.id);
        picks.push({
          league_id: LEAGUE_ID,
          pick_number: nextPickNum,
          round: getRoundForPick(nextPickNum),
          user_id: activeTeam.user_id,
          artist_id: choice.id,
          picked_at: now,
        });
        roster = assignArtistToTeamRoster(roster, activeTeam.user_id, choice.id, now);
      }

      return {
        ...prev,
        draftPicks: picks,
        roster,
        draftQueue: prev.draftQueue.filter((id) => !draftedIds.has(id)),
        draftPhase: picks.length >= TOTAL_PICKS ? "complete" : "drafting",
      };
    });
  };

  const handleAutoFinishDraft = () => {
    setState((prev) => {
      const currentTeams = buildLeagueTeams(prev.userLabelName, prev.userDraftSlot);
      const basePicks = prev.draftPhase === "setup" ? [] : prev.draftPicks;
      const baseRoster = prev.draftPhase === "setup" ? [] : prev.roster;
      const startPick = basePicks.length + 1;

      const sim = simulateRemainingDraft(
        basePicks,
        baseRoster,
        currentTeams,
        startPick,
        prev.draftQueue
      );
      return {
        ...prev,
        draftPhase: "complete",
        draftPicks: sim.picks,
        roster: sim.roster,
        draftQueue: [],
      };
    });
    showToast("Full 8-team draft completed!");
  };

  const handleToggleQueue = (artistId: string) => {
    const artist = ARTIST_MAP.get(artistId);
    setState((prev) => {
      const exists = prev.draftQueue.includes(artistId);
      const nextQueue = exists
        ? prev.draftQueue.filter((id) => id !== artistId)
        : [...prev.draftQueue, artistId];
      if (artist) {
        showToast(
          exists ? `Removed ${artist.name} from queue` : `Added ${artist.name} to queue`,
          "neutral"
        );
      }
      return { ...prev, draftQueue: nextQueue };
    });
  };

  const handleMoveQueueItem = (artistId: string, dir: "up" | "down") => {
    setState((prev) => {
      const idx = prev.draftQueue.indexOf(artistId);
      if (idx === -1) return prev;
      const target = dir === "up" ? idx - 1 : idx + 1;
      if (target < 0 || target >= prev.draftQueue.length) return prev;
      const next = [...prev.draftQueue];
      [next[idx], next[target]] = [next[target], next[idx]];
      return { ...prev, draftQueue: next };
    });
  };

  const handleSwapSlots = (fromSlot: SlotDefinition, toSlot: SlotDefinition) => {
    setState((prev) => ({
      ...prev,
      roster: executeRosterSwap(prev.roster, USER_ID, fromSlot, toSlot),
    }));
    showToast(`Swapped ${fromSlot.label} ↔ ${toSlot.label}`);
  };

  const handleOptimizeLineup = () => {
    setState((prev) => ({
      ...prev,
      roster: optimizeTeamLineup(prev.roster, USER_ID),
    }));
    showToast("Lineup optimized for max v2.1 points!");
  };

  const handleTabChange = (tab: NavTab) => {
    setState((prev) => ({ ...prev, activeTab: tab }));
  };

  const handleResetApp = () => {
    setState(createDefaultState());
    setSelectedArtistId(null);
    showToast("Local sandbox data reset", "neutral");
  };

  const selectedArtist = selectedArtistId ? ARTIST_MAP.get(selectedArtistId) ?? null : null;

  return (
    <div className="flex min-h-screen bg-[#09090c] text-zinc-100">
      <Sidebar
        activeTab={state.activeTab}
        onTabChange={handleTabChange}
        userLabelName={state.userLabelName}
        onRenameLabel={(name) => {
          setState((prev) => ({ ...prev, userLabelName: name }));
          showToast(`Label renamed to ${name}`);
        }}
        draftPhase={state.draftPhase}
        draftPickCount={state.draftPicks.length}
        isUserTurn={isUserTurn}
        userRosterCount={userRosterCount}
        userStarterScore={userSummary.total}
        userUnknownStarters={userSummary.unknownCount}
        onResetApp={handleResetApp}
      />

      <main className="min-w-0 flex-1 overflow-y-auto px-6 py-7 lg:px-10">
        <div className="mx-auto max-w-[1280px]">
          {state.activeTab === "players" && (
            <PlayersView
              ownerByArtistId={ownerByArtistId}
              onSelectArtist={setSelectedArtistId}
              hasDrafted={state.roster.length > 0}
            />
          )}

          {state.activeTab === "draft" && (
            <DraftView
              teams={teams}
              userDraftSlot={state.userDraftSlot}
              onChangeDraftSlot={(slot) => setState((prev) => ({ ...prev, userDraftSlot: slot }))}
              draftPhase={state.draftPhase}
              draftPicks={state.draftPicks}
              roster={state.roster}
              draftQueue={state.draftQueue}
              botAutoPick={state.botAutoPick}
              onToggleBotAutoPick={() =>
                setState((prev) => ({ ...prev, botAutoPick: !prev.botAutoPick }))
              }
              onStartDraft={handleStartDraft}
              onRestartDraft={handleRestartDraft}
              onDraftArtist={handleUserDraft}
              onStepBotPick={handleStepBotPick}
              onSkipToMyTurn={handleSkipToMyTurn}
              onAutoFinishDraft={handleAutoFinishDraft}
              onToggleQueue={handleToggleQueue}
              onMoveQueueItem={handleMoveQueueItem}
              onSelectArtist={setSelectedArtistId}
              onGoToRoster={() => handleTabChange("roster")}
              onGoToMatchup={() => handleTabChange("matchup")}
            />
          )}

          {state.activeTab === "roster" && (
            <RosterView
              userLabelName={state.userLabelName}
              roster={state.roster}
              onSwapSlots={handleSwapSlots}
              onOptimizeLineup={handleOptimizeLineup}
              onSelectArtist={setSelectedArtistId}
              onGoToDraft={() => handleTabChange("draft")}
              onQuickSimDraft={() => {
                handleAutoFinishDraft();
                handleTabChange("roster");
              }}
              onGoToMatchup={() => handleTabChange("matchup")}
            />
          )}

          {state.activeTab === "matchup" && (
            <MatchupView
              teams={teams}
              roster={state.roster}
              selectedOpponentId={state.selectedOpponentId}
              onSelectOpponent={(id) =>
                setState((prev) => ({ ...prev, selectedOpponentId: id }))
              }
              onSelectArtist={setSelectedArtistId}
              onGoToDraft={() => handleTabChange("draft")}
              onQuickSimDraft={() => {
                handleAutoFinishDraft();
                handleTabChange("matchup");
              }}
            />
          )}
        </div>
      </main>

      {/* Global Artist Breakdown Drawer */}
      <ArtistDrawer
        artist={selectedArtist}
        onClose={() => setSelectedArtistId(null)}
        owner={selectedArtist ? ownerByArtistId.get(selectedArtist.id) ?? null : null}
        isDrafting={state.draftPhase === "drafting" && !isDraftComplete}
        isUserTurn={isUserTurn}
        isDrafted={selectedArtist ? ownerByArtistId.has(selectedArtist.id) : false}
        isQueued={selectedArtist ? state.draftQueue.includes(selectedArtist.id) : false}
        onDraft={handleUserDraft}
        onToggleQueue={handleToggleQueue}
      />

      {/* Toast Notification */}
      {toast && (
        <div
          key={toast.id}
          className={`animate-fade-in-up fixed bottom-5 right-5 z-50 flex items-center gap-2 rounded-xl border px-4 py-2.5 text-sm font-medium shadow-2xl backdrop-blur-md ${
            toast.tone === "emerald"
              ? "border-emerald-500/35 bg-[#0f1d18]/95 text-emerald-200"
              : "border-white/15 bg-[#15151c]/95 text-zinc-200"
          }`}
        >
          {toast.tone === "emerald" ? (
            <CheckCircle2 className="h-4 w-4 text-emerald-400" />
          ) : (
            <Info className="h-4 w-4 text-zinc-400" />
          )}
          <span>{toast.text}</span>
        </div>
      )}
    </div>
  );
}
