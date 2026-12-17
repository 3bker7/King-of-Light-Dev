/**
 * Shadow Kingdoms — Element 2: the headless engine runner.
 *
 * A runner is a scheduler + queue, not a second engine: each shadow's
 * monthly rollup runs through the SAME drive path the batteries
 * proved (persona dispatches via gameReducer → serialize →
 * simulateOfflineProgress(+1 month) → hydrate), so payroll, upkeep,
 * prices (B22), births, deaths and inheritance are computed by the
 * identical monthly code path a player's kingdom uses. The runner
 * holds no authority the engine doesn't — it calls the same reducers
 * a human king's inputs call; there is no shadow-only mutation path.
 *
 * Economic fidelity is never degraded for performance: only Element
 * 6's animation density may be sampled. A shadow that errors
 * mid-rollup is quarantined — its month is re-run from the pre-month
 * snapshot rather than half-applied.
 *
 * Reputation: the live game drifts reputation daily inside the tick
 * (people.ts). At monthly fidelity the runner applies the same
 * formula once per month — drift toward satisfaction
 * (REPUTATION_DRIFT_FACTOR, school ×1.5 on gains) plus the citizens'
 * standing pull (computeKingdomStanding, INFLUENCE_REPUTATION_PULL).
 * Same law, monthly cadence, declared here rather than hidden.
 */
import { gameReducer, hydrateGameState } from '../gameState';
import { serializeGameState, simulateOfflineProgress } from '../save';
import { createSeededRng, hashSeedString } from '../rng';
import {
  REPUTATION_DRIFT_FACTOR,
  SCHOOL_REPUTATION_MULTIPLIER,
} from '../constants';
import {
  computeKingdomStanding,
  hasThemeBuilt,
  INFLUENCE_REPUTATION_PULL,
} from '../people';
import { SHADOW_MONTH_MS } from './shadowConfig';
import { validateDecision, type KingPolicy } from './shadowSeam';
import type {
  KingDecision,
  ShadowKingdomRecord,
} from './shadowTypes';
import type { GameState } from '../types';

export interface MonthStepResult {
  ok: boolean;
  quarantined: boolean;
  decisionsEmitted: number;
  decisionsAccepted: number;
  decisionsDropped: number;
  /** Accepted bourse trades this month (Element 4 volume mirror). */
  trades: Array<{ resource: string; side: 'buy' | 'sell'; qty: number }>;
}

/** Cheap outcome fingerprint — decides the log's `accepted` flag the
 *  same way the recorder does (by outcome, never by reference). */
function fingerprint(s: GameState): string {
  let themes = 0;
  let owned = 0;
  for (const c of s.cubes) {
    if (c.themeId) themes++;
    if (c.secondThemeId) themes++;
    if (c.owner === 'player') owned++;
  }
  const w = s.warehouse as unknown as Record<string, number>;
  let stock = 0;
  for (const k of Object.keys(w)) stock += typeof w[k] === 'number' ? (w[k] as number) : 0;
  return [
    s.gold, s.population, themes, owned, stock,
    s.taxPolicy?.mode, s.taxPolicy?.percent, s.minimumWageGold,
  ].join('|');
}

/** Apply a policy's decisions through the reducer, validating each
 *  first (invalid → dropped + logged, never clamped). */
export function applyDecisions(
  rec: ShadowKingdomRecord,
  decisions: KingDecision[],
  month: number
): { state: GameState; accepted: number; dropped: number; trades: MonthStepResult['trades'] } {
  let state = rec.state;
  let accepted = 0;
  let dropped = 0;
  const trades: MonthStepResult['trades'] = [];
  for (const decision of decisions) {
    const ok = validateDecision(decision, state);
    rec.decisionSeq += 1;
    if (!ok) {
      dropped++;
      rec.decisionLog.push({
        v: 1, runId: rec.uid, persona: rec.personaId, month,
        seq: rec.decisionSeq, actionType: decision.action.type,
        reason: decision.reason, accepted: false,
      });
      continue;
    }
    const before = fingerprint(state);
    state = gameReducer(state, decision.action);
    const wasAccepted = fingerprint(state) !== before;
    if (wasAccepted) {
      accepted++;
      if (decision.action.type === 'TRADE_RESOURCE' && typeof decision.action.quantity === 'number') {
        trades.push({
          resource: decision.action.resource,
          side: decision.action.side,
          qty: decision.action.quantity,
        });
      }
    }
    rec.decisionLog.push({
      v: 1, runId: rec.uid, persona: rec.personaId, month,
      seq: rec.decisionSeq, actionType: decision.action.type,
      reason: decision.reason, accepted: wasAccepted,
    });
  }
  return { state, accepted, dropped, trades };
}

/** The people.ts reputation rule at monthly cadence (see header). */
export function driftReputationMonthly(state: GameState): GameState {
  const school = hasThemeBuilt(state.cubes, 'school');
  const delta = state.satisfaction - state.reputation;
  const factor =
    delta > 0 && school
      ? REPUTATION_DRIFT_FACTOR * SCHOOL_REPUTATION_MULTIPLIER
      : REPUTATION_DRIFT_FACTOR;
  let rep = Math.max(0, Math.min(100, state.reputation + delta * factor));
  const standing = computeKingdomStanding(state.citizens, state.cubes, state.totalMonths);
  if (standing !== null) {
    rep = Math.max(0, Math.min(100, rep + (standing - rep) * INFLUENCE_REPUTATION_PULL));
  }
  return rep === state.reputation ? state : { ...state, reputation: rep };
}

function runOneMonth(rec: ShadowKingdomRecord, worldSeed: number, policy: KingPolicy): MonthStepResult {
  const month = rec.state.totalMonths + 1;
  const rng = createSeededRng(
    hashSeedString(`shadow-decide:${worldSeed}:${rec.uid}:${month}`)
  );
  const decisions = policy.decide({ state: rec.state, month, rng });
  const applied = applyDecisions(rec, decisions, month);
  let next = applied.state;
  const persisted = serializeGameState(next, rec.nowMs);
  const { restored } = simulateOfflineProgress(
    persisted,
    rec.nowMs + SHADOW_MONTH_MS,
    { legacySimulation: true, absenceShield: false }
  );
  next = hydrateGameState(restored);
  next = driftReputationMonthly(next);
  rec.state = next;
  rec.nowMs += SHADOW_MONTH_MS;
  rec.monthsRun += 1;
  rec.peakPopulation = Math.max(rec.peakPopulation, next.population);
  return {
    ok: true,
    quarantined: false,
    decisionsEmitted: decisions.length,
    decisionsAccepted: applied.accepted,
    decisionsDropped: applied.dropped,
    trades: applied.trades,
  };
}

/**
 * Step one shadow by one month, with quarantine: on any error the
 * pre-month snapshot is restored and the month re-run once; if the
 * re-run also fails, the shadow stays at its pre-month state (never
 * half-applied) and the failure is reported, not swallowed.
 */
export function stepShadowMonth(
  rec: ShadowKingdomRecord,
  worldSeed: number,
  policy: KingPolicy
): MonthStepResult {
  const snapshotState = rec.state;
  const snapshotNow = rec.nowMs;
  const snapshotMonths = rec.monthsRun;
  const snapshotLogLength = rec.decisionLog.length;
  const snapshotSeq = rec.decisionSeq;
  try {
    return runOneMonth(rec, worldSeed, policy);
  } catch {
    rec.state = snapshotState;
    rec.nowMs = snapshotNow;
    rec.monthsRun = snapshotMonths;
    rec.decisionLog.length = snapshotLogLength;
    rec.decisionSeq = snapshotSeq;
    try {
      const retry = runOneMonth(rec, worldSeed, policy);
      rec.quarantinedMonth = rec.state.totalMonths;
      return { ...retry, quarantined: true };
    } catch {
      rec.state = snapshotState;
      rec.nowMs = snapshotNow;
      rec.monthsRun = snapshotMonths;
      rec.decisionLog.length = snapshotLogLength;
      rec.decisionSeq = snapshotSeq;
      rec.quarantinedMonth = snapshotState.totalMonths + 1;
      return {
        ok: false,
        quarantined: true,
        decisionsEmitted: 0,
        decisionsAccepted: 0,
        decisionsDropped: 0,
        trades: [],
      };
    }
  }
}
