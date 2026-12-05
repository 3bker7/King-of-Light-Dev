/**
 * Shadow Kingdoms — Element 3: persona king policies.
 *
 * Five deterministic policies behind the seam's decide() interface.
 * A persona is a character with a governance philosophy, not a
 * difficulty cheat: it emits only decisions a human king could make
 * from the same state (the seam validator drops anything else), and
 * every consequence lands on it through the same engine. Parameters
 * are named constants with causes (shadowConfig.ts); the seeded
 * ±10% jitter was applied at genesis. NO rubber-banding: nothing in
 * here reads another kingdom's state — a persona's parameters change
 * only at genesis, its own king-level events, or succession, and a
 * shadow that falls behind falls behind.
 *
 * The decision skeleton (tax → wage floor → food trade → materials →
 * land → builds) is the battery-proven scripted-king behaviour
 * (sim-mega / trace-recorder battery), promoted into the live game
 * per DESIGN §3 H-a: personas are also the control group the Chain-5
 * model's acceptance battery must beat.
 */
import { FOOD_PER_PERSON_PER_DAY } from '../constants';
import type { GameState } from '../types';
import {
  PERSONA_PARAMS,
  type PersonaId,
  type PersonaParams,
} from './shadowConfig';
import {
  registerKingPolicy,
  getKingPolicy,
  type KingPolicy,
} from './shadowSeam';
import type { KingDecision } from './shadowTypes';

/** Total food across the food goods (the recorder's kingFoodTotal
 *  list — the goods the food channel actually moves). */
export function personaFoodTotal(state: GameState): number {
  const w = state.warehouse as unknown as Record<string, number>;
  return (
    (w.fish ?? 0) + (w.crops ?? 0) + (w.wheat ?? 0) + (w.flour ?? 0) +
    (w.fruit ?? 0) + (w.lamb ?? 0) + (w.beef ?? 0) + (w.bread ?? 0)
  );
}

/** Days of food cover at the kingdom's current population. */
export function foodCoverDays(state: GameState): number {
  const perDay = Math.max(1, state.population) * FOOD_PER_PERSON_PER_DAY;
  return personaFoodTotal(state) / perDay;
}

export function personaPolicyId(personaId: PersonaId): string {
  return `persona:${personaId}`;
}

/** Build the policy for one reign: the archetype's behaviour reading
 *  that reign's jittered posture (genesis-applied). */
export function createPersonaPolicy(
  personaId: PersonaId,
  params: PersonaParams
): KingPolicy {
  return {
    id: personaPolicyId(personaId),
    decide(ctx) {
      const s = ctx.state;
      const decisions: KingDecision[] = [];

      // The Negligent's lapse: a whole monthly round skipped, seeded
      // at the declared rate. Measurable in the battery, tunable in
      // config, never hidden (DESIGN Element 3, math lens).
      if (params.lapseRate > 0 && ctx.rng() < params.lapseRate) {
        return decisions;
      }

      // 1. Tax policy — decreed when the standing policy differs.
      const cur = s.taxPolicy;
      if (!cur || cur.mode !== params.taxMode || cur.percent !== params.taxPercent) {
        decisions.push({
          action: { type: 'SET_TAX_POLICY', mode: params.taxMode, percent: params.taxPercent },
          reason: `persona tax policy: ${params.taxMode} ${params.taxPercent}%`,
        });
      }

      // 2. Wage-floor decree — the king's real lever, at the
      // persona's declared posture (the Miser's = the legal minimum).
      if ((s.minimumWageGold ?? 0) !== params.wageFloorGold) {
        decisions.push({
          action: { type: 'SET_MINIMUM_WAGE', amount: params.wageFloorGold },
          reason: `wage floor decree: ${params.wageFloorGold} gold (persona posture)`,
        });
      }

      // 3. Food trade on the kingdom's own bourse (B22 law prices it;
      // the trade settles inside the closed engine, Element 4 mirrors
      // the volume to the world bourse record).
      const food = personaFoodTotal(s);
      if (food > params.sellFoodAbove && s.warehouse.crops > 10) {
        decisions.push({
          action: { type: 'TRADE_RESOURCE', resource: 'crops', side: 'sell', quantity: 10 },
          reason: `sell surplus: food ${food} > sellAbove ${params.sellFoodAbove} and crops ${s.warehouse.crops} > 10`,
        });
      }
      if (food < params.buyFoodBelow && s.gold > 60) {
        decisions.push({
          action: { type: 'TRADE_RESOURCE', resource: 'crops', side: 'buy', quantity: 10 },
          reason: `buy food: food ${food} < buyFoodBelow ${params.buyFoodBelow} and gold ${s.gold} > 60`,
        });
      }

      // The Steward's food-first discipline gates everything that is
      // expansion (land purchase + non-food construction).
      const expansionAllowed =
        params.foodCoverDaysBeforeExpansion === null ||
        foodCoverDays(s) >= params.foodCoverDaysBeforeExpansion;

      // 4. Materials for construction.
      if (params.materialSpend && s.gold > 200) {
        decisions.push({
          action: { type: 'BUY_MATERIALS', items: { wood: 4, stone: 2 } },
          reason: `material spend: treasury gold ${s.gold} > 200`,
        });
      }

      // 5. Land: bulk-buy wild cubes Chebyshev-adjacent to owned land.
      if (params.landPerMonth > 0 && s.gold > params.reserveGold && expansionAllowed) {
        const owned = s.cubes.filter((c) => c.owner === 'player');
        const ownedIds = new Set(owned.map((c) => c.id));
        const byId = new Map(s.cubes.map((c) => [c.id, c]));
        const candidates = s.cubes
          .filter(
            (c) =>
              c.owner !== 'player' &&
              c.owner !== 'bank' &&
              [...ownedIds].some((id) => {
                const o = byId.get(id)!;
                return Math.max(Math.abs(o.row - c.row), Math.abs(o.col - c.col)) <= 1;
              })
          )
          .slice(0, params.landPerMonth)
          .map((c) => c.id);
        if (candidates.length > 0) {
          decisions.push({
            action: { type: 'BUY_CUBES_BULK', cubeIds: candidates },
            reason: `land expansion: up to ${params.landPerMonth}/month, ${candidates.length} adjacent candidate(s), gold ${s.gold} > reserve ${params.reserveGold}`,
          });
        }
      }

      // 6. Builds in priority order, one placement per theme, each on
      // its own empty owned cube (the palace cube is never built on).
      const palaceCube = s.cubes.find((c) => c.themeId === 'palace');
      const empties = s.cubes.filter(
        (c) =>
          c.owner === 'player' &&
          !c.themeId &&
          !c.secondThemeId &&
          c.id !== palaceCube?.id
      );
      const FOOD_THEMES = new Set(['farm', 'wheat_farm', 'sea', 'well']);
      let emptyIdx = 0;
      for (const themeId of params.buildPriority) {
        if (emptyIdx >= empties.length) break;
        if (!expansionAllowed && !FOOD_THEMES.has(themeId)) continue;
        const standing = s.cubes.filter(
          (c) => c.themeId === themeId || c.secondThemeId === themeId
        ).length;
        decisions.push({
          action: { type: 'PLACE_THEME', cubeId: empties[emptyIdx].id, themeId },
          reason: `build priority: ${themeId} (${standing} standing)`,
        });
        emptyIdx++;
      }

      return decisions;
    },
  };
}

/** Register the five archetype policies (base postures) in the seam
 *  registry — the catalogue Chain 5 will read. Idempotent. Per-reign
 *  policies with jittered postures are built by createPersonaPolicy. */
export function registerPersonaPolicies(): void {
  (Object.keys(PERSONA_PARAMS) as PersonaId[]).forEach((personaId) => {
    if (!getKingPolicy(personaPolicyId(personaId))) {
      registerKingPolicy(createPersonaPolicy(personaId, PERSONA_PARAMS[personaId]));
    }
  });
}
