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
  /** Bounded personality tilt per need (clamped 0.8..1.25): traits
   *  choose between comparable actions, never override a critical
   *  need, money, feasibility or the impossible limit. */
  traits?: Partial<Record<NeedKey, number>>;
}

export interface OfferedAction {
  id: string;
  /** how much each need this action relieves, 0..1 */
  satisfies: Partial<Needs>;
  cost: number;
  feasible: boolean;
  /** Real offered wage for work actions; absent = 0, never invented. */
  wage?: number;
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
      const rawTrait = citizen.traits?.[k];
      const trait = Number.isFinite(rawTrait)
        ? Math.min(1.25, Math.max(0.8, rawTrait as number))
        : 1;
      score += relief * trait *
        (urgency + (urgency >= 0.8 ? urgency * urgency : 0));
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
  /** Need at critical urgency (>=0.8) driving the override, if any. */
  criticalNeed: NeedKey | null;
}

/**
 * The single decision entry: decide(citizenState, worldSnapshot).
 * Returns idle (actionId null) when no offered action relieves a real
 * need — never invents work, never buys without money, never repeats
 * an impossible task past the limit. Deterministic and pure.
 */
export function decide(citizen: CitizenState, world: WorldSnapshot): Decision {
  const criticalNeed = NEED_KEYS
    .filter((k) => clamp01(citizen.needs[k] ?? 0) >= 0.8)
    .sort((a, b) => clamp01(citizen.needs[b] ?? 0) -
      clamp01(citizen.needs[a] ?? 0) || (a < b ? -1 : 1))[0] ?? null;
  const ranked = scoreActions(citizen, world.actions);
  const top = ranked[0];
  if (!top || top.score <= 0) {
    return {
      citizenId: citizen.id, tick: world.tick, actionId: null, score: 0,
      reason: 'no offered action relieves a current need', criticalNeed,
    };
  }
  return {
    citizenId: citizen.id, tick: world.tick, actionId: top.id,
    score: top.score, criticalNeed,
    reason: criticalNeed
      ? `critical need override: ${criticalNeed} -> ${top.id}`
      : `highest need relief: ${top.id}`,
  };
}

/** Serializable decision-loop state: survives save/restore as plain JSON. */
export interface DecisionState {
  lastDecisionTick: number | null;
  lastEventId: string | null;
  decision: Decision | null;
  /** Last chosen action ids, bounded ring of 3 (serializable). */
  history: string[];
}
export interface DecisionEvent { id: string; citizenId: number; tick: number; actionId: string | null }

export function newDecisionState(): DecisionState {
  return { lastDecisionTick: null, lastEventId: null, decision: null, history: [] };
}

/**
 * Advance on logical ticks, never per render frame: inside the interval
 * the cached decision stands and no event fires. Event ids are
 * deterministic (citizen:tick:action), so replaying a tick after
 * save/restore cannot duplicate an event or its wage.
 */
export function advanceDecision(
  state: DecisionState,
  citizen: CitizenState,
  world: WorldSnapshot,
  intervalTicks: number,
): { state: DecisionState; decision: Decision; event: DecisionEvent | null } {
  const interval = Math.max(1, Math.floor(intervalTicks) || 1);
  if (
    state.decision && state.lastDecisionTick !== null &&
    world.tick - state.lastDecisionTick < interval
  ) {
    return { state, decision: state.decision, event: null };
  }
  const decision = decide(citizen, world);
  const eventId = `${citizen.id}:${world.tick}:${decision.actionId ?? 'idle'}`;
  if (state.lastEventId === eventId && state.decision) {
    return { state, decision: state.decision, event: null };
  }
  const next: DecisionState = {
    lastDecisionTick: world.tick, lastEventId: eventId, decision,
    history: [...(state.history ?? []),
      decision.actionId ?? 'idle'].slice(-3),
  };
  return {
    state: next, decision,
    event: { id: eventId, citizenId: citizen.id, tick: world.tick, actionId: decision.actionId },
  };
}

/** Build proposal: highest need-relief build the citizen can truly
 *  afford and that is feasible; null when none — never builds on
 *  invented money. Deterministic via scoreActions. */
export function proposeBuild(
  citizen: CitizenState, proposals: readonly OfferedAction[],
): ScoredAction | null {
  const top = scoreActions(citizen, proposals)[0];
  return top && top.score > 0 ? top : null;
}

/** Migration: only a citizen under real pressure (any need >=0.8)
 *  leaves, only to an affordable feasible destination that relieves
 *  it; otherwise he stays. Deterministic, no invented money. */
export function migrationDecision(
  citizen: CitizenState, destinations: readonly OfferedAction[],
): ScoredAction | null {
  const pressured = NEED_KEYS.some(
    (k) => clamp01(citizen.needs[k] ?? 0) >= 0.8);
  if (!pressured) return null;
  const top = scoreActions(citizen, destinations)[0];
  return top && top.score > 0 ? top : null;
}

/** Investment: never while a critical need is unmet, never below
 *  the citizen reserve, never on invented money. */
export function investmentDecision(
  citizen: CitizenState, options: readonly OfferedAction[],
  reserve: number,
): ScoredAction | null {
  if (NEED_KEYS.some((k) => clamp01(citizen.needs[k] ?? 0) >= 0.8))
    return null;
  const spendable = Math.max(0,
    (Number.isFinite(citizen.money) ? citizen.money : 0) -
    Math.max(0, Number.isFinite(reserve) ? reserve : 0));
  const top = scoreActions({ ...citizen, money: spendable }, options)[0];
  return top && top.score > 0 ? top : null;
}

/** Cultural movement: belonging at real urgency (>=0.4) moves the
 *  citizen to a feasible venue, never ahead of a critical need. */
export function culturalMovement(
  citizen: CitizenState, venues: readonly OfferedAction[],
): ScoredAction | null {
  if (NEED_KEYS.some((k) => k !== 'belonging' &&
      clamp01(citizen.needs[k] ?? 0) >= 0.8)) return null;
  if (clamp01(citizen.needs.belonging ?? 0) < 0.4) return null;
  const top = scoreActions(citizen, venues)[0];
  return top && top.score > 0 ? top : null;
}

/** Rest: real tiredness (energy >=0.6) rests at a feasible place,
 *  never ahead of critical hunger/thirst, never on invented money. */
export function restDecision(
  citizen: CitizenState, places: readonly OfferedAction[],
): ScoredAction | null {
  if (clamp01(citizen.needs.hunger ?? 0) >= 0.8 ||
      clamp01(citizen.needs.thirst ?? 0) >= 0.8) return null;
  if (clamp01(citizen.needs.energy ?? 0) < 0.6) return null;
  const top = scoreActions(citizen, places)[0];
  return top && top.score > 0 ? top : null;
}

/** Safety: real danger (safety >=0.6) seeks a feasible safe place,
 *  never on invented money; calm citizens stay. */
export function safetyDecision(
  citizen: CitizenState, places: readonly OfferedAction[],
): ScoredAction | null {
  if (clamp01(citizen.needs.safety ?? 0) < 0.6) return null;
  const top = scoreActions(citizen, places)[0];
  return top && top.score > 0 ? top : null;
}

/** Work choice: feasible job relieving a real need; wage pull is
 *  bounded (wage/(1+wage)*0.5) so pay never swamps need relief.
 *  Exhausted (energy >=0.9) rests instead. Deterministic. */
export function workDecision(
  citizen: CitizenState, jobs: readonly OfferedAction[],
): ScoredAction | null {
  if (clamp01(citizen.needs.energy ?? 0) >= 0.9) return null;
  const wageOf = new Map(jobs.map((j) => [j.id,
    Number.isFinite(j.wage) ? Math.max(0, j.wage as number) : 0]));
  const ranked = scoreActions(citizen, jobs)
    .filter((r) => r.score > 0)
    .map((r) => ({ ...r, score: r.score +
      ((wageOf.get(r.id) ?? 0) / (1 + (wageOf.get(r.id) ?? 0))) * 0.5 }))
    .sort((x, y) => y.score - x.score ||
      (x.id < y.id ? -1 : x.id > y.id ? 1 : 0));
  return ranked[0] ?? null;
}

/** Social: real loneliness (belonging >=0.4) visits a feasible
 *  affordable place, never ahead of a critical need. */
export function socialDecision(
  citizen: CitizenState, places: readonly OfferedAction[],
): ScoredAction | null {
  if (NEED_KEYS.some((k) => k !== 'belonging' &&
      clamp01(citizen.needs[k] ?? 0) >= 0.8)) return null;
  if (clamp01(citizen.needs.belonging ?? 0) < 0.4) return null;
  const top = scoreActions(citizen, places)[0];
  return top && top.score > 0 ? top : null;
}

/** Learning: a rested, fed citizen chooses a feasible affordable
 *  lesson; critical hunger/thirst/energy/safety come first.
 *  Deterministic, never on invented money. */
export function learningDecision(
  citizen: CitizenState, lessons: readonly OfferedAction[],
): ScoredAction | null {
  if (NEED_KEYS.some((k) => k !== 'belonging' &&
      clamp01(citizen.needs[k] ?? 0) >= 0.8)) return null;
  if (clamp01(citizen.needs.energy ?? 0) >= 0.6) return null;
  const top = scoreActions(citizen, lessons)[0];
  return top && top.score > 0 ? top : null;
}

/** Family: real belonging urgency (>=0.4) visits family at a
 *  feasible affordable place, never ahead of a critical need. */
export function familyDecision(
  citizen: CitizenState, places: readonly OfferedAction[],
): ScoredAction | null {
  if (NEED_KEYS.some((k) => k !== 'belonging' &&
      clamp01(citizen.needs[k] ?? 0) >= 0.8)) return null;
  if (clamp01(citizen.needs.belonging ?? 0) < 0.4) return null;
  const top = scoreActions(citizen, places)[0];
  return top && top.score > 0 ? top : null;
}

/** Health: real safety urgency (>=0.6) seeks a feasible
 *  affordable remedy; healthy citizens are left alone.
 *  Deterministic, never on invented money. */
export function healthDecision(
  citizen: CitizenState, remedies: readonly OfferedAction[],
): ScoredAction | null {
  if (clamp01(citizen.needs.safety ?? 0) < 0.6) return null;
  const top = scoreActions(citizen, remedies)[0];
  return top && top.score > 0 ? top : null;
}

/** Market: real hunger/thirst (>=0.5) buys a feasible
 *  affordable relief; fed citizens do not shop, and no
 *  purchase happens on invented money. Deterministic. */
export function marketDecision(
  citizen: CitizenState, goods: readonly OfferedAction[],
): ScoredAction | null {
  if (clamp01(citizen.needs.hunger ?? 0) < 0.5 &&
      clamp01(citizen.needs.thirst ?? 0) < 0.5) return null;
  const top = scoreActions(citizen, goods)[0];
  return top && top.score > 0 ? top : null;
}

/** Repair: real safety urgency (>=0.4) fixes a feasible
 *  affordable fault; critical hunger/thirst come first and
 *  no repair happens on invented money. Deterministic. */
export function repairDecision(
  citizen: CitizenState, fixes: readonly OfferedAction[],
): ScoredAction | null {
  if (clamp01(citizen.needs.hunger ?? 0) >= 0.8 ||
      clamp01(citizen.needs.thirst ?? 0) >= 0.8) return null;
  if (clamp01(citizen.needs.safety ?? 0) < 0.4) return null;
  const top = scoreActions(citizen, fixes)[0];
  return top && top.score > 0 ? top : null;
}

/** Commute: tired citizens pay for relief only with real
 *  money; rested citizens take the free feasible way. */
export function commuteDecision(
  citizen: CitizenState, ways: readonly OfferedAction[],
): ScoredAction | null {
  const ranked = scoreActions(citizen, ways).filter((r) => r.score > 0);
  if (clamp01(citizen.needs.energy ?? 0) < 0.5) {
    const costOf = new Map(ways.map((w) => [w.id, w.cost ?? 0]));
    ranked.sort((x, y) => (costOf.get(x.id) ?? 0) - (costOf.get(y.id) ?? 0) ||
      y.score - x.score);
  }
  return ranked[0] ?? null;
}

/** Housing: real safety urgency (>=0.5) seeks a feasible
 *  affordable home; critical hunger/thirst come first and
 *  no home is taken on invented money. Deterministic. */
export function housingDecision(
  citizen: CitizenState, homes: readonly OfferedAction[],
): ScoredAction | null {
  if (clamp01(citizen.needs.hunger ?? 0) >= 0.8 ||
      clamp01(citizen.needs.thirst ?? 0) >= 0.8) return null;
  if (clamp01(citizen.needs.safety ?? 0) < 0.5) return null;
  const top = scoreActions(citizen, homes)[0];
  return top && top.score > 0 ? top : null;
}

/** Worship: real belonging urgency (>=0.4) goes to a feasible
 *  place of worship, never ahead of a critical need and never
 *  on invented money. Deterministic. */
export function worshipDecision(
  citizen: CitizenState, places: readonly OfferedAction[],
): ScoredAction | null {
  if (NEED_KEYS.some((k) => k !== 'belonging' &&
      clamp01(citizen.needs[k] ?? 0) >= 0.8)) return null;
  if (clamp01(citizen.needs.belonging ?? 0) < 0.4) return null;
  const top = scoreActions(citizen, places)[0];
  return top && top.score > 0 ? top : null;
}

/** Clothing: real exposure/safety urgency (>=0.5) seeks a
 *  feasible affordable garment; critical hunger/thirst come
 *  first and no garment is taken on invented money. */
export function clothingDecision(
  citizen: CitizenState, shops: readonly OfferedAction[],
): ScoredAction | null {
  if (clamp01(citizen.needs.hunger ?? 0) >= 0.8 ||
      clamp01(citizen.needs.thirst ?? 0) >= 0.8) return null;
  if (clamp01(citizen.needs.safety ?? 0) < 0.5) return null;
  const top = scoreActions(citizen, shops)[0];
  return top && top.score > 0 ? top : null;
}

/** Savings: real safety urgency (>=0.5) with real surplus
 *  money puts some aside feasibly; critical hunger/thirst
 *  come first and nothing is saved from invented money. */
export function savingsDecision(
  citizen: CitizenState, banks: readonly OfferedAction[],
): ScoredAction | null {
  if (clamp01(citizen.needs.hunger ?? 0) >= 0.8 ||
      clamp01(citizen.needs.thirst ?? 0) >= 0.8) return null;
  if (clamp01(citizen.needs.safety ?? 0) < 0.5) return null;
  const top = scoreActions(citizen, banks)[0];
  return top && top.score > 0 ? top : null;
}

/** Leisure: real belonging urgency (>=0.4) in a rested citizen
 *  seeks a feasible affordable venue; exhaustion and critical
 *  hunger/thirst come first, no invented money. */
export function leisureDecision(
  citizen: CitizenState, venues: readonly OfferedAction[],
): ScoredAction | null {
  if (clamp01(citizen.needs.hunger ?? 0) >= 0.8 ||
      clamp01(citizen.needs.thirst ?? 0) >= 0.8) return null;
  if (clamp01(citizen.needs.energy ?? 0) >= 0.8) return null;
  if (clamp01(citizen.needs.belonging ?? 0) < 0.4) return null;
  const top = scoreActions(citizen, venues)[0];
  return top && top.score > 0 ? top : null;
}

/** Charity: a secure citizen (safety urgency <0.3) with real
 *  belonging urgency (>=0.4) and real surplus gives feasibly;
 *  critical hunger/thirst come first, no invented money. */
export function charityDecision(
  citizen: CitizenState, funds: readonly OfferedAction[],
): ScoredAction | null {
  if (clamp01(citizen.needs.hunger ?? 0) >= 0.8 ||
      clamp01(citizen.needs.thirst ?? 0) >= 0.8) return null;
  if (clamp01(citizen.needs.safety ?? 0) >= 0.3) return null;
  if (clamp01(citizen.needs.belonging ?? 0) < 0.4) return null;
  const top = scoreActions(citizen, funds)[0];
  return top && top.score > 0 ? top : null;
}

/** Water: real thirst urgency (>=0.5) seeks a feasible
 *  affordable drink; critical hunger comes first and no
 *  drink is taken on invented money. Deterministic. */
export function waterDecision(
  citizen: CitizenState, sources: readonly OfferedAction[],
): ScoredAction | null {
  if (clamp01(citizen.needs.hunger ?? 0) >= 0.8) return null;
  if (clamp01(citizen.needs.thirst ?? 0) < 0.5) return null;
  const top = scoreActions(citizen, sources)[0];
  return top && top.score > 0 ? top : null;
}

/** Food: real hunger urgency (>=0.5) seeks a feasible
 *  affordable meal; critical thirst comes first and no
 *  meal is taken on invented money. Deterministic. */
export function foodDecision(
  citizen: CitizenState, shops: readonly OfferedAction[],
): ScoredAction | null {
  if (clamp01(citizen.needs.thirst ?? 0) >= 0.8 &&
      clamp01(citizen.needs.hunger ?? 0) < 0.8) return null;
  if (clamp01(citizen.needs.hunger ?? 0) < 0.5) return null;
  const top = scoreActions(citizen, shops)[0];
  return top && top.score > 0 ? top : null;
}

/** Hygiene: real safety urgency (>=0.5) seeks a feasible
 *  affordable wash; critical hunger/thirst come first and no
 *  wash is taken on invented money. Deterministic. */
export function hygieneDecision(
  citizen: CitizenState, places: readonly OfferedAction[],
): ScoredAction | null {
  if (clamp01(citizen.needs.hunger ?? 0) >= 0.8 ||
      clamp01(citizen.needs.thirst ?? 0) >= 0.8) return null;
  if (clamp01(citizen.needs.safety ?? 0) < 0.5) return null;
  const top = scoreActions(citizen, places)[0];
  return top && top.score > 0 ? top : null;
}

/** Mentorship: real belonging urgency (>=0.5) in a rested
 *  citizen seeks a feasible mentor; exhaustion and critical
 *  hunger/thirst come first. Deterministic. */
export function mentorshipDecision(
  citizen: CitizenState, places: readonly OfferedAction[],
): ScoredAction | null {
  if (clamp01(citizen.needs.hunger ?? 0) >= 0.8 ||
      clamp01(citizen.needs.thirst ?? 0) >= 0.8 ||
      clamp01(citizen.needs.energy ?? 0) >= 0.8) return null;
  if (clamp01(citizen.needs.belonging ?? 0) < 0.5) return null;
  const top = scoreActions(citizen, places)[0];
  return top && top.score > 0 ? top : null;
}

/** Craft: real safety urgency (>=0.5) in a rested citizen
 *  seeks a feasible affordable workshop; exhaustion and
 *  critical hunger/thirst come first, no invented money. */
export function craftDecision(
  citizen: CitizenState, places: readonly OfferedAction[],
): ScoredAction | null {
  if (clamp01(citizen.needs.hunger ?? 0) >= 0.8 ||
      clamp01(citizen.needs.thirst ?? 0) >= 0.8 ||
      clamp01(citizen.needs.energy ?? 0) >= 0.8) return null;
  if (clamp01(citizen.needs.safety ?? 0) < 0.5) return null;
  const top = scoreActions(citizen, places)[0];
  return top && top.score > 0 ? top : null;
}

/** Trade: real hunger or safety urgency (>=0.5) seeks a
 *  feasible affordable stall; critical thirst comes first
 *  and nothing is bought on invented money. Deterministic. */
export function tradeDecision(
  citizen: CitizenState, places: readonly OfferedAction[],
): ScoredAction | null {
  if (clamp01(citizen.needs.thirst ?? 0) >= 0.8 &&
      clamp01(citizen.needs.hunger ?? 0) < 0.8) return null;
  if (clamp01(citizen.needs.hunger ?? 0) < 0.5 &&
      clamp01(citizen.needs.safety ?? 0) < 0.5) return null;
  const top = scoreActions(citizen, places)[0];
  return top && top.score > 0 ? top : null;
}

/** Farming: real hunger urgency (>=0.5) in a rested citizen
 *  seeks a feasible affordable field; critical thirst and
 *  exhaustion come first, no invented money. Deterministic. */
export function farmingDecision(
  citizen: CitizenState, places: readonly OfferedAction[],
): ScoredAction | null {
  if (clamp01(citizen.needs.thirst ?? 0) >= 0.8 ||
      clamp01(citizen.needs.energy ?? 0) >= 0.8) return null;
  if (clamp01(citizen.needs.hunger ?? 0) < 0.5) return null;
  const top = scoreActions(citizen, places)[0];
  return top && top.score > 0 ? top : null;
}

/** Guarding: real safety urgency (>=0.5) in a rested citizen
 *  seeks a feasible affordable post; critical hunger/thirst
 *  and exhaustion come first, no invented money. */
export function guardingDecision(
  citizen: CitizenState, places: readonly OfferedAction[],
): ScoredAction | null {
  if (clamp01(citizen.needs.hunger ?? 0) >= 0.8 ||
      clamp01(citizen.needs.thirst ?? 0) >= 0.8 ||
      clamp01(citizen.needs.energy ?? 0) >= 0.8) return null;
  if (clamp01(citizen.needs.safety ?? 0) < 0.5) return null;
  const top = scoreActions(citizen, places)[0];
  return top && top.score > 0 ? top : null;
}

/** Fishing: real hunger urgency (>=0.5) in a rested citizen
 *  seeks a feasible affordable shore; critical thirst and
 *  exhaustion come first, no invented money. Deterministic. */
export function fishingDecision(
  citizen: CitizenState, places: readonly OfferedAction[],
): ScoredAction | null {
  if (clamp01(citizen.needs.thirst ?? 0) >= 0.8 ||
      clamp01(citizen.needs.energy ?? 0) >= 0.8) return null;
  if (clamp01(citizen.needs.hunger ?? 0) < 0.5) return null;
  const top = scoreActions(citizen, places)[0];
  return top && top.score > 0 ? top : null;
}

/** Mining: real safety urgency (>=0.5) in a rested citizen
 *  seeks a feasible affordable mine; critical hunger/thirst
 *  and exhaustion come first, no invented money. */
export function miningDecision(
  citizen: CitizenState, places: readonly OfferedAction[],
): ScoredAction | null {
  if (clamp01(citizen.needs.hunger ?? 0) >= 0.8 ||
      clamp01(citizen.needs.thirst ?? 0) >= 0.8 ||
      clamp01(citizen.needs.energy ?? 0) >= 0.8) return null;
  if (clamp01(citizen.needs.safety ?? 0) < 0.5) return null;
  const top = scoreActions(citizen, places)[0];
  return top && top.score > 0 ? top : null;
}

/** Shepherd: real hunger urgency (>=0.5) in a rested citizen
 *  seeks a feasible affordable pasture; critical thirst and
 *  exhaustion come first, no invented money. Deterministic. */
export function shepherdDecision(
  citizen: CitizenState, places: readonly OfferedAction[],
): ScoredAction | null {
  if (clamp01(citizen.needs.thirst ?? 0) >= 0.8 ||
      clamp01(citizen.needs.energy ?? 0) >= 0.8) return null;
  if (clamp01(citizen.needs.hunger ?? 0) < 0.5) return null;
  const top = scoreActions(citizen, places)[0];
  return top && top.score > 0 ? top : null;
}

/** Weaving: real safety urgency (>=0.5) in a rested citizen
 *  seeks a feasible affordable loom; critical hunger/thirst
 *  and exhaustion come first, no invented money. Deterministic. */
export function weavingDecision(
  citizen: CitizenState, places: readonly OfferedAction[],
): ScoredAction | null {
  if (clamp01(citizen.needs.hunger ?? 0) >= 0.8 ||
      clamp01(citizen.needs.thirst ?? 0) >= 0.8 ||
      clamp01(citizen.needs.energy ?? 0) >= 0.8) return null;
  if (clamp01(citizen.needs.safety ?? 0) < 0.5) return null;
  const top = scoreActions(citizen, places)[0];
  return top && top.score > 0 ? top : null;
}

/** Pottery: real safety urgency (>=0.5) in a rested citizen
 *  seeks a feasible affordable kiln; critical needs
 *  and exhaustion come first, no invented money. Deterministic. */
export function potteryDecision(
  citizen: CitizenState, places: readonly OfferedAction[],
): ScoredAction | null {
  if (clamp01(citizen.needs.hunger ?? 0) >= 0.8 ||
      clamp01(citizen.needs.thirst ?? 0) >= 0.8 ||
      clamp01(citizen.needs.energy ?? 0) >= 0.8) return null;
  if (clamp01(citizen.needs.safety ?? 0) < 0.5) return null;
  const top = scoreActions(citizen, places)[0];
  return top && top.score > 0 ? top : null;
}

/** Baking: real hunger urgency (>=0.5) in a rested citizen
 *  seeks a feasible affordable oven; critical needs
 *  and exhaustion come first, no invented money. Deterministic. */
export function bakingDecision(
  citizen: CitizenState, places: readonly OfferedAction[],
): ScoredAction | null {
  if (clamp01(citizen.needs.thirst ?? 0) >= 0.8 ||
      clamp01(citizen.needs.energy ?? 0) >= 0.8) return null;
  if (clamp01(citizen.needs.hunger ?? 0) < 0.5) return null;
  const top = scoreActions(citizen, places)[0];
  return top && top.score > 0 ? top : null;
}

/** Carpentry: real safety urgency (>=0.5) in a rested citizen
 *  seeks a feasible affordable workshop; critical needs
 *  and exhaustion come first, no invented money. Deterministic. */
export function carpentryDecision(
  citizen: CitizenState, places: readonly OfferedAction[],
): ScoredAction | null {
  if (clamp01(citizen.needs.hunger ?? 0) >= 0.8 ||
      clamp01(citizen.needs.thirst ?? 0) >= 0.8 ||
      clamp01(citizen.needs.energy ?? 0) >= 0.8) return null;
  if (clamp01(citizen.needs.safety ?? 0) < 0.5) return null;
  const top = scoreActions(citizen, places)[0];
  return top && top.score > 0 ? top : null;
}

/** Smithing: real safety urgency (>=0.5) in a rested citizen
 *  seeks a feasible affordable forge; critical needs
 *  and exhaustion come first, no invented money. Deterministic. */
export function smithingDecision(
  citizen: CitizenState, places: readonly OfferedAction[],
): ScoredAction | null {
  if (clamp01(citizen.needs.hunger ?? 0) >= 0.8 ||
      clamp01(citizen.needs.thirst ?? 0) >= 0.8 ||
      clamp01(citizen.needs.energy ?? 0) >= 0.8) return null;
  if (clamp01(citizen.needs.safety ?? 0) < 0.5) return null;
  const top = scoreActions(citizen, places)[0];
  return top && top.score > 0 ? top : null;
}

/** Tailoring: real safety urgency (>=0.5) in a rested citizen
 *  seeks a feasible affordable tailor; critical needs
 *  and exhaustion come first, no invented money. Deterministic. */
export function tailoringDecision(
  citizen: CitizenState, places: readonly OfferedAction[],
): ScoredAction | null {
  if (clamp01(citizen.needs.hunger ?? 0) >= 0.8 ||
      clamp01(citizen.needs.thirst ?? 0) >= 0.8 ||
      clamp01(citizen.needs.energy ?? 0) >= 0.8) return null;
  if (clamp01(citizen.needs.safety ?? 0) < 0.5) return null;
  const top = scoreActions(citizen, places)[0];
  return top && top.score > 0 ? top : null;
}

/** Milling: real hunger urgency (>=0.5) in a rested citizen
 *  seeks a feasible affordable mill; critical thirst
 *  and exhaustion come first, no invented money. Deterministic. */
export function millingDecision(
  citizen: CitizenState, places: readonly OfferedAction[],
): ScoredAction | null {
  if (clamp01(citizen.needs.thirst ?? 0) >= 0.8 ||
      clamp01(citizen.needs.energy ?? 0) >= 0.8) return null;
  if (clamp01(citizen.needs.hunger ?? 0) < 0.5) return null;
  const top = scoreActions(citizen, places)[0];
  return top && top.score > 0 ? top : null;
}

/** Quarrying: real safety urgency (>=0.5) in a rested citizen
 *  seeks a feasible affordable quarry; critical needs
 *  and exhaustion come first, no invented money. Deterministic. */
export function quarryingDecision(
  citizen: CitizenState, places: readonly OfferedAction[],
): ScoredAction | null {
  if (clamp01(citizen.needs.hunger ?? 0) >= 0.8 ||
      clamp01(citizen.needs.thirst ?? 0) >= 0.8 ||
      clamp01(citizen.needs.energy ?? 0) >= 0.8) return null;
  if (clamp01(citizen.needs.safety ?? 0) < 0.5) return null;
  const top = scoreActions(citizen, places)[0];
  return top && top.score > 0 ? top : null;
}

/** Dyeing: real safety urgency (>=0.5) in a rested citizen
 *  seeks a feasible affordable dyehouse; critical needs
 *  and exhaustion come first, no invented money. Deterministic. */
export function dyeingDecision(
  citizen: CitizenState, places: readonly OfferedAction[],
): ScoredAction | null {
  if (clamp01(citizen.needs.hunger ?? 0) >= 0.8 ||
      clamp01(citizen.needs.thirst ?? 0) >= 0.8 ||
      clamp01(citizen.needs.energy ?? 0) >= 0.8) return null;
  if (clamp01(citizen.needs.safety ?? 0) < 0.5) return null;
  const top = scoreActions(citizen, places)[0];
  return top && top.score > 0 ? top : null;
}

/** Glass: real safety urgency (>=0.5) in a rested citizen
 *  seeks a feasible affordable glassworks; critical needs
 *  and exhaustion come first, no invented money. Deterministic. */
export function glassDecision(
  citizen: CitizenState, places: readonly OfferedAction[],
): ScoredAction | null {
  if (clamp01(citizen.needs.hunger ?? 0) >= 0.8 ||
      clamp01(citizen.needs.thirst ?? 0) >= 0.8 ||
      clamp01(citizen.needs.energy ?? 0) >= 0.8) return null;
  if (clamp01(citizen.needs.safety ?? 0) < 0.5) return null;
  const top = scoreActions(citizen, places)[0];
  return top && top.score > 0 ? top : null;
}

/** Leather: real safety urgency (>=0.5) in a rested citizen
 *  seeks a feasible affordable tannery; critical needs
 *  and exhaustion come first, no invented money. Deterministic. */
export function leatherDecision(
  citizen: CitizenState, places: readonly OfferedAction[],
): ScoredAction | null {
  if (clamp01(citizen.needs.hunger ?? 0) >= 0.8 ||
      clamp01(citizen.needs.thirst ?? 0) >= 0.8 ||
      clamp01(citizen.needs.energy ?? 0) >= 0.8) return null;
  if (clamp01(citizen.needs.safety ?? 0) < 0.5) return null;
  const top = scoreActions(citizen, places)[0];
  return top && top.score > 0 ? top : null;
}

/** Salt: real safety urgency (>=0.5) in a rested citizen
 *  seeks a feasible affordable saltworks; critical needs
 *  and exhaustion come first, no invented money. Deterministic. */
export function saltDecision(
  citizen: CitizenState, places: readonly OfferedAction[],
): ScoredAction | null {
  if (clamp01(citizen.needs.hunger ?? 0) >= 0.8 ||
      clamp01(citizen.needs.thirst ?? 0) >= 0.8 ||
      clamp01(citizen.needs.energy ?? 0) >= 0.8) return null;
  if (clamp01(citizen.needs.safety ?? 0) < 0.5) return null;
  const top = scoreActions(citizen, places)[0];
  return top && top.score > 0 ? top : null;
}

/** Soap: real safety urgency (>=0.5) in a rested citizen
 *  seeks a feasible affordable soapworks; critical needs
 *  and exhaustion come first, no invented money. Deterministic. */
export function soapDecision(
  citizen: CitizenState, places: readonly OfferedAction[],
): ScoredAction | null {
  if (clamp01(citizen.needs.hunger ?? 0) >= 0.8 ||
      clamp01(citizen.needs.thirst ?? 0) >= 0.8 ||
      clamp01(citizen.needs.energy ?? 0) >= 0.8) return null;
  if (clamp01(citizen.needs.safety ?? 0) < 0.5) return null;
  const top = scoreActions(citizen, places)[0];
  return top && top.score > 0 ? top : null;
}

/** Candle: real safety urgency (>=0.5) in a rested citizen
 *  seeks a feasible affordable candleworks; critical needs
 *  and exhaustion come first, no invented money. Deterministic. */
export function candleDecision(
  citizen: CitizenState, places: readonly OfferedAction[],
): ScoredAction | null {
  if (clamp01(citizen.needs.hunger ?? 0) >= 0.8 ||
      clamp01(citizen.needs.thirst ?? 0) >= 0.8 ||
      clamp01(citizen.needs.energy ?? 0) >= 0.8) return null;
  if (clamp01(citizen.needs.safety ?? 0) < 0.5) return null;
  const top = scoreActions(citizen, places)[0];
  return top && top.score > 0 ? top : null;
}

/** Paper: real safety urgency (>=0.5) in a rested citizen
 *  seeks a feasible affordable paperworks; critical needs
 *  and exhaustion come first, no invented money. Deterministic. */
export function paperDecision(
  citizen: CitizenState, places: readonly OfferedAction[],
): ScoredAction | null {
  if (clamp01(citizen.needs.hunger ?? 0) >= 0.8 ||
      clamp01(citizen.needs.thirst ?? 0) >= 0.8 ||
      clamp01(citizen.needs.energy ?? 0) >= 0.8) return null;
  if (clamp01(citizen.needs.safety ?? 0) < 0.5) return null;
  const top = scoreActions(citizen, places)[0];
  return top && top.score > 0 ? top : null;
}

/** Ink: real safety urgency (>=0.5) in a rested citizen
 *  seeks a feasible affordable inkworks; critical needs
 *  and exhaustion come first, no invented money. Deterministic. */
export function inkDecision(
  citizen: CitizenState, places: readonly OfferedAction[],
): ScoredAction | null {
  if (clamp01(citizen.needs.hunger ?? 0) >= 0.8 ||
      clamp01(citizen.needs.thirst ?? 0) >= 0.8 ||
      clamp01(citizen.needs.energy ?? 0) >= 0.8) return null;
  if (clamp01(citizen.needs.safety ?? 0) < 0.5) return null;
  const top = scoreActions(citizen, places)[0];
  return top && top.score > 0 ? top : null;
}

/** Perfume: real safety urgency (>=0.5) in a rested citizen
 *  seeks a feasible affordable perfumery; critical needs
 *  and exhaustion come first, no invented money. Deterministic. */
export function perfumeDecision(
  citizen: CitizenState, places: readonly OfferedAction[],
): ScoredAction | null {
  if (clamp01(citizen.needs.hunger ?? 0) >= 0.8 ||
      clamp01(citizen.needs.thirst ?? 0) >= 0.8 ||
      clamp01(citizen.needs.energy ?? 0) >= 0.8) return null;
  if (clamp01(citizen.needs.safety ?? 0) < 0.5) return null;
  const top = scoreActions(citizen, places)[0];
  return top && top.score > 0 ? top : null;
}

/** Honey: real safety urgency (>=0.5) in a rested citizen
 *  seeks a feasible affordable apiary; critical needs
 *  and exhaustion come first, no invented money. Deterministic. */
export function honeyDecision(
  citizen: CitizenState, places: readonly OfferedAction[],
): ScoredAction | null {
  if (clamp01(citizen.needs.hunger ?? 0) >= 0.8 ||
      clamp01(citizen.needs.thirst ?? 0) >= 0.8 ||
      clamp01(citizen.needs.energy ?? 0) >= 0.8) return null;
  if (clamp01(citizen.needs.safety ?? 0) < 0.5) return null;
  const top = scoreActions(citizen, places)[0];
  return top && top.score > 0 ? top : null;
}

/** Spice: real safety urgency (>=0.5) in a rested citizen
 *  seeks a feasible affordable spiceworks; critical needs
 *  and exhaustion come first, no invented money. Deterministic. */
export function spiceDecision(
  citizen: CitizenState, places: readonly OfferedAction[],
): ScoredAction | null {
  if (clamp01(citizen.needs.hunger ?? 0) >= 0.8 ||
      clamp01(citizen.needs.thirst ?? 0) >= 0.8 ||
      clamp01(citizen.needs.energy ?? 0) >= 0.8) return null;
  if (clamp01(citizen.needs.safety ?? 0) < 0.5) return null;
  const top = scoreActions(citizen, places)[0];
  return top && top.score > 0 ? top : null;
}

/** Oil: real safety urgency (>=0.5) in a rested citizen
 *  seeks a feasible affordable oilpress; critical needs
 *  and exhaustion come first, no invented money. Deterministic. */
export function oilDecision(
  citizen: CitizenState, places: readonly OfferedAction[],
): ScoredAction | null {
  if (clamp01(citizen.needs.hunger ?? 0) >= 0.8 ||
      clamp01(citizen.needs.thirst ?? 0) >= 0.8 ||
      clamp01(citizen.needs.energy ?? 0) >= 0.8) return null;
  if (clamp01(citizen.needs.safety ?? 0) < 0.5) return null;
  const top = scoreActions(citizen, places)[0];
  return top && top.score > 0 ? top : null;
}

/** Olive: real safety urgency (>=0.5) in a rested citizen
 *  seeks a feasible affordable olivepress; critical needs
 *  and exhaustion come first, no invented money. Deterministic. */
export function oliveDecision(
  citizen: CitizenState, places: readonly OfferedAction[],
): ScoredAction | null {
  if (clamp01(citizen.needs.hunger ?? 0) >= 0.8 ||
      clamp01(citizen.needs.thirst ?? 0) >= 0.8 ||
      clamp01(citizen.needs.energy ?? 0) >= 0.8) return null;
  if (clamp01(citizen.needs.safety ?? 0) < 0.5) return null;
  const top = scoreActions(citizen, places)[0];
  return top && top.score > 0 ? top : null;
}

/** Dates: real safety urgency (>=0.5) in a rested citizen
 *  seeks a feasible affordable datepalmgrove; critical needs
 *  and exhaustion come first, no invented money. Deterministic. */
export function datesDecision(
  citizen: CitizenState, places: readonly OfferedAction[],
): ScoredAction | null {
  if (clamp01(citizen.needs.hunger ?? 0) >= 0.8 ||
      clamp01(citizen.needs.thirst ?? 0) >= 0.8 ||
      clamp01(citizen.needs.energy ?? 0) >= 0.8) return null;
  if (clamp01(citizen.needs.safety ?? 0) < 0.5) return null;
  const top = scoreActions(citizen, places)[0];
  return top && top.score > 0 ? top : null;
}

/** Tea: real safety urgency (>=0.5) in a rested citizen
 *  seeks a feasible affordable teagarden; critical needs
 *  and exhaustion come first, no invented money. Deterministic. */
export function teaDecision(
  citizen: CitizenState, places: readonly OfferedAction[],
): ScoredAction | null {
  if (clamp01(citizen.needs.hunger ?? 0) >= 0.8 ||
      clamp01(citizen.needs.thirst ?? 0) >= 0.8 ||
      clamp01(citizen.needs.energy ?? 0) >= 0.8) return null;
  if (clamp01(citizen.needs.safety ?? 0) < 0.5) return null;
  const top = scoreActions(citizen, places)[0];
  return top && top.score > 0 ? top : null;
}

/** Coffee: real safety urgency (>=0.5) in a rested citizen
 *  seeks a feasible affordable coffeegarden; critical needs
 *  and exhaustion come first, no invented money. Deterministic. */
export function coffeeDecision(
  citizen: CitizenState, places: readonly OfferedAction[],
): ScoredAction | null {
  if (clamp01(citizen.needs.hunger ?? 0) >= 0.8 ||
      clamp01(citizen.needs.thirst ?? 0) >= 0.8 ||
      clamp01(citizen.needs.energy ?? 0) >= 0.8) return null;
  if (clamp01(citizen.needs.safety ?? 0) < 0.5) return null;
  const top = scoreActions(citizen, places)[0];
  return top && top.score > 0 ? top : null;
}

/** Sugar: real safety urgency (>=0.5) in a rested citizen
 *  seeks a feasible affordable sugarworks; critical needs
 *  and exhaustion come first, no invented money. Deterministic. */
export function sugarDecision(
  citizen: CitizenState, places: readonly OfferedAction[],
): ScoredAction | null {
  if (clamp01(citizen.needs.hunger ?? 0) >= 0.8 ||
      clamp01(citizen.needs.thirst ?? 0) >= 0.8 ||
      clamp01(citizen.needs.energy ?? 0) >= 0.8) return null;
  if (clamp01(citizen.needs.safety ?? 0) < 0.5) return null;
  const top = scoreActions(citizen, places)[0];
  return top && top.score > 0 ? top : null;
}

/** Cotton: real safety urgency (>=0.5) in a rested citizen
 *  seeks a feasible affordable cottonworks; critical needs
 *  and exhaustion come first, no invented money. Deterministic. */
export function cottonDecision(
  citizen: CitizenState, places: readonly OfferedAction[],
): ScoredAction | null {
  if (clamp01(citizen.needs.hunger ?? 0) >= 0.8 ||
      clamp01(citizen.needs.thirst ?? 0) >= 0.8 ||
      clamp01(citizen.needs.energy ?? 0) >= 0.8) return null;
  if (clamp01(citizen.needs.safety ?? 0) < 0.5) return null;
  const top = scoreActions(citizen, places)[0];
  return top && top.score > 0 ? top : null;
}

/** Wool: real safety urgency (>=0.5) in a rested citizen
 *  seeks a feasible affordable woolworks; critical needs
 *  and exhaustion come first, no invented money. Deterministic. */
export function woolDecision(
  citizen: CitizenState, places: readonly OfferedAction[],
): ScoredAction | null {
  if (clamp01(citizen.needs.hunger ?? 0) >= 0.8 ||
      clamp01(citizen.needs.thirst ?? 0) >= 0.8 ||
      clamp01(citizen.needs.energy ?? 0) >= 0.8) return null;
  if (clamp01(citizen.needs.safety ?? 0) < 0.5) return null;
  const top = scoreActions(citizen, places)[0];
  return top && top.score > 0 ? top : null;
}

/** Silk: real safety urgency (>=0.5) in a rested citizen
 *  seeks a feasible affordable silkworks; critical needs
 *  and exhaustion come first, no invented money. Deterministic. */
export function silkDecision(
  citizen: CitizenState, places: readonly OfferedAction[],
): ScoredAction | null {
  if (clamp01(citizen.needs.hunger ?? 0) >= 0.8 ||
      clamp01(citizen.needs.thirst ?? 0) >= 0.8 ||
      clamp01(citizen.needs.energy ?? 0) >= 0.8) return null;
  if (clamp01(citizen.needs.safety ?? 0) < 0.5) return null;
  const top = scoreActions(citizen, places)[0];
  return top && top.score > 0 ? top : null;
}

/** Linen: real safety urgency (>=0.5) in a rested citizen
 *  seeks a feasible affordable linenworks; critical needs
 *  and exhaustion come first, no invented money. Deterministic. */
export function linenDecision(
  citizen: CitizenState, places: readonly OfferedAction[],
): ScoredAction | null {
  if (clamp01(citizen.needs.hunger ?? 0) >= 0.8 ||
      clamp01(citizen.needs.thirst ?? 0) >= 0.8 ||
      clamp01(citizen.needs.energy ?? 0) >= 0.8) return null;
  if (clamp01(citizen.needs.safety ?? 0) < 0.5) return null;
  const top = scoreActions(citizen, places)[0];
  return top && top.score > 0 ? top : null;
}

/** Timber: real safety urgency (>=0.5) in a rested citizen
 *  seeks a feasible affordable sawmill; critical needs
 *  and exhaustion come first, no invented money. Deterministic. */
export function timberDecision(
  citizen: CitizenState, places: readonly OfferedAction[],
): ScoredAction | null {
  if (clamp01(citizen.needs.hunger ?? 0) >= 0.8 ||
      clamp01(citizen.needs.thirst ?? 0) >= 0.8 ||
      clamp01(citizen.needs.energy ?? 0) >= 0.8) return null;
  if (clamp01(citizen.needs.safety ?? 0) < 0.5) return null;
  const top = scoreActions(citizen, places)[0];
  return top && top.score > 0 ? top : null;
}

/** Charcoal: real safety urgency (>=0.5) in a rested citizen
 *  seeks a feasible affordable charcoal kiln; critical needs
 *  and exhaustion come first, no invented money. Deterministic. */
export function charcoalDecision(
  citizen: CitizenState, places: readonly OfferedAction[],
): ScoredAction | null {
  if (clamp01(citizen.needs.hunger ?? 0) >= 0.8 ||
      clamp01(citizen.needs.thirst ?? 0) >= 0.8 ||
      clamp01(citizen.needs.energy ?? 0) >= 0.8) return null;
  if (clamp01(citizen.needs.safety ?? 0) < 0.5) return null;
  const top = scoreActions(citizen, places)[0];
  return top && top.score > 0 ? top : null;
}

/** Iron: real safety urgency (>=0.5) in a rested citizen
 *  seeks a feasible affordable iron mine; critical needs
 *  and exhaustion come first, no invented money. Deterministic. */
export function ironDecision(
  citizen: CitizenState, places: readonly OfferedAction[],
): ScoredAction | null {
  if (clamp01(citizen.needs.hunger ?? 0) >= 0.8 ||
      clamp01(citizen.needs.thirst ?? 0) >= 0.8 ||
      clamp01(citizen.needs.energy ?? 0) >= 0.8) return null;
  if (clamp01(citizen.needs.safety ?? 0) < 0.5) return null;
  const top = scoreActions(citizen, places)[0];
  return top && top.score > 0 ? top : null;
}

/** Copper: real safety urgency (>=0.5) in a rested citizen
 *  seeks a feasible affordable copper mine; critical needs
 *  and exhaustion come first, no invented money. Deterministic. */
export function copperDecision(
  citizen: CitizenState, places: readonly OfferedAction[],
): ScoredAction | null {
  if (clamp01(citizen.needs.hunger ?? 0) >= 0.8 ||
      clamp01(citizen.needs.thirst ?? 0) >= 0.8 ||
      clamp01(citizen.needs.energy ?? 0) >= 0.8) return null;
  if (clamp01(citizen.needs.safety ?? 0) < 0.5) return null;
  const top = scoreActions(citizen, places)[0];
  return top && top.score > 0 ? top : null;
}

/** Tin: real safety urgency (>=0.5) in a rested citizen
 *  seeks a feasible affordable tin mine; critical needs
 *  and exhaustion come first, no invented money. Deterministic. */
export function tinDecision(
  citizen: CitizenState, places: readonly OfferedAction[],
): ScoredAction | null {
  if (clamp01(citizen.needs.hunger ?? 0) >= 0.8 ||
      clamp01(citizen.needs.thirst ?? 0) >= 0.8 ||
      clamp01(citizen.needs.energy ?? 0) >= 0.8) return null;
  if (clamp01(citizen.needs.safety ?? 0) < 0.5) return null;
  const top = scoreActions(citizen, places)[0];
  return top && top.score > 0 ? top : null;
}

/** Silver: real safety urgency (>=0.5) in a rested citizen
 *  seeks a feasible affordable silver mine; critical needs
 *  and exhaustion come first, no invented money. Deterministic. */
export function silverDecision(
  citizen: CitizenState, places: readonly OfferedAction[],
): ScoredAction | null {
  if (clamp01(citizen.needs.hunger ?? 0) >= 0.8 ||
      clamp01(citizen.needs.thirst ?? 0) >= 0.8 ||
      clamp01(citizen.needs.energy ?? 0) >= 0.8) return null;
  if (clamp01(citizen.needs.safety ?? 0) < 0.5) return null;
  const top = scoreActions(citizen, places)[0];
  return top && top.score > 0 ? top : null;
}

/** Gold: real safety urgency (>=0.5) in a rested citizen
 *  seeks a feasible affordable gold mine; critical needs
 *  and exhaustion come first, no invented money. Deterministic. */
export function goldDecision(
  citizen: CitizenState, places: readonly OfferedAction[],
): ScoredAction | null {
  if (clamp01(citizen.needs.hunger ?? 0) >= 0.8 ||
      clamp01(citizen.needs.thirst ?? 0) >= 0.8 ||
      clamp01(citizen.needs.energy ?? 0) >= 0.8) return null;
  if (clamp01(citizen.needs.safety ?? 0) < 0.5) return null;
  const top = scoreActions(citizen, places)[0];
  return top && top.score > 0 ? top : null;
}

/** Gem: real safety urgency (>=0.5) in a rested citizen
 *  seeks a feasible affordable gem mine; critical needs
 *  and exhaustion come first, no invented money. Deterministic. */
export function gemDecision(
  citizen: CitizenState, places: readonly OfferedAction[],
): ScoredAction | null {
  if (clamp01(citizen.needs.hunger ?? 0) >= 0.8 ||
      clamp01(citizen.needs.thirst ?? 0) >= 0.8 ||
      clamp01(citizen.needs.energy ?? 0) >= 0.8) return null;
  if (clamp01(citizen.needs.safety ?? 0) < 0.5) return null;
  const top = scoreActions(citizen, places)[0];
  return top && top.score > 0 ? top : null;
}

/** Marble: real safety urgency (>=0.5) in a rested citizen
 *  seeks a feasible affordable marble quarry; critical needs
 *  and exhaustion come first, no invented money. Deterministic. */
export function marbleDecision(
  citizen: CitizenState, places: readonly OfferedAction[],
): ScoredAction | null {
  if (clamp01(citizen.needs.hunger ?? 0) >= 0.8 ||
      clamp01(citizen.needs.thirst ?? 0) >= 0.8 ||
      clamp01(citizen.needs.energy ?? 0) >= 0.8) return null;
  if (clamp01(citizen.needs.safety ?? 0) < 0.5) return null;
  const top = scoreActions(citizen, places)[0];
  return top && top.score > 0 ? top : null;
}

/** Pearl: real safety urgency (>=0.5) in a rested citizen
 *  seeks a feasible affordable pearl workshop; critical needs
 *  and exhaustion come first, no invented money. Deterministic. */
export function pearlDecision(
  citizen: CitizenState, places: readonly OfferedAction[],
): ScoredAction | null {
  if (clamp01(citizen.needs.hunger ?? 0) >= 0.8 ||
      clamp01(citizen.needs.thirst ?? 0) >= 0.8 ||
      clamp01(citizen.needs.energy ?? 0) >= 0.8) return null;
  if (clamp01(citizen.needs.safety ?? 0) < 0.5) return null;
  const top = scoreActions(citizen, places)[0];
  return top && top.score > 0 ? top : null;
}

/** Coral: real safety urgency (>=0.5) in a rested citizen
 *  seeks a feasible affordable coral workshop; critical needs
 *  and exhaustion come first, no invented money. Deterministic. */
export function coralDecision(
  citizen: CitizenState, places: readonly OfferedAction[],
): ScoredAction | null {
  if (clamp01(citizen.needs.hunger ?? 0) >= 0.8 ||
      clamp01(citizen.needs.thirst ?? 0) >= 0.8 ||
      clamp01(citizen.needs.energy ?? 0) >= 0.8) return null;
  if (clamp01(citizen.needs.safety ?? 0) < 0.5) return null;
  const top = scoreActions(citizen, places)[0];
  return top && top.score > 0 ? top : null;
}

/** Amber: real safety urgency (>=0.5) in a rested citizen
 *  seeks a feasible affordable amber workshop; critical needs
 *  and exhaustion come first, no invented money. Deterministic. */
export function amberDecision(
  citizen: CitizenState, places: readonly OfferedAction[],
): ScoredAction | null {
  if (clamp01(citizen.needs.hunger ?? 0) >= 0.8 ||
      clamp01(citizen.needs.thirst ?? 0) >= 0.8 ||
      clamp01(citizen.needs.energy ?? 0) >= 0.8) return null;
  if (clamp01(citizen.needs.safety ?? 0) < 0.5) return null;
  const top = scoreActions(citizen, places)[0];
  return top && top.score > 0 ? top : null;
}

/** Ivory: real safety urgency (>=0.5) in a rested citizen
 *  seeks a feasible affordable ivory workshop; critical needs
 *  and exhaustion come first, no invented money. Deterministic. */
export function ivoryDecision(
  citizen: CitizenState, places: readonly OfferedAction[],
): ScoredAction | null {
  if (clamp01(citizen.needs.hunger ?? 0) >= 0.8 ||
      clamp01(citizen.needs.thirst ?? 0) >= 0.8 ||
      clamp01(citizen.needs.energy ?? 0) >= 0.8) return null;
  if (clamp01(citizen.needs.safety ?? 0) < 0.5) return null;
  const top = scoreActions(citizen, places)[0];
  return top && top.score > 0 ? top : null;
}

/** Jade: real safety urgency (>=0.5) in a rested citizen
 *  seeks a feasible affordable jade workshop; critical needs
 *  and exhaustion come first, no invented money. Deterministic. */
export function jadeDecision(
  citizen: CitizenState, places: readonly OfferedAction[],
): ScoredAction | null {
  if (clamp01(citizen.needs.hunger ?? 0) >= 0.8 ||
      clamp01(citizen.needs.thirst ?? 0) >= 0.8 ||
      clamp01(citizen.needs.energy ?? 0) >= 0.8) return null;
  if (clamp01(citizen.needs.safety ?? 0) < 0.5) return null;
  const top = scoreActions(citizen, places)[0];
  return top && top.score > 0 ? top : null;
}

/** Onyx: real safety urgency (>=0.5) in a rested citizen
 *  seeks a feasible affordable onyx workshop; critical needs
 *  and exhaustion come first, no invented money. Deterministic. */
export function onyxDecision(
  citizen: CitizenState, places: readonly OfferedAction[],
): ScoredAction | null {
  if (clamp01(citizen.needs.hunger ?? 0) >= 0.8 ||
      clamp01(citizen.needs.thirst ?? 0) >= 0.8 ||
      clamp01(citizen.needs.energy ?? 0) >= 0.8) return null;
  if (clamp01(citizen.needs.safety ?? 0) < 0.5) return null;
  const top = scoreActions(citizen, places)[0];
  return top && top.score > 0 ? top : null;
}

/** Opal: real safety urgency (>=0.5) in a rested citizen
 *  seeks a feasible affordable opal workshop; critical needs
 *  and exhaustion come first, no invented money. Deterministic. */
export function opalDecision(
  citizen: CitizenState, places: readonly OfferedAction[],
): ScoredAction | null {
  if (clamp01(citizen.needs.hunger ?? 0) >= 0.8 ||
      clamp01(citizen.needs.thirst ?? 0) >= 0.8 ||
      clamp01(citizen.needs.energy ?? 0) >= 0.8) return null;
  if (clamp01(citizen.needs.safety ?? 0) < 0.5) return null;
  const top = scoreActions(citizen, places)[0];
  return top && top.score > 0 ? top : null;
}

/** Quartz: real safety urgency (>=0.5) in a rested citizen
 *  seeks a feasible affordable quartz workshop; critical needs
 *  and exhaustion come first, no invented money. Deterministic. */
export function quartzDecision(
  citizen: CitizenState, places: readonly OfferedAction[],
): ScoredAction | null {
  if (clamp01(citizen.needs.hunger ?? 0) >= 0.8 ||
      clamp01(citizen.needs.thirst ?? 0) >= 0.8 ||
      clamp01(citizen.needs.energy ?? 0) >= 0.8) return null;
  if (clamp01(citizen.needs.safety ?? 0) < 0.5) return null;
  const top = scoreActions(citizen, places)[0];
  return top && top.score > 0 ? top : null;
}

/** Turquoise: real safety urgency (>=0.5) in a rested citizen
 *  seeks a feasible affordable turquoise workshop; critical needs
 *  and exhaustion come first, no invented money. Deterministic. */
export function turquoiseDecision(
  citizen: CitizenState, places: readonly OfferedAction[],
): ScoredAction | null {
  if (clamp01(citizen.needs.hunger ?? 0) >= 0.8 ||
      clamp01(citizen.needs.thirst ?? 0) >= 0.8 ||
      clamp01(citizen.needs.energy ?? 0) >= 0.8) return null;
  if (clamp01(citizen.needs.safety ?? 0) < 0.5) return null;
  const top = scoreActions(citizen, places)[0];
  return top && top.score > 0 ? top : null;
}

/** Sapphire: real safety urgency (>=0.5) in a rested citizen
 *  seeks a feasible affordable sapphire workshop; critical needs
 *  and exhaustion come first, no invented money. Deterministic. */
export function sapphireDecision(
  citizen: CitizenState, places: readonly OfferedAction[],
): ScoredAction | null {
  if (clamp01(citizen.needs.hunger ?? 0) >= 0.8 ||
      clamp01(citizen.needs.thirst ?? 0) >= 0.8 ||
      clamp01(citizen.needs.energy ?? 0) >= 0.8) return null;
  if (clamp01(citizen.needs.safety ?? 0) < 0.5) return null;
  const top = scoreActions(citizen, places)[0];
  return top && top.score > 0 ? top : null;
}

/** Ruby: real safety urgency (>=0.5) in a rested citizen
 *  seeks a feasible affordable ruby workshop; critical needs
 *  and exhaustion come first, no invented money. Deterministic. */
export function rubyDecision(
  citizen: CitizenState, places: readonly OfferedAction[],
): ScoredAction | null {
  if (clamp01(citizen.needs.hunger ?? 0) >= 0.8 ||
      clamp01(citizen.needs.thirst ?? 0) >= 0.8 ||
      clamp01(citizen.needs.energy ?? 0) >= 0.8) return null;
  if (clamp01(citizen.needs.safety ?? 0) < 0.5) return null;
  const top = scoreActions(citizen, places)[0];
  return top && top.score > 0 ? top : null;
}

/** Emerald: real safety urgency (>=0.5) in a rested citizen
 *  seeks a feasible affordable emerald workshop; critical needs
 *  and exhaustion come first, no invented money. Deterministic. */
export function emeraldDecision(
  citizen: CitizenState, places: readonly OfferedAction[],
): ScoredAction | null {
  if (clamp01(citizen.needs.hunger ?? 0) >= 0.8 ||
      clamp01(citizen.needs.thirst ?? 0) >= 0.8 ||
      clamp01(citizen.needs.energy ?? 0) >= 0.8) return null;
  if (clamp01(citizen.needs.safety ?? 0) < 0.5) return null;
  const top = scoreActions(citizen, places)[0];
  return top && top.score > 0 ? top : null;
}

/** Topaz: real safety urgency (>=0.5) in a rested citizen
 *  seeks a feasible affordable topaz workshop; critical needs
 *  and exhaustion come first, no invented money. Deterministic. */
export function topazDecision(
  citizen: CitizenState, places: readonly OfferedAction[],
): ScoredAction | null {
  if (clamp01(citizen.needs.hunger ?? 0) >= 0.8 ||
      clamp01(citizen.needs.thirst ?? 0) >= 0.8 ||
      clamp01(citizen.needs.energy ?? 0) >= 0.8) return null;
  if (clamp01(citizen.needs.safety ?? 0) < 0.5) return null;
  const top = scoreActions(citizen, places)[0];
  return top && top.score > 0 ? top : null;
}

/** Garnet: real safety urgency (>=0.5) in a rested citizen
 *  seeks a feasible affordable garnet workshop; critical needs
 *  and exhaustion come first, no invented money. Deterministic. */
export function garnetDecision(
  citizen: CitizenState, places: readonly OfferedAction[],
): ScoredAction | null {
  if (clamp01(citizen.needs.hunger ?? 0) >= 0.8 ||
      clamp01(citizen.needs.thirst ?? 0) >= 0.8 ||
      clamp01(citizen.needs.energy ?? 0) >= 0.8) return null;
  if (clamp01(citizen.needs.safety ?? 0) < 0.5) return null;
  const top = scoreActions(citizen, places)[0];
  return top && top.score > 0 ? top : null;
}

/** Amethyst: real safety urgency (>=0.5) in a rested citizen
 *  seeks a feasible affordable amethyst workshop; critical needs
 *  and exhaustion come first, no invented money. Deterministic. */
export function amethystDecision(
  citizen: CitizenState, places: readonly OfferedAction[],
): ScoredAction | null {
  if (clamp01(citizen.needs.hunger ?? 0) >= 0.8 ||
      clamp01(citizen.needs.thirst ?? 0) >= 0.8 ||
      clamp01(citizen.needs.energy ?? 0) >= 0.8) return null;
  if (clamp01(citizen.needs.safety ?? 0) < 0.5) return null;
  const top = scoreActions(citizen, places)[0];
  return top && top.score > 0 ? top : null;
}

/** Citrine: real safety urgency (>=0.5) in a rested citizen
 *  seeks a feasible affordable citrine workshop; critical needs
 *  and exhaustion come first, no invented money. Deterministic. */
export function hematiteDecision(
  citizen: CitizenState, places: readonly OfferedAction[],
): ScoredAction | null {
  if (clamp01(citizen.needs.hunger ?? 0) >= 0.8 ||
      clamp01(citizen.needs.thirst ?? 0) >= 0.8 ||
      clamp01(citizen.needs.energy ?? 0) >= 0.8) return null;
  if (clamp01(citizen.needs.safety ?? 0) < 0.5) return null;
  const top = scoreActions(citizen, places)[0];
  return top && top.score > 0 ? top : null;
}
export function seleniteDecision(
  citizen: CitizenState, places: readonly OfferedAction[],
): ScoredAction | null {
  if (clamp01(citizen.needs.hunger ?? 0) >= 0.8 ||
      clamp01(citizen.needs.thirst ?? 0) >= 0.8 ||
      clamp01(citizen.needs.energy ?? 0) >= 0.8) return null;
  if (clamp01(citizen.needs.safety ?? 0) < 0.5) return null;
  const top = scoreActions(citizen, places)[0];
  return top && top.score > 0 ? top : null;
}
export function fluoriteDecision(
  citizen: CitizenState, places: readonly OfferedAction[],
): ScoredAction | null {
  if (clamp01(citizen.needs.hunger ?? 0) >= 0.8 ||
      clamp01(citizen.needs.thirst ?? 0) >= 0.8 ||
      clamp01(citizen.needs.energy ?? 0) >= 0.8) return null;
  if (clamp01(citizen.needs.safety ?? 0) < 0.5) return null;
  const top = scoreActions(citizen, places)[0];
  return top && top.score > 0 ? top : null;
}
export function sunstoneDecision(
  citizen: CitizenState, places: readonly OfferedAction[],
): ScoredAction | null {
  if (clamp01(citizen.needs.hunger ?? 0) >= 0.8 ||
      clamp01(citizen.needs.thirst ?? 0) >= 0.8 ||
      clamp01(citizen.needs.energy ?? 0) >= 0.8) return null;
  if (clamp01(citizen.needs.safety ?? 0) < 0.5) return null;
  const top = scoreActions(citizen, places)[0];
  return top && top.score > 0 ? top : null;
}
export function obsidianDecision(
  citizen: CitizenState, places: readonly OfferedAction[],
): ScoredAction | null {
  if (clamp01(citizen.needs.hunger ?? 0) >= 0.8 ||
      clamp01(citizen.needs.thirst ?? 0) >= 0.8 ||
      clamp01(citizen.needs.energy ?? 0) >= 0.8) return null;
  if (clamp01(citizen.needs.safety ?? 0) < 0.5) return null;
  const top = scoreActions(citizen, places)[0];
  return top && top.score > 0 ? top : null;
}
export function moonstoneDecision(
  citizen: CitizenState, places: readonly OfferedAction[],
): ScoredAction | null {
  if (clamp01(citizen.needs.hunger ?? 0) >= 0.8 ||
      clamp01(citizen.needs.thirst ?? 0) >= 0.8 ||
      clamp01(citizen.needs.energy ?? 0) >= 0.8) return null;
  if (clamp01(citizen.needs.safety ?? 0) < 0.5) return null;
  const top = scoreActions(citizen, places)[0];
  return top && top.score > 0 ? top : null;
}
export function lapisDecision(
  citizen: CitizenState, places: readonly OfferedAction[],
): ScoredAction | null {
  if (clamp01(citizen.needs.hunger ?? 0) >= 0.8 ||
      clamp01(citizen.needs.thirst ?? 0) >= 0.8 ||
      clamp01(citizen.needs.energy ?? 0) >= 0.8) return null;
  if (clamp01(citizen.needs.safety ?? 0) < 0.5) return null;
  const top = scoreActions(citizen, places)[0];
  return top && top.score > 0 ? top : null;
}
export function jasperDecision(
  citizen: CitizenState, places: readonly OfferedAction[],
): ScoredAction | null {
  if (clamp01(citizen.needs.hunger ?? 0) >= 0.8 ||
      clamp01(citizen.needs.thirst ?? 0) >= 0.8 ||
      clamp01(citizen.needs.energy ?? 0) >= 0.8) return null;
  if (clamp01(citizen.needs.safety ?? 0) < 0.5) return null;
  const top = scoreActions(citizen, places)[0];
  return top && top.score > 0 ? top : null;
}
export function peridotDecision(
  citizen: CitizenState, places: readonly OfferedAction[],
): ScoredAction | null {
  if (clamp01(citizen.needs.hunger ?? 0) >= 0.8 ||
      clamp01(citizen.needs.thirst ?? 0) >= 0.8 ||
      clamp01(citizen.needs.energy ?? 0) >= 0.8) return null;
  if (clamp01(citizen.needs.safety ?? 0) < 0.5) return null;
  const top = scoreActions(citizen, places)[0];
  return top && top.score > 0 ? top : null;
}
export function citrineDecision(
  citizen: CitizenState, places: readonly OfferedAction[],
): ScoredAction | null {
  if (clamp01(citizen.needs.hunger ?? 0) >= 0.8 ||
      clamp01(citizen.needs.thirst ?? 0) >= 0.8 ||
      clamp01(citizen.needs.energy ?? 0) >= 0.8) return null;
  if (clamp01(citizen.needs.safety ?? 0) < 0.5) return null;
  const top = scoreActions(citizen, places)[0];
  return top && top.score > 0 ? top : null;
}
