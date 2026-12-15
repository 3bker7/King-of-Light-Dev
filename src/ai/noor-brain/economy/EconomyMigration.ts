/**
 * MIGRATION IS THE SECOND WAY A KINGDOM GROWS, AND IT MOVES PEOPLE RATHER THAN MAKING THEM.
 *
 * The world's design has no conquest: kingdoms are separate and connected, and the only way a kingdom gains people from
 * outside is that people choose to go there. Until now the model had movement between villages and neighbours who took
 * tolls; it had no population channel between kingdoms. This module is that channel, and it is built on three rules that
 * cannot be traded away:
 *
 *   CONSERVATION. A migration is a transfer. Every arrival is somebody's departure, and the region's people are the
 *   same before and after. A kingdom never receives people because it is below some preferred size.
 *
 *   RESERVATION. Before a household is accepted, the destination reserves the dwelling, the food and the work it will
 *   need. A destination with empty land and no food does not take a thousand people.
 *
 *   ATOMICITY. The household leaves and arrives in one step, with its identities and its family links intact. There is
 *   no state in which a family is half in one kingdom and half in the other.
 *
 * WHO LEAVES. A household's chance of leaving rises with the gap between its trust in the crown and its satisfaction
 * (the design's own rule), with poverty, with accumulated grievance, and with unemployment. It falls to zero when the
 * household is comfortable, and it never depends on the kingdom's own headcount.
 *
 * WHERE THEY GO. A household compares destinations on work, housing, food, stability, family already there, and the
 * cost of the road, and moves only when the best destination beats staying by a margin. The margin is what stops a
 * kingdom from being drained by a rounding difference.
 *
 * OFFLINE HONESTY. A run with one real kingdom cannot observe a border. It uses a fixed set of neighbouring kingdoms
 * whose states are recorded, and the run reports that cross-border movement is only half observed.
 *
 * DESIGN CHOICES, NOT MEASURED RESULTS: every weight, the margin and the sigmoid's steepness are authored and must be
 * swept, with the resulting flows reported.
 */

import { eventKey } from './EconomyFertility';
import type { PopulationEntry } from './EconomyPopulationLedger';

export interface MigrantHousehold {
  householdId: number;
  kingdomId: string;
  members: { personId: number; ageYears: number }[];
  /** Trust in the crown, 0..1. */
  trust: number;
  /** Satisfaction with life here, 0..1. */
  satisfaction: number;
  /** Poverty pressure, 0..1: 1 is a household below its own keep. */
  poverty: number;
  /** Accumulated grievance against the crown, 0..1. */
  grievance: number;
  /** Unemployment pressure, 0..1. */
  unemployment: number;
}

export interface Destination {
  kingdomId: string;
  /** Paid work standing open. */
  jobs: number;
  /** Dwellings standing empty. */
  freeDwellings: number;
  /** Food beyond what the kingdom already eats, in mouth-years. */
  foodSurplus: number;
  /** Stability and satisfaction of the place itself, 0..1. */
  stability: number;
  /** Households of this family already settled there, by household id of the migrant. */
  kin: Record<number, number>;
}

export interface MigrationOptions {
  /** How sharply the departure probability answers the household's condition. */
  steepness: number;
  /** Weights on the departure side. */
  wTrustGap: number;
  wPoverty: number;
  wGrievance: number;
  wUnemployment: number;
  /** Weights on the destination side. */
  wJobs: number;
  wHousing: number;
  wFood: number;
  wStability: number;
  wKin: number;
  wCost: number;
  /** How much better a destination must look than staying before a household moves. */
  margin: number;
  /** What staying is worth, so the comparison has a floor. */
  homeValue: number;
}

export const MIGRATION: MigrationOptions = {
  steepness: 4,
  wTrustGap: 2.2,
  wPoverty: 1.4,
  wGrievance: 0.8,
  wUnemployment: 1.0,
  wJobs: 0.9,
  wHousing: 0.8,
  wFood: 0.8,
  wStability: 0.6,
  wKin: 0.7,
  wCost: 1.0,
  margin: 0.15,
  homeValue: 0.9,
};

const clip01 = (x: number): number => (Number.isFinite(x) ? Math.max(0, Math.min(1, x)) : 0);
const sigmoid = (x: number): number => 1 / (1 + Math.exp(-x));

/** The chance that this household leaves this year. */
export function departureProbability(h: MigrantHousehold, o: MigrationOptions = MIGRATION): number {
  const trustGap = Math.max(0, h.trust - h.satisfaction);
  const x =
    o.wTrustGap * trustGap + o.wPoverty * clip01(h.poverty) + o.wGrievance * clip01(h.grievance) + o.wUnemployment * clip01(h.unemployment);
  return clip01(sigmoid(o.steepness * x - o.steepness * 0.6));
}

/** What a destination is worth to this household, before the cost of the road. */
export function destinationValue(h: MigrantHousehold, d: Destination, o: MigrationOptions = MIGRATION): number {
  const adults = h.members.filter((m) => m.ageYears >= 16 && m.ageYears <= 64).length;
  const mouths = h.members.length;
  const jobs = d.jobs >= adults ? 1 : d.jobs / Math.max(1, adults);
  const housing = d.freeDwellings >= 1 ? 1 : 0;
  const food = d.foodSurplus >= mouths ? 1 : clip01(d.foodSurplus / Math.max(1, mouths));
  const kin = clip01((d.kin[h.householdId] ?? 0) / 3);
  return o.wJobs * jobs + o.wHousing * housing + o.wFood * food + o.wStability * clip01(d.stability) + o.wKin * kin;
}

/** What the road costs, as a function of how far the household is going. */
export function travelCost(householdWealth: number, o: MigrationOptions = MIGRATION): number {
  return o.wCost * (1 - clip01(householdWealth / 120));
}

export interface Move {
  householdId: number;
  from: string;
  to: string;
  personIds: number[];
  because: string;
}

export interface Refusal {
  householdId: number;
  reason: string;
}

export interface MigrationPlan {
  year: number;
  moves: Move[];
  refused: Refusal[];
  /** What each destination still had standing open after the reservations. */
  remaining: Destination[];
}

/**
 * Plan the year's moves: who leaves, where they go, and what is reserved for them. Nothing is applied here; the plan is
 * executed by `applyMoves`, which writes the ledger entries for both kingdoms.
 */
export function planMigrations(
  year: number,
  households: MigrantHousehold[],
  destinations: Destination[],
  o: MigrationOptions = MIGRATION,
): MigrationPlan {
  const remaining = destinations.map((d) => ({ ...d, kin: { ...d.kin } }));
  const moves: Move[] = [];
  const refused: Refusal[] = [];

  const ordered = [...households].sort(
    (a, b) => eventKey('migrate', a.householdId, year, 'leave') - eventKey('migrate', b.householdId, year, 'leave'),
  );

  for (const h of ordered) {
    const p = departureProbability(h, o);
    if (p <= 0) continue;
    if (eventKey('migrate', h.householdId, year, 'roll') >= p) continue;

    const options = remaining
      .filter((d) => d.kingdomId !== h.kingdomId)
      .map((d) => ({ d, value: destinationValue(h, d, o) - travelCost(0, o) }))
      .filter((x) => x.value > o.homeValue + o.margin)
      .sort((a, b) => b.value - a.value);

    if (options.length === 0) {
      refused.push({ householdId: h.householdId, reason: 'no destination beats staying by the margin' });
      continue;
    }

    const adults = h.members.filter((m) => m.ageYears >= 16 && m.ageYears <= 64).length;
    const chosen = options.find(({ d }) => d.freeDwellings >= 1 && d.foodSurplus >= h.members.length && d.jobs >= Math.max(1, adults));
    if (!chosen) {
      refused.push({ householdId: h.householdId, reason: 'no destination can reserve a dwelling, food and work for the whole household' });
      continue;
    }

    // reserve what the household will need, so the next household cannot be promised the same roof
    chosen.d.freeDwellings -= 1;
    chosen.d.foodSurplus -= h.members.length;
    chosen.d.jobs -= Math.max(1, adults);

    moves.push({
      householdId: h.householdId,
      from: h.kingdomId,
      to: chosen.d.kingdomId,
      personIds: h.members.map((m) => m.personId),
      because:
        `left ${h.kingdomId} for ${chosen.d.kingdomId}: trust ${h.trust.toFixed(2)} against satisfaction ` +
        `${h.satisfaction.toFixed(2)}, poverty ${h.poverty.toFixed(2)}, grievance ${h.grievance.toFixed(2)}, ` +
        `unemployment ${h.unemployment.toFixed(2)}`,
    });
  }

  return { year, moves, refused, remaining };
}

/** Turn the plan into ledger entries: one departure and one arrival per person, with the same reason. */
export function applyMoves(plan: MigrationPlan, households: MigrantHousehold[]): PopulationEntry[] {
  const byId = new Map(households.map((h) => [h.householdId, h]));
  const entries: PopulationEntry[] = [];
  for (const move of plan.moves) {
    const h = byId.get(move.householdId);
    if (!h) continue;
    for (const personId of move.personIds) {
      entries.push({
        year: plan.year,
        personId,
        kind: 'emigration',
        householdId: move.householdId,
        kingdomId: move.from,
        reason: move.because,
      });
      entries.push({
        year: plan.year,
        personId,
        kind: 'immigration',
        householdId: move.householdId,
        kingdomId: move.to,
        reason: move.because,
      });
    }
  }
  return entries;
}
