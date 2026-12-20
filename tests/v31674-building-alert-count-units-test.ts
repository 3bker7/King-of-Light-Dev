// V3.1674 — building-alert counts printed bare with no unit: the
// shortage exact line ended in naked stock/shortage numbers, the
// waiting-project retries were bare, and the problem/cause/fix
// summary glued bare kind counts and a bare allied count, while
// neighbouring lines name «وحدة»/«ذهب»/«مواطنًا». Name every unit.
// Display only.
import { readFileSync } from 'node:fs';
import { createFreshGameState, gameReducer } from '../src/game/gameState';
import { createSeededRng } from '../src/game/rng';
import {
  buildingAlertProblemCauseFixView,
  deriveBuildingAlerts,
} from '../src/game/buildingAlerts';
import { GAME_VERSION } from '../src/game/updateGuard';

let pass = 0, fail = 0;
const ok = (n: string, c: boolean, d = '') => {
  c ? pass++ : fail++;
  console.log(`${c ? 'PASS' : 'FAIL'} ${n}${c ? '' : ' ' + d}`);
};
const words = (s: string) =>
  s.split(/\s+/).filter((w) => /[\p{L}\p{N}]/u.test(w)).length;

ok('version bumped', Number(GAME_VERSION.split('.')[1]) >= 1674, GAME_VERSION);
const runTests = readFileSync('scripts/run-tests.mjs', 'utf8');
ok('guard in curated list',
  runTests.includes("'tests/v31674-building-alert-count-units-test.ts'"));

const state = createFreshGameState(Date.UTC(2026, 11, 20, 12), 7,
  createSeededRng(7));
const cube = state.cubes.find((c) => c.owner === 'player')!;
cube.themeId = 'bakery';
cube.secondThemeId = null;
cube.degraded = false;
cube.shortage = 'no_flour';
cube.secondShortage = null;
cube.privateOwnerId = null;
const warehouse = { ...state.warehouse, flour: 0, water: 0 };
const alerts = deriveBuildingAlerts({
  cubes: [cube],
  citizens: state.citizens,
  landRequests: [],
  gold: 999,
  prices: state.prices,
  population: state.population,
  totalMonths: 24,
  warehouse,
});
const shortage = alerts.find((a) => a.kind === 'shortage')!;
ok('shortage stock names units',
  shortage.detailAr.includes('وبالمخزن 0 وحدة'), shortage.detailAr);
ok('shortage missing names units',
  /ينقص \d+ وحدة/.test(shortage.detailAr), shortage.detailAr);
ok('shortage lines under 12 words',
  shortage.detailAr.split('\n').every((l) => words(l) < 12),
  shortage.detailAr);

// Waiting private project retries name «مرة».
const plot = state.cubes.find((c) => c.owner === 'player' && c.id !== cube.id)!;
plot.themeId = null;
plot.secondThemeId = null;
plot.degraded = false;
plot.shortage = null;
plot.secondShortage = null;
plot.privateOwnerId = state.citizens[0].id;
plot.privateIntendedTheme = 'shop';
plot.privateBuildRetries = 2;
const waitingAlerts = deriveBuildingAlerts({
  cubes: [plot],
  citizens: state.citizens,
  landRequests: [],
  gold: 999,
  prices: state.prices,
  population: state.population,
  totalMonths: 24,
  warehouse,
});
const waiting = waitingAlerts.find((a) => a.kind === 'project_waiting')!;
ok('waiting retries name times',
  waiting.detailAr.includes('محاولات البناء الفاشلة المسجلة 2 مرتان'),
  waiting.detailAr);

// Summary view: totals, here-count, kind counts, allied count.
const view = buildingAlertProblemCauseFixView({
  alerts: [...alerts, ...waitingAlerts],
  selectedCubeId: cube.id,
  alliedCount: 2,
});
const joined = view.linesAr.join('\n');
ok('summary total names alerts and plots',
  /\d+ تنبيه(ات|ًا|ان)? على \d+ قطع/.test(joined), joined);
ok('summary here-count names alerts',
  /هنا \d+ تنبيه(ات|ًا|ان)?/.test(joined), joined);
ok('summary kind counts name alerts',
  joined.includes('مدخل 1 تنبيه') && joined.includes('خاص 1 تنبيه'),
  joined);
ok('summary allied count names allies',
  joined.includes('2 حليفان'), joined);
ok('summary lines under 12 words',
  view.linesAr.every((l) => words(l) < 12), joined);

// 60-tick simulation stays sound.
let sim = createFreshGameState(Date.UTC(2026, 11, 20, 12), 7,
  createSeededRng(7));
for (let i = 0; i < 60; i++) sim = gameReducer(sim, { type: 'TICK' });
ok('60-tick simulation sound',
  Number.isFinite(sim.gold) && sim.citizens.length > 0,
  `gold=${sim.gold} pop=${sim.citizens.length}`);

console.log(`v31674-building-alert-count-units: ${pass}/${pass + fail}`);
if (fail) process.exit(1);
