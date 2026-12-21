// V3.1933 — the citizen food card printed coverage as a raw
// decimal ratio («تغطيته 0.73 من حاجته») with no percent sign,
// while sibling percent faces name ٪ (heavy-work need line in
// the same view). Coverage now reads as a whole percent derived
// from the same ratio («تغطيته 73٪ من حاجته»).
// Display only; the coverage ratio and no frozen-economy number
// changed.
import { readFileSync } from 'node:fs';
import { createFreshGameState, gameReducer } from '../src/game/gameState';
import { citizenFoodNeedVarietyEffectView } from '../src/game/needs';
import { createSeededRng } from '../src/game/rng';
import { GAME_VERSION } from '../src/game/updateGuard';
import type { Citizen, GameState, Warehouse } from '../src/game/types';

let pass = 0, fail = 0;
const ok = (n: string, c: boolean, d = '') => {
  c ? pass++ : fail++;
  console.log(`${c ? 'PASS' : 'FAIL'} ${n}${c ? '' : ' ' + d}`);
};
const words = (line: string) => line.split(/\s+/).filter(Boolean).length;

ok('version bumped', Number(GAME_VERSION.split('.')[1]) >= 1933, GAME_VERSION);
const runTests = readFileSync('scripts/run-tests.mjs', 'utf8');
ok('guard in curated list',
  runTests.includes("'tests/v31933-citizen-coverage-percent-test.ts'"));

const T = Date.UTC(2026, 11, 21, 12);
const MONTH = 100;
const base = createFreshGameState(T, 11, createSeededRng(11));
const cubes = base.cubes.map((c) => ({
  ...c, themeId: null, secondThemeId: null, degraded: false,
  privateOwnerId: null,
}));
const shopCube = cubes.find((c) => c.owner === 'player')!;
shopCube.themeId = 'shop';
const mk = (patch: Partial<Citizen>): Citizen => ({
  ...base.citizens[0],
  birthMonth: MONTH - 30,
  jobCubeId: null, jobSlot: 0, jobThemeId: null,
  needHistory7: [], foodPantry: {},
  attrs: { physical: 50, professional: 50, social: 50, health: 50, intelligence: 50 },
  ...patch,
} as Citizen);
const citizens = [
  mk({ id: 1, householdId: 1, jobCubeId: shopCube.id, jobThemeId: 'shop' }),
  mk({ id: 2, householdId: 2 }),
];

// Small reachable stock: coverage lands below the daily need, so
// the ratio is a raw decimal under 1 on the old face.
const warehouse = {
  ...base.warehouse,
  fish: 1, crops: 0, wheat: 0, fruit: 0, dates: 0, honey: 0,
  lamb: 0, beef: 0, bread: 0, water: 0,
} as Warehouse;
const state = {
  ...base, cubes, citizens, warehouse,
  population: 2, totalMonths: MONTH, hungerFlag: false,
} as GameState;
const view = citizenFoodNeedVarietyEffectView(state, 2);
ok('coverage ratio itself unchanged (display only)',
  view.citizenCoverage !== null && view.citizenCoverage > 0
    && view.citizenCoverage < 1,
  String(view.citizenCoverage));
const pct = Math.round((view.citizenCoverage ?? 0) * 100);
ok('coverage line names percent',
  view.linesAr.includes(`تغطيته ${pct}٪ من حاجته`),
  JSON.stringify(view.linesAr.filter((l) => l.includes('تغطيته'))));
ok('no raw decimal coverage left',
  !view.linesAr.some((l) => /تغطيته \d+\.\d+/.test(l)),
  JSON.stringify(view.linesAr.filter((l) => l.includes('تغطيته'))));

// Zero reachable: coverage reads 0٪, never a bare 0 ratio claim.
const lockedCubes = cubes.map((c) => ({ ...c, themeId: null, secondThemeId: null }));
const locked = citizenFoodNeedVarietyEffectView(
  { ...state, cubes: lockedCubes, warehouse: { ...warehouse, fish: 0 } } as GameState, 2,
);
ok('zero coverage names percent',
  locked.citizenCoverage === 0
    && locked.linesAr.includes('تغطيته 0٪ من حاجته'),
  JSON.stringify(locked.linesAr.filter((l) => l.includes('تغطيته'))));
ok('coverage lines under 12 words',
  [...view.linesAr, ...locked.linesAr]
    .filter((l) => l.includes('تغطيته'))
    .every((l) => words(l) < 12));

const src = readFileSync('src/game/needs.ts', 'utf8');
ok('source derives percent from the same ratio',
  src.includes('Math.round(citizenCoverage * 100)'),
  'percent derivation missing');
ok('no raw ratio template left in source',
  !src.includes('`تغطيته ${citizenCoverage} من حاجته`'),
  'raw ratio template left');

// 60 ticks stay sound.
let t = createFreshGameState(1767225600000, 11, createSeededRng(11));
for (let i = 0; i < 60; i++) t = gameReducer(t, { type: 'TICK' } as never);
ok('60 ticks sound', Number.isFinite(t.gold) && t.population >= 0,
  `gold=${t.gold} pop=${t.population}`);

console.log(fail === 0 ? `v31933 OK ${pass}/${pass}` : `v31933 ${fail} FAILS`);
process.exit(fail === 0 ? 0 : 1);
