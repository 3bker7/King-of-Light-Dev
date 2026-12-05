/**
 * Shadow Kingdoms — Element 8: the Chain-5 seam.
 *
 * Two narrow contracts, frozen now so Chain 5 needs no redesign:
 *
 * 1. CITIZEN SEAM: shadow citizens are ordinary citizens of the same
 *    engine — when Chain 5 wires the local model live, their decisions
 *    flow through the same planted hooks (priors.ts:
 *    applyPriorEvidence) as the player's citizens, because there is
 *    only one citizen implementation. No shadow-specific model fork
 *    exists or may be added.
 *
 * 2. KING SEAM: the decide() interface below is the WHOLE contract.
 *    A future model-driven king policy (recorder-distilled bot, B56
 *    roadmap) replaces a persona behind this interface without
 *    touching Elements 0–7. This module ships the interface, the
 *    legality validator, and a stub registry — NO live model is wired
 *    here (MODEL_POLICY_ID is a reserved slot, deliberately empty).
 *
 * What does NOT change at Chain 5: placement, genesis parity, visa
 * constants, settlement order, conservation gates, privacy contract.
 * Intelligence upgrades; world law doesn't.
 */
import {
  MINIMUM_WAGE_DECREE_MAX,
  MINIMUM_WAGE_DECREE_MIN,
  TRADED_RESOURCES,
} from '../constants';
import type { GameAction } from '../gameState';
import type { GameState } from '../types';
import type { KingDecision } from './shadowTypes';

export interface KingPolicyContext {
  state: GameState;
  /** The game month being decided (1-based within the reign). */
  month: number;
  /** Seeded stream owned by this kingdom — the ONLY randomness a
   *  policy may consume (determinism gate, Element 9). */
  rng: () => number;
}

export interface KingPolicy {
  id: string;
  decide(ctx: KingPolicyContext): KingDecision[];
}

/** Reserved slot for the Chain-5 model policy. Registered by nobody
 *  in this build — the seam test asserts the slot stays empty so the
 *  "no live model wired" boundary is itself under test. */
export const MODEL_POLICY_ID = 'model';

const registry = new Map<string, KingPolicy>();

export function registerKingPolicy(policy: KingPolicy): void {
  registry.set(policy.id, policy);
}

export function getKingPolicy(id: string): KingPolicy | null {
  return registry.get(id) ?? null;
}

export function registeredPolicyIds(): string[] {
  return [...registry.keys()].sort();
}

/** The engine's own runtime list of bourse-traded resources — the
 *  single source of truth for what a TRADE_RESOURCE may name. */
const TRADED_RESOURCE_SET = new Set<string>(TRADED_RESOURCES);

/**
 * Legality validation (DESIGN Element 3, security lens): a policy —
 * persona today, learned model tomorrow — may only emit decisions a
 * human king could legally make from the same state. An invalid
 * decision is DROPPED and logged by the caller, never clamped into
 * validity silently (a clamped wage decree would be a decision the
 * king never made). The reducer remains the second line of defence:
 * it refuses what it cannot honour.
 */
export function validateDecision(decision: KingDecision, state: GameState): boolean {
  const a = decision?.action as GameAction | undefined;
  if (!a || typeof a.type !== 'string') return false;
  switch (a.type) {
    case 'SET_TAX_POLICY': {
      if (a.mode !== 'none' && a.mode !== 'grant' && a.mode !== 'take') return false;
      return Number.isFinite(a.percent) && a.percent >= 0 && a.percent <= 100;
    }
    case 'SET_MINIMUM_WAGE': {
      // Out-of-range decrees are dropped, NOT clamped (see header).
      return (
        Number.isFinite(a.amount) &&
        a.amount >= MINIMUM_WAGE_DECREE_MIN &&
        a.amount <= MINIMUM_WAGE_DECREE_MAX
      );
    }
    case 'PLACE_THEME': {
      const cube = state.cubes.find((c) => c.id === a.cubeId);
      if (!cube || cube.owner !== 'player') return false;
      if (cube.themeId || cube.secondThemeId) return false;
      return typeof a.themeId === 'string' && a.themeId.length > 0;
    }
    case 'BUY_CUBES_BULK': {
      if (!Array.isArray(a.cubeIds) || a.cubeIds.length === 0) return false;
      return a.cubeIds.every((id) => state.cubes.some((c) => c.id === id));
    }
    case 'BUY_MATERIALS': {
      if (!a.items || typeof a.items !== 'object') return false;
      const entries = Object.entries(a.items);
      if (entries.length === 0) return false;
      return entries.every(
        ([k, v]) => TRADED_RESOURCE_SET.has(k) && Number.isFinite(v as number) && (v as number) > 0
      );
    }
    case 'TRADE_RESOURCE': {
      if (!TRADED_RESOURCE_SET.has(a.resource)) return false;
      if (a.side !== 'buy' && a.side !== 'sell') return false;
      // quantity is a positive number, or the king's own 'max'.
      return a.quantity === 'max' || (Number.isFinite(a.quantity) && a.quantity > 0);
    }
    default:
      // Outside the king-policy vocabulary: a persona (or a future
      // model) gets no other powers through this seam.
      return false;
  }
}
