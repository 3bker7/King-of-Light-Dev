// V3.1695 — building-alert summary printed the 11-99 counted
// form for every count: «3 تنبيهًا على 2 قطعة؛ هنا 3 تنبيهًا»
// and «عند 3 حليفًا», while Arabic 3-10 takes the plural
// («3 تنبيهات», «3 حلفاء») and 2 the dual («قطعتان») via the
// V3.1689 countedNounAr helper. Display only.
import { readFileSync } from 'node:fs';
import { buildingAlertProblemCauseFixView } from '../src/game/buildingAlerts';
import { createFreshGameState, gameReducer } from '../src/game/gameState';
import { createSeededRng } from '../src/game/rng';
import { GAME_VERSION } from '../src/game/updateGuard';

let pass = 0, fail = 0;
const ok = (n: string, c: boolean, d = '') => {
  c ? pass++ : fail++;
  console.log(`${c ? 'PASS' : 'FAIL'} ${n}${c ? '' : ' ' + d}`);
};
const words = (s: string) =>
  s.split(/\s+/).filter((w) => /[\p{L}\p{N}]/u.test(w)).length;

ok('version bumped', Number(GAME_VERSION.split('.')[1]) >= 1695, GAME_VERSION);
const runTests = readFileSync('scripts/run-tests.mjs', 'utf8');
ok('guard in curated list',
  runTests.includes("'tests/v31695-building-alerts-counted-noun-test.ts'"));

const alert = (kind: string, cubeId: number) => ({ kind, cubeId } as never);

// 3 alerts on 2 cubes, all 3 on the selected cube, 3 allies.
const view = buildingAlertProblemCauseFixView({
  alerts: [alert('degraded', 1), alert('unstaffed', 1), alert('shortage', 1)],
  selectedCubeId: 1,
  alliedCount: 3,
});
const joined = view.linesAr.join('\n');
ok('3 alerts plural, 1 cube singular, here 3 plural',
  joined.includes('3 تنبيهات على 1 قطعة؛ هنا 3 تنبيهات'), joined);
ok('kind counts singular each',
  joined.includes('صيانة 1 تنبيه · طاقم 1 تنبيه · مدخل 1 تنبيه'), joined);
ok('zero kind counts singular',
  joined.includes('استثمار 0 تنبيه · خاص 0 تنبيه'), joined);
ok('3 allies plural', joined.includes('عند 3 حلفاء'), joined);

// 11 alerts on 2 cubes, 2 selected, 2 allies: accusative + dual.
const many = Array.from({ length: 11 }, (_, i) =>
  alert('degraded', i < 2 ? 7 : 8));
const view2 = buildingAlertProblemCauseFixView({
  alerts: many, selectedCubeId: 7, alliedCount: 2,
});
const joined2 = view2.linesAr.join('\n');
ok('11 alerts accusative, 2 cubes dual, here 2 dual',
  joined2.includes('11 تنبيهًا على 2 قطعتان؛ هنا 2 تنبيهان'), joined2);
ok('11 kind count accusative',
  joined2.includes('صيانة 11 تنبيهًا'), joined2);
ok('2 allies dual', joined2.includes('عند 2 حليفان'), joined2);

ok('lines under 12 words',
  [...view.linesAr, ...view2.linesAr].every((l) => words(l) < 12),
  [...view.linesAr, ...view2.linesAr].join(' | '));

let sim = createFreshGameState(Date.UTC(2026, 11, 20, 12), 7,
  createSeededRng(7));
for (let i = 0; i < 60; i++) sim = gameReducer(sim, { type: 'TICK' });
ok('60-tick simulation sound',
  Number.isFinite(sim.gold) && sim.citizens.length > 0,
  `gold=${sim.gold} pop=${sim.citizens.length}`);

console.log(`v31695-building-alerts-counted-noun: ${pass}/${pass + fail}`);
if (fail > 0) process.exit(1);
