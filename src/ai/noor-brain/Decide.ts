// NoorBrain decision core — deterministic, pure, no language model in the
// simulation loop. The world offers actions; the citizen scores them by
// need urgency. Same inputs always give the same ranking (ties break by
// action id), so behaviour is testable and replayable after save/restore.

export type NeedKey = 'hunger' | 'thirst' | 'energy' | 'safety' | 'belonging';
export type Needs = Record<NeedKey, number>; // urgency 0..1, higher = worse

export interface CitizenState {
  id: number;
  money: number;
  needs: Needs;
  /** actionId -> consecutive impossible attempts; repeated impossibility
   *  must not loop forever. */
  impossible?: Record<string, number>;
}

export interface OfferedAction {
  id: string;
  /** how much each need this action relieves, 0..1 */
  satisfies: Partial<Needs>;
  cost: number;
  feasible: boolean;
}

export interface WorldSnapshot {
  tick: number;
  actions: OfferedAction[];
}

export interface ScoredAction {
  id: string;
  score: number;
  cost: number;
}

const NEED_KEYS: NeedKey[] = ['hunger', 'thirst', 'energy', 'safety', 'belonging'];
export const IMPOSSIBLE_LIMIT = 3;

const clamp01 = (v: number) => (Number.isFinite(v) ? Math.min(1, Math.max(0, v)) : 0);

/**
 * Score every offered action for this citizen. Pure: inputs are never
 * mutated. Actions the citizen cannot afford, that are infeasible, or
 * that already failed IMPOSSIBLE_LIMIT times are excluded, never scored.
 * Critical needs (urgency >= 0.8) dominate through a quadratic term.
 */
export function scoreActions(
  citizen: CitizenState,
  actions: readonly OfferedAction[],
): ScoredAction[] {
  const money = Number.isFinite(citizen.money) ? Math.max(0, citizen.money) : 0;
  const scored: ScoredAction[] = [];
  for (const a of actions) {
    const cost = Number.isFinite(a.cost) ? Math.max(0, a.cost) : Infinity;
    if (!a.feasible || cost > money) continue;
    if ((citizen.impossible?.[a.id] ?? 0) >= IMPOSSIBLE_LIMIT) continue;
    let score = 0;
    for (const k of NEED_KEYS) {
      const relief = clamp01(a.satisfies[k] ?? 0);
      if (relief === 0) continue;
      const urgency = clamp01(citizen.needs[k] ?? 0);
      score += relief * (urgency + (urgency >= 0.8 ? urgency * urgency : 0));
    }
    scored.push({ id: a.id, score, cost });
  }
  scored.sort((x, y) => y.score - x.score || (x.id < y.id ? -1 : x.id > y.id ? 1 : 0));
  return scored;
}

export interface Decision {
  citizenId: number;
  tick: number;
  actionId: string | null;
  score: number;
  reason: string;
}

/**
 * The single decision entry: decide(citizenState, worldSnapshot).
 * Returns idle (actionId null) when no offered action relieves a real
 * need — never invents work, never buys without money, never repeats
 * an impossible task past the limit. Deterministic and pure.
 */
export function decide(citizen: CitizenState, world: WorldSnapshot): Decision {
  const ranked = scoreActions(citizen, world.actions);
  const top = ranked[0];
  if (!top || top.score <= 0) {
    return {
      citizenId: citizen.id, tick: world.tick, actionId: null, score: 0,
      reason: 'no offered action relieves a current need',
    };
  }
  return {
    citizenId: citizen.id, tick: world.tick, actionId: top.id,
    score: top.score, reason: `highest need relief: ${top.id}`,
  };
}
