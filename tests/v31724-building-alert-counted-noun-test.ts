// V3.1724 — building-alert detail printed one fixed counted
// form for every worker/unit/retry count («يحتاج 2 عامل»,
// «بالمخزن 3 وحدة — ينقص 2 وحدة», «المسجلة 3 مرة»), while
// the counted noun 3-10 takes the plural and 2 the dual.
// Now via countedNounAr («2 عاملان», «3 وحدات», «3 مرات»).
// Display only.
import { readFileSync } from 'node:fs';
import { deriveBuildingAlerts } from '../src/game/buildingAlerts';
import {
  timesCountAr, unitsCountAr, workersCountAr,
} from '../src/game/countNounAr';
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

ok('version bumped', Number(GAME_VERSION.split('.')[1]) >= 1724, GAME_VERSION);
const runTests = readFileSync('scripts/run-tests.mjs', 'utf8');
ok('guard in curated list',
  runTests.includes("'tests/v31724-building-alert-counted-noun-test.ts'"));

ok('workers 1/2/3/11',
  workersCountAr(1) === '1 عامل' && workersCountAr(2) === '2 عاملان'
  && workersCountAr(3) === '3 عمال' && workersCountAr(11) === '11 عاملًا');
ok('units 2/3/11',
  unitsCountAr(2) === '2 وحدتان' && unitsCountAr(3) === '3 وحدات'
  && unitsCountAr(11) === '11 وحدة');
ok('times 2/3/11',
  timesCountAr(2) === '2 مرتان' && timesCountAr(3) === '3 مرات'
  && timesCountAr(11) === '11 مرة');

const state = createFreshGameState(Date.UTC(2026, 11, 20, 12), 7,
  createSeededRng(7));
const base = {
  citizens: state.citizens,
  landRequests: [],
  gold: 999,
  prices: state.prices,
  population: state.population,
  totalMonths: 24,
};

// Unstaffed farm: needs 2 workers, none seated.
const farm = state.cubes.find((c) => c.owner === 'player')!;
farm.themeId = 'farm';
farm.secondThemeId = null;
farm.degraded = false;
farm.shortage = null;
farm.secondShortage = null;
farm.privateOwnerId = null;
const unstaffed = deriveBuildingAlerts({
  ...base, cubes: [farm], warehouse: state.warehouse,
}).find((a) => a.kind === 'unstaffed')!;
ok('unstaffed needs dual workers',
  unstaffed.detailAr.includes('يحتاج 2 عاملان ليعمل'), unstaffed.detailAr);
ok('unstaffed missing dual workers',
  unstaffed.detailAr.includes('ينقص\n2 عاملان بالضبط'), unstaffed.detailAr);

// Shortage mill: wheat need 2, stock 0 -> dual missing;
// bakery flour stock 3 -> plural stock.
const mill = state.cubes.find(
  (c) => c.owner === 'player' && c.id !== farm.id)!;
mill.themeId = 'mill';
mill.secondThemeId = null;
mill.degraded = false;
mill.shortage = 'no_wheat';
mill.secondShortage = null;
mill.privateOwnerId = null;
const shortage = deriveBuildingAlerts({
  ...base, cubes: [mill],
  warehouse: { ...state.warehouse, wheat: 0 },
}).find((a) => a.kind === 'shortage')!;
ok('shortage missing dual units',
  shortage.detailAr.includes('ينقص 2 وحدتان'), shortage.detailAr);

const bakery = state.cubes.find(
  (c) => c.owner === 'player' && c.id !== farm.id && c.id !== mill.id)!;
bakery.themeId = 'bakery';
bakery.secondThemeId = null;
bakery.degraded = false;
bakery.shortage = 'no_flour';
bakery.secondShortage = null;
bakery.privateOwnerId = null;
const stocked = deriveBuildingAlerts({
  ...base, cubes: [bakery],
  warehouse: { ...state.warehouse, flour: 3, water: 0 },
}).find((a) => a.kind === 'shortage')!;
ok('shortage stock plural units',
  stocked.detailAr.includes('وبالمخزن 3 وحدات'), stocked.detailAr);

// Waiting private project: 3 recorded retries.
const plot = state.cubes.find(
  (c) => c.owner === 'player'
    && ![farm.id, mill.id, bakery.id].includes(c.id))!;
plot.themeId = null;
plot.secondThemeId = null;
plot.degraded = false;
plot.shortage = null;
plot.secondShortage = null;
plot.privateOwnerId = state.citizens[0].id;
plot.privateIntendedTheme = 'shop';
plot.privateBuildRetries = 3;
const waiting = deriveBuildingAlerts({
  ...base, cubes: [plot], warehouse: state.warehouse,
}).find((a) => a.kind === 'project_waiting')!;
ok('waiting retries plural times',
  waiting.detailAr.includes('محاولات البناء الفاشلة المسجلة 3 مرات'),
  waiting.detailAr);

const src = readFileSync('src/game/buildingAlerts.ts', 'utf8');
ok('no raw counted forms in alert face',
  !src.includes('} عامل') && !src.includes('} وحدة')
  && !src.includes('} مرة.'));

ok('every alert line under 12 words',
  [unstaffed, shortage, stocked, waiting]
    .every((a) => a.detailAr.split('\n').every((l) => words(l) < 12)));

let sim = createFreshGameState(Date.UTC(2026, 11, 20, 12), 7,
  createSeededRng(7));
for (let i = 0; i < 60; i++) {
  sim = gameReducer(sim, { type: 'TICK' } as never);
}
ok('60 ticks sound',
  Number.isFinite(sim.gold) && sim.population > 0,
  `gold=${sim.gold} pop=${sim.population}`);

console.log(`\n${pass} pass, ${fail} fail`);
process.exit(fail ? 1 : 0);
