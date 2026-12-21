// V3.2038 — citizen-food heavy-workers header printed fixed plural
// «أصحاب الشغل التقيل: 1 عامل» / «2 عاملان» / «11 عاملًا», while
// counted headers agree via countedVerbAr (V3.2013–V3.2037).
// Display only; no food need or frozen-economy number moves.
import { readFileSync } from 'node:fs';
import { countedVerbAr, workersCountAr } from '../src/game/countNounAr';
import { createFreshGameState, gameReducer } from '../src/game/gameState';
import { citizenFoodNeedVarietyEffectView } from '../src/game/needs';
import { createSeededRng } from '../src/game/rng';
import { GAME_VERSION } from '../src/game/updateGuard';
import type { Citizen, GameState } from '../src/game/types';

let pass = 0, fail = 0;
const ok = (n: string, c: boolean, d = '') => {
  c ? pass++ : fail++;
  console.log(`${c ? 'PASS' : 'FAIL'} ${n}${c ? '' : ' ' + d}`);
};

ok('version bumped', Number(GAME_VERSION.split('.')[1]) >= 2038, GAME_VERSION);
const runTests = readFileSync('scripts/run-tests.mjs', 'utf8');
ok('guard in curated list',
  runTests.includes(
    "'tests/v32038-heavy-workers-header-agreement-test.ts'"));

const header = (n: number) =>
  `${countedVerbAr(n, 'صاحب الشغل التقيل', 'صاحبا الشغل التقيل', 'أصحاب الشغل التقيل')}: ${workersCountAr(n)}`;
ok('header forms 0/1/2/3/11',
  header(0) === 'أصحاب الشغل التقيل: 0 عامل'
  && header(1) === 'صاحب الشغل التقيل: 1 عامل'
  && header(2) === 'صاحبا الشغل التقيل: 2 عاملان'
  && header(3) === 'أصحاب الشغل التقيل: 3 عمال'
  && header(11) === 'صاحب الشغل التقيل: 11 عاملًا',
  [0, 1, 2, 3, 11].map(header).join(' | '));

const T = Date.UTC(2026, 11, 21, 12);
const MONTH = 100;
const base = createFreshGameState(T, 11, createSeededRng(11));

// One quarry cube per heavy worker (slot 0), so every count is a
// real seated heavy crew, never a forged record.
const viewFor = (heavy: number) => {
  const cubes = base.cubes.map((c) => ({
    ...c, themeId: null, secondThemeId: null, degraded: false,
    privateOwnerId: null,
  }));
  const playerCubes = cubes.filter((c) => c.owner === 'player');
  const citizens: Citizen[] = [];
  for (let i = 0; i < heavy; i++) {
    const cube = playerCubes[i];
    cube.themeId = 'quarry';
    citizens.push({
      ...base.citizens[0],
      id: i + 1, householdId: i + 1,
      birthMonth: MONTH - 30,
      jobCubeId: cube.id, jobSlot: 0, jobThemeId: 'quarry',
      needHistory7: [], foodPantry: {},
    } as Citizen);
  }
  if (heavy === 0) {
    citizens.push({
      ...base.citizens[0],
      id: 1, householdId: 1, birthMonth: MONTH - 30,
      jobCubeId: null, jobSlot: 0, jobThemeId: null,
      needHistory7: [], foodPantry: {},
    } as Citizen);
  }
  const state = {
    ...base, cubes, citizens,
    population: citizens.length, totalMonths: MONTH, hungerFlag: false,
  } as GameState;
  return citizenFoodNeedVarietyEffectView(state, 1);
};

for (const n of [0, 1, 2, 3]) {
  const view = viewFor(n);
  ok(`heavy header agrees at ${n}`,
    view.heavyCount === n && view.linesAr.includes(header(n)),
    `heavy=${view.heavyCount} ` +
      JSON.stringify(view.linesAr.filter((l) => l.includes('التقيل'))));
  ok(`food lines under 12 words at ${n}`,
    view.linesAr.every((l) =>
      l.split(/\s+/).filter(Boolean).length < 12));
}

const src = readFileSync('src/game/needs.ts', 'utf8');
ok('source counts heavy header',
  src.includes(
    "countedVerbAr(heavyCount, 'صاحب الشغل التقيل', 'صاحبا الشغل التقيل', 'أصحاب الشغل التقيل')"));
ok('no fixed plural header left',
  !src.includes('`أصحاب الشغل التقيل: ${workersCountAr(heavyCount)}`'));

let sim: any = createFreshGameState(T, 11, createSeededRng(11));
for (let i = 0; i < 60; i++) sim = gameReducer(sim, { type: 'TICK' } as never);
ok('60 ticks sound', Number.isFinite(sim.gold) && sim.population >= 0,
  `gold=${sim.gold} pop=${sim.population}`);

console.log(fail === 0 ? `v32038 OK ${pass}/${pass}` : `v32038 ${fail} FAILS`);
process.exit(fail === 0 ? 0 : 1);
