import type { DraftPick, Roster } from "@shared/types";
import { CPU_TEAMS, DEFAULT_USER_LABEL, TOTAL_PICKS } from "./constants";

export type NavTab = "players" | "draft" | "roster" | "matchup";
export type DraftPhase = "setup" | "drafting" | "complete";

export interface AppState {
  version: number;
  activeTab: NavTab;
  userLabelName: string;
  userDraftSlot: number; // 1..8
  draftPhase: DraftPhase;
  draftPicks: DraftPick[];
  roster: Roster[];
  draftQueue: string[]; // ordered artist IDs
  selectedOpponentId: string;
  botAutoPick: boolean;
}

const STORAGE_KEY = "sounddraft_state_v1";
const STATE_VERSION = 1;

export function createDefaultState(): AppState {
  return {
    version: STATE_VERSION,
    activeTab: "players",
    userLabelName: DEFAULT_USER_LABEL,
    userDraftSlot: 3,
    draftPhase: "setup",
    draftPicks: [],
    roster: [],
    draftQueue: [],
    selectedOpponentId: CPU_TEAMS[0].user_id,
    botAutoPick: true,
  };
}

export function loadAppState(): AppState {
  try {
    const raw = window.localStorage.getItem(STORAGE_KEY);
    if (!raw) return createDefaultState();
    const parsed = JSON.parse(raw) as Partial<AppState>;
    if (parsed.version !== STATE_VERSION) return createDefaultState();

    const draftPicks = Array.isArray(parsed.draftPicks) ? parsed.draftPicks : [];
    const inferredPhase: DraftPhase =
      parsed.draftPhase === "complete" || draftPicks.length >= TOTAL_PICKS
        ? "complete"
        : parsed.draftPhase === "drafting"
          ? "drafting"
          : "setup";

    return {
      version: STATE_VERSION,
      activeTab:
        parsed.activeTab === "players" ||
        parsed.activeTab === "draft" ||
        parsed.activeTab === "roster" ||
        parsed.activeTab === "matchup"
          ? parsed.activeTab
          : "players",
      userLabelName:
        typeof parsed.userLabelName === "string" && parsed.userLabelName.trim()
          ? parsed.userLabelName
          : DEFAULT_USER_LABEL,
      userDraftSlot:
        typeof parsed.userDraftSlot === "number" && parsed.userDraftSlot >= 1 && parsed.userDraftSlot <= 8
          ? Math.floor(parsed.userDraftSlot)
          : 3,
      draftPhase: inferredPhase,
      draftPicks,
      roster: Array.isArray(parsed.roster) ? parsed.roster : [],
      draftQueue: Array.isArray(parsed.draftQueue) ? parsed.draftQueue : [],
      selectedOpponentId:
        typeof parsed.selectedOpponentId === "string" && CPU_TEAMS.some((t) => t.user_id === parsed.selectedOpponentId)
          ? parsed.selectedOpponentId
          : CPU_TEAMS[0].user_id,
      botAutoPick: typeof parsed.botAutoPick === "boolean" ? parsed.botAutoPick : true,
    };
  } catch {
    return createDefaultState();
  }
}

export function saveAppState(state: AppState): void {
  try {
    window.localStorage.setItem(STORAGE_KEY, JSON.stringify(state));
  } catch {
    // Ignore storage quota errors in restricted browsing contexts.
  }
}
