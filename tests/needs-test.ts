// Noor Al-Shaab — V5 Prompt 6 daily-needs harness (real modules, no UI)
// Run: bun tests/needs-test.ts
import { createFreshGameState, gameReducer, hydrateGameState } from '../repo/src/game/gameState';
import {
  aggregateDailyFood,
  citizenDailyFoodNeed,
  citizenFoodScore,
  computeFoodAccess,
} from '../repo/src/game/needs';
import { computeNeedsAndSatisfaction } from '../repo/src/game/people';
import { serializeGameState } from '../repo/src/game/save';
import type { Citizen, GameState } from '../repo/src/game/types';

let pass = 0;
let fail = 0;
const failures: string[] = [];
function check(name: string, cond: boolean, detail = '') {
  if (cond) {
    pass++;
    console.log(`PASS  ${name}`);
  } else {
    fail++;
    failures.push(name);
    console.log(`FAIL  ${name} ${detail}`);
  }
}
const TM = 100;
const mkCitizen = (base: Citizen, over: Partial<Citizen>): Citizen => ({ ...base, ...over });

// ---------- 1. Daily need by age and job ----------
{
  const base = createFreshGameState(41).citizens[0];
  const child = mkCitizen(base, { birthMonth: TM - 10, jobThemeId: null });
  const adult = mkCitizen(base, { birthMonth: TM - 30, jobThemeId: null });
  const elder = mkCitizen(base, { birthMonth: TM - 65, jobThemeId: null });
  const miner = mkCitizen(base, { birthMonth: TM - 30, jobThemeId: 'quarry' });
  check('need: child (10) = 0.6', citizenDailyFoodNeed(child, TM) === 0.6, `got ${citizenDailyFoodNeed(child, TM)}`);
  check('need: adult (30) = 1.0', citizenDailyFoodNeed(adult, TM) === 1.0);
  check('need: elder (65) = 0.8', citizenDailyFoodNeed(elder, TM) === 0.8, `got ${citizenDailyFoodNeed(elder, TM)}`);
  check('need: quarry worker = 1.3 (heavy x1.3)', Math.abs(citizenDailyFoodNeed(miner, TM) - 1.3) < 1e-9, `got ${citizenDailyFoodNeed(miner, TM)}`);
}

// ---------- 2. Score monotonicity + heavy vs light ----------
{
  const base = createFreshGameState(43).citizens[0];
  const adult = mkCitizen(base, { birthMonth: TM - 30, jobThemeId: null, attrs: { ...base.attrs, health: 80 } });
  const miner = mkCitizen(base, { birthMonth: TM - 30, jobThemeId: 'quarry', attrs: { ...base.attrs, health: 80 } });
  const s05 = citizenFoodScore(adult, { foodPerCapita: 0.5, varietyCount: 1 }, TM);
  const s10 = citizenFoodScore(adult, { foodPerCapita: 1.0, varietyCount: 1 }, TM);
  const s20 = citizenFoodScore(adult, { foodPerCapita: 2.0, varietyCount: 1 }, TM);
  check('score: rises with per-capita access', s05 < s10 && s10 < s20, `${s05}/${s10}/${s20}`);
  const v1 = citizenFoodScore(adult, { foodPerCapita: 1.0, varietyCount: 1 }, TM);
  const v4 = citizenFoodScore(adult, { foodPerCapita: 1.0, varietyCount: 4 }, TM);
  check('score: variety 4 > variety 1 at same access', v4 > v1, `${v1} -> ${v4}`);
  const heavy = citizenFoodScore(miner, { foodPerCapita: 1.1, varietyCount: 1 }, TM);
  const light = citizenFoodScore(adult, { foodPerCapita: 1.1, varietyCount: 1 }, TM);
  check('score: heavy job scores lower at scarce access', heavy < light, `heavy=${heavy} light=${light}`);
  const heavyFull = citizenFoodScore(miner, { foodPerCapita: 3.0, varietyCount: 1 }, TM);
  const lightFull = citizenFoodScore(adult, { foodPerCapita: 3.0, varietyCount: 1 }, TM);
  check('score: heavy == light at abundant access (both capped)', heavyFull === lightFull, `${heavyFull} vs ${lightFull}`);
  const sick = citizenFoodScore(mkCitizen(adult, { attrs: { ...adult.attrs, health: 20 } }), { foodPerCapita: 1.0, varietyCount: 1 }, TM);
  check('score: collapsed health drags the score down', sick < v1, `sick=${sick} healthy=${v1}`);
}

// ---------- 3. The anchor: fresh kingdom satisfaction stays exactly 85 ----------
{
  const s = createFreshGameState(45);
  const ev = computeNeedsAndSatisfaction(s.cubes, s.warehouse, s.population, false, 0, s.citizens, s.totalMonths);
  check('anchor: fresh satisfaction EXACTLY 85', ev.satisfaction === 85, `got ${ev.satisfaction}`);
  const agg = aggregateDailyFood(s);
  check('anchor: aggregate covers every citizen', agg.scores.size === s.citizens.length, `${agg.scores.size} vs ${s.citizens.length}`);
}

// ---------- 4. Starvation: aggregate collapses + hunger cap holds ----------
{
  const s = createFreshGameState(47);
  const starving: GameState = { ...s, warehouse: { ...s.warehouse, fish: 0, crops: 0, lamb: 0, beef: 0, bread: 0 } };
  const agg = aggregateDailyFood(starving);
  check('starving: avg food score < 25 (hunger threshold)', agg.avgScore < 25, `got ${agg.avgScore}`);
  const ev = computeNeedsAndSatisfaction(starving.cubes, starving.warehouse, starving.population, true, 0, starving.citizens, starving.totalMonths);
  check('starving: satisfaction capped at 30', ev.satisfaction <= 30, `got ${ev.satisfaction}`);
}

// ---------- 5. Variety is a real cause (same totals, different mix) ----------
{
  const s = createFreshGameState(49);
  const oneType: GameState = { ...s, warehouse: { ...s.warehouse, crops: 10, fish: 0, lamb: 0, beef: 0, bread: 0 } };
  const threeTypes: GameState = { ...s, warehouse: { ...s.warehouse, crops: 4, fish: 3, lamb: 3, bread: 0 } };
  const a = aggregateDailyFood(oneType).avgScore;
  const b = aggregateDailyFood(threeTypes).avgScore;
  check('variety: 3 types beat 1 type at equal total food', b > a, `${a} -> ${b}`);
  check('access: varietyCount counts stocked types only', computeFoodAccess(threeTypes.warehouse, 10).varietyCount === 3);
}

// ---------- 6. Need history: appended at day rollover, truthful, capped ----------
{
  let s = createFreshGameState(51);
  const day0 = s.day;
  let guard = 0;
  while (s.day === day0 && guard < 30000) {
    s = gameReducer(s, { type: 'TICK' });
    guard++;
  }
  check('history: day rolled over', s.day === day0 + 1, `day ${day0} -> ${s.day} after ${guard} ticks`);
  const c = s.citizens[0];
  check('history: exactly 1 entry after 1 rollover', (c.needHistory7?.length ?? 0) === 1, `got ${c.needHistory7?.length}`);
  const expected = aggregateDailyFood(s).scores.get(c.id);
  check('history: entry equals the aggregate score for that citizen', c.needHistory7?.[0] === expected, `stored=${c.needHistory7?.[0]} recomputed=${expected}`);
}

// ---------- 7. Hydrate defaults ----------
{
  const s = createFreshGameState(53);
  const restored = hydrateGameState(serializeGameState(s, Date.now()));
  check('hydrate: preferredVenueCubeId defaults null', restored.citizens.every((c) => c.preferredVenueCubeId === null || c.preferredVenueCubeId === undefined));
  check('hydrate: needHistory7 is an array', restored.citizens.every((c) => Array.isArray(c.needHistory7)));
}

console.log(`\n==== NEEDS RESULT: ${pass} passed, ${fail} failed ====`);
if (failures.length) console.log('failures:', failures.join(' | '));
