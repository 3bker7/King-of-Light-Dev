// V3.1657 — food score is 0..100 (card food line named «من 100»
// in V3.1656, variety allowance named «+5 نقطة» in the kingdom
// food view), but the citizen-card food-effect lines printed the
// variety bonus and the 7-day mean as bare numbers. Name
// «نقطة» / «من 100». Display only.
import { readFileSync } from 'node:fs';
import { createFreshGameState, gameReducer } from '../src/game/gameState';
import { citizenFoodEffectView } from '../src/game/needs';
import { GAME_VERSION } from '../src/game/updateGuard';
import type { Citizen, Cube, GameState, Warehouse } from '../src/game/types';

let pass = 0, fail = 0;
const ok = (n: string, c: boolean, d = '') => {
  c ? pass++ : fail++;
  console.log(`${c ? 'PASS' : 'FAIL'} ${n}${c ? '' : ' ' + d}`);
};
const words = (s: string) =>
  s.split(/\s+/).filter((w) => /[\p{L}\p{N}]/u.test(w)).length;

ok('version bumped', Number(GAME_VERSION.split('.')[1]) >= 1657, GAME_VERSION);
const runTests = readFileSync('scripts/run-tests.mjs', 'utf8');
ok('guard in curated list',
  runTests.includes("'tests/v31657-food-effect-points-test.ts'"));

const citizen = (patch: Partial<Citizen> = {}): Citizen => ({
  id: 1, householdId: 1, birthMonth: -30, jobThemeId: null,
  needHistory7: [], foodPantry: {},
  attrs: { physical: 50, professional: 50, social: 50, health: 50, intelligence: 50 },
  ...patch,
} as Citizen);
const state = (c: Citizen, warehouse: Partial<Warehouse> = {}, cubes: Cube[] = []) =>
  ({ warehouse, population: 1, citizens: [c], totalMonths: 0, cubes } as Pick<GameState, 'warehouse' | 'population' | 'citizens' | 'totalMonths' | 'cubes'>);

// Variety bonus names its points.
const pantryCitizen = citizen({ foodPantry: { fish: 2, crops: 2, wheat: 2 } as Citizen['foodPantry'] });
const pantry = citizenFoodEffectView(pantryCitizen, state(pantryCitizen));
ok('variety bonus is +10', pantry.varietyBonus === 10, `${pantry.varietyBonus}`);
ok('variety bonus names points',
  pantry.linesAr.some((l) => /بيزوّد غذاؤه \+10 نقطة/.test(l)),
  pantry.linesAr.join(' | '));

// 7-day mean names its scale in all three work-effect branches.
const branches: Array<[string, Citizen]> = [
  ['hungry', citizen({ needHistory7: [0, 0, 0, 0, 0, 0, 0] })],
  ['fed', citizen({ needHistory7: [80, 80, 80] })],
  ['thriving', citizen({ needHistory7: [100, 100, 100] })],
];
for (const [name, c] of branches) {
  const view = citizenFoodEffectView(c, state(c));
  ok(`${name} mean names scale`,
    view.linesAr.some((l) => /متوسط \d+ من 100/.test(l)),
    view.linesAr.join(' | '));
  ok(`${name} lines under 12 words`,
    view.linesAr.every((l) => l.split('\n').every((s) => words(s) < 12)),
    view.linesAr.join(' | '));
}
ok('pantry lines under 12 words',
  pantry.linesAr.every((l) => l.split('\n').every((s) => words(s) < 12)),
  pantry.linesAr.join(' | '));

let t = createFreshGameState(21);
for (let i = 0; i < 60; i++) t = gameReducer(t, { type: 'TICK' } as never);
ok('60 ticks sound', Number.isFinite(t.gold) && t.population >= 0,
  `${t.gold}/${t.population}`);

console.log(`\n${pass} pass, ${fail} fail`);
if (fail > 0) process.exit(1);
