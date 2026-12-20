// V3.1659 — citizen health is a 0..100 scale (rollBellStat and
// clampStat both bound it 0..100; the citizen card prints
// «score/100» and the food-need face names «درجة غذاؤه … من 100»
// and «+N نقطة في الدرجة»), but the drive rest line printed the
// bare health number and the food-need health-drag lines printed
// «صحته تحت 30» / «الدرجة ناقصة 10» with no scale or points.
// Name «من 100» / «نقطة». Display only.
import { readFileSync } from 'node:fs';
import { createFreshGameState, gameReducer } from '../src/game/gameState';
import { explainCitizenDrive } from '../src/game/decisions';
import { citizenFoodNeedVarietyEffectView } from '../src/game/needs';
import { GAME_VERSION } from '../src/game/updateGuard';

let pass = 0, fail = 0;
const ok = (n: string, c: boolean, d = '') => {
  c ? pass++ : fail++;
  console.log(`${c ? 'PASS' : 'FAIL'} ${n}${c ? '' : ' ' + d}`);
};
const words = (s: string) =>
  s.split(/\s+/).filter((w) => /[\p{L}\p{N}]/u.test(w)).length;

ok('version bumped', Number(GAME_VERSION.split('.')[1]) >= 1659, GAME_VERSION);
const runTests = readFileSync('scripts/run-tests.mjs', 'utf8');
ok('guard in curated list',
  runTests.includes("'tests/v31659-health-scale-test.ts'"));

// Drive rest line names the health scale (weak and very weak).
const base = createFreshGameState(21);
const mkCitizen = (health: number) => ({
  ...base.citizens[0],
  birthMonth: base.totalMonths - 10,
  spouseId: null,
  memories: [],
  foodPantry: { fish: 50, crops: 50, fruit: 50, dates: 50 },
  attrs: { ...base.citizens[0].attrs, health },
  traits: {
    ...base.citizens[0].traits,
    piety: 'lax', sociability: 'loner', ambition: 'content',
  },
});
for (const health of [20, 10]) {
  const citizen = mkCitizen(health) as never;
  const state = { ...base, citizens: [citizen] };
  const drive = explainCitizenDrive(citizen, state as never);
  ok(`rest drive top for health ${health}`,
    drive.topFactor === 'rest', `${drive.topFactor} ${drive.lineAr}`);
  ok(`rest line names scale for health ${health}`,
    drive.lineAr.includes(`(${health} من 100)`), drive.lineAr);
  ok(`rest lines under 12 words for health ${health}`,
    drive.lineAr.split('\n').every((s) => words(s) < 12), drive.lineAr);
}

// Food-need health-drag lines name scale and points.
const sick = mkCitizen(20) as never;
const view = citizenFoodNeedVarietyEffectView(
  { ...base, citizens: [sick], population: 1 } as never,
  (sick as { id: number }).id,
);
const lines = view.linesAr ?? [];
ok('health drag lines produced',
  lines.some((l) => l.includes('صحته')), lines.join(' | '));
ok('health threshold names scale',
  lines.includes('صحته تحت 30 من 100'), lines.join(' | '));
ok('health drag names points',
  lines.includes('الدرجة ناقصة 10 نقطة بسببها'), lines.join(' | '));
ok('health lines under 12 words',
  lines.filter((l) => l.includes('صحته') || l.includes('ناقصة'))
    .every((s) => words(s) < 12), lines.join(' | '));

let t = createFreshGameState(21);
for (let i = 0; i < 60; i++) t = gameReducer(t, { type: 'TICK' } as never);
ok('60 ticks sound', Number.isFinite(t.gold) && t.population >= 0,
  `${t.gold}/${t.population}`);

console.log(`\n${pass} pass, ${fail} fail`);
if (fail > 0) process.exit(1);
