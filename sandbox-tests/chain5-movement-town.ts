// Shared fixture for the movement suites (S2/S3): a synthetic
// town of DISTINCT men. NOT a test file.
//
// WHY NOT GENESIS TOWNS: the 10 founders are the same cast in
// every genesis kingdom (measured 2026-12-05: id 7 has identical
// trait steps and age on seeds 3000/3001/3002, wealth 4/3/4) —
// 30 kingdoms x ~7 adults measure ~7 distinct men, and every
// share lands on a multiple of 1/7. Town-shape bands need
// distinct men, exactly as NoorBrain's own life-test builds
// them (newMind(id, seed) per man).
//
// The fixture draws ONLY from ranges the game itself uses:
// traits uniform over the five AXIS_STEPS per axis
// (personality.ts); wealth 0..12 gold (the measured genesis
// range); wageSilver 0..12; jobThemeId uniform over the 15
// themes the formation knows (TRADE_PULLS keys); ages 20..65
// for adults, 0..17 for children; ~60% of adults married in
// pairs, children pointing at their parents via parentIds so
// familyFactsOf reads them honestly. Nothing here is a game
// fact — it is the formation's contract input, made distinct.
import type { Citizen } from '../src/game/types';
import { TRADE_PULLS } from '../src/game/movementView';

const AXIS_STEPS = {
  generosity: ['generous', 'giving', 'balanced', 'tight', 'stingy'],
  sociability: ['social', 'friendly', 'balanced', 'reserved', 'loner'],
  ambition: ['ambitious', 'driven', 'balanced', 'easygoing', 'content'],
  honesty: ['honest', 'upright', 'balanced', 'slippery', 'sly'],
  piety: ['devout', 'observant', 'balanced', 'casual', 'lax'],
} as const;

export function makeSyntheticTown(nAdults = 200, nChildren = 100, seed = 77): Citizen[] {
  let s = seed >>> 0 || 1;
  const rnd = () => {
    s = (Math.imul(s, 1664525) + 1013904223) >>> 0;
    return s / 4294967296;
  };
  const pick = <T,>(arr: readonly T[]): T => arr[Math.floor(rnd() * arr.length)];
  const themes = Object.keys(TRADE_PULLS);
  const adults: Citizen[] = [];
  for (let i = 1; i <= nAdults; i++) {
    const age = 20 + Math.floor(rnd() * 46);
    const wealth = Math.floor(rnd() * 13);
    const married = rnd() < 0.6;
    adults.push({
      id: i,
      birthMonth: -age,
      traits: {
        generosity: pick(AXIS_STEPS.generosity),
        sociability: pick(AXIS_STEPS.sociability),
        ambition: pick(AXIS_STEPS.ambition),
        honesty: pick(AXIS_STEPS.honesty),
        piety: pick(AXIS_STEPS.piety),
      },
      wealth,
      wageSilver: Math.floor(rnd() * 13),
      wealthClass:
        wealth === 0 ? 'unemployed' : wealth <= 4 ? 'working' : wealth <= 8 ? 'middle' : 'rich',
      jobThemeId: pick(themes),
      spouseId: married ? (i % 2 === 1 ? i + 1 : i - 1) : null,
      householdId: Math.ceil(i / 2),
      parentIds: null,
    } as unknown as Citizen);
  }
  const children: Citizen[] = [];
  for (let j = 1; j <= nChildren; j++) {
    const age = Math.floor(rnd() * 18);
    const father = 1 + Math.floor(rnd() * nAdults);
    const mother = father % 2 === 1 ? father + 1 : father - 1;
    children.push({
      id: nAdults + j,
      birthMonth: -age,
      traits: {
        generosity: pick(AXIS_STEPS.generosity),
        sociability: pick(AXIS_STEPS.sociability),
        ambition: pick(AXIS_STEPS.ambition),
        honesty: pick(AXIS_STEPS.honesty),
        piety: pick(AXIS_STEPS.piety),
      },
      wealth: 0,
      wageSilver: 0,
      wealthClass: 'unemployed',
      jobThemeId: null,
      spouseId: null,
      householdId: Math.ceil(father / 2),
      parentIds: [father, mother],
    } as unknown as Citizen);
  }
  return [...adults, ...children];
}
