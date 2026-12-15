/**
 * V3.86 — game initialization, split into yielded phases.
 *
 * Before: initializeGame ran synchronously inside App's first render,
 * before any React entry screen could paint — on a weak phone the
 * whole load+offline-simulation+hydrate froze the first screen and
 * its refresh button. Now main.tsx paints the kingdom entry screen
 * first, then runs these phases one task at a time, yielding to the
 * screen between each so it stays alive and honest progress can move:
 *   1. read the persisted save (integrity-checked)
 *   2. genesis for a new kingdom, or offline progress for a saved one
 *   3. hydrate into the live GameState
 * The synchronous initializeGame() remains for non-boot mounts and
 * runs the exact same steps with no yields — same result either way.
 */
import {
  appendSaveTamperNotice,
  createFreshGameState,
  hydrateGameState,
} from './gameState';
import { loadPersistedSaveWithStatus } from './save';
import type { AwayReportData, GameState, PersistedSaveData } from './types';
import { yieldToScreen } from '../components/bootMilestone';

export { yieldToScreen };

export interface InitializedGame {
  initialState: GameState;
  initialAwayReport: AwayReportData | null;
  /** V3.93: stored save awaiting the trusted-time absence gate. */
  pendingAbsenceSave: PersistedSaveData | null;
  /** Whether a kingdom already existed on this device. */
  hadSave: boolean;
}

type Loaded = ReturnType<typeof loadPersistedSaveWithStatus>;

function genesis(loaded: Loaded): InitializedGame {
  // S7: first launch is a real new game — roll the genesis endowment.
  // Complaints FIX 4: the learning flag is ON for live kingdoms.
  const freshNow = Date.now();
  // V3.275: story missions ON too (sixth argument) — without it
  // the mission engine never ran for a real player.
  const fresh = createFreshGameState(
    freshNow, freshNow, undefined, true, undefined, true
  );
  return {
    // A hand-edited save was rejected and quarantined by the loader —
    // the fresh kingdom carries the plain-language notice.
    initialState: loaded.tampered ? appendSaveTamperNotice(fresh) : fresh,
    initialAwayReport: null,
    pendingAbsenceSave: null,
    hadSave: false,
  };
}

export function initializeGame(): InitializedGame {
  const loaded = loadPersistedSaveWithStatus();
  if (!loaded.save) return genesis(loaded);
  // V3.93: never settle an absence from the device clock at boot.
  // Hydrate exactly as stored; App's trusted-time gate settles it
  // once an external clock sample exists, or declares it untrusted.
  return {
    initialState: hydrateGameState(loaded.save),
    initialAwayReport: null,
    pendingAbsenceSave: loaded.save,
    hadSave: true,
  };
}

export async function initializeGamePhased(
  onPhase?: (phase: 'save-read' | 'save') => void,
): Promise<InitializedGame> {
  // Phase 1: read + integrity-check the save, then let the screen breathe.
  await yieldToScreen();
  const loaded = loadPersistedSaveWithStatus();
  onPhase?.('save-read');
  // Phase 2: genesis or offline progress as its own task.
  await yieldToScreen();
  if (!loaded.save) {
    const fresh = genesis(loaded);
    onPhase?.('save');
    await yieldToScreen();
    return fresh;
  }
  // V3.93 absence gate: no device-clock settlement at boot (above).
  await yieldToScreen();
  const initialState = hydrateGameState(loaded.save);
  onPhase?.('save');
  await yieldToScreen();
  return {
    initialState, initialAwayReport: null,
    pendingAbsenceSave: loaded.save, hadSave: true,
  };
}
