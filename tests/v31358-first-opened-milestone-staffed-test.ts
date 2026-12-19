// V3.1358 — the chronicle milestones «افتُتح أول متجر» and
// «افتُتحت أول مدرسة» recorded the moment the building stood,
// crew or no crew: a shop with no seller and a school with no
// teacher were written into the kingdom record as OPENED while
// serving nobody — the staff-truth law proved for selling and
// teaching (V3.1309/V3.1310) and applied to the welfare goal in
// V3.1357. «Opened» now means actually working: crew seated and
// not maintenance-stopped. «بُني أول مسجد» / «حُفر أول بئر» are
// built/dug claims and keep counting standing as before.
import { readFileSync } from 'node:fs';
import { createFreshGameState, gameReducer } from '../src/game/gameState';
import { GAME_VERSION } from '../src/game/updateGuard';
import type { GameState } from '../src/game/types';

let pass = 0, fail = 0;
const ok = (n: string, c: boolean, d = '') => {
  c ? pass++ : fail++;
  console.log(`${c ? 'PASS' : 'FAIL'} ${n}${c ? '' : ' ' + d}`);
};

ok('version bumped', Number(GAME_VERSION.split('.')[1]) >= 1358, GAME_VERSION);
const runTests = readFileSync('scripts/run-tests.mjs', 'utf8');
ok('guard in curated list',
  runTests.includes("'tests/v31358-first-opened-milestone-staffed-test.ts'"));

const NOW = 1_767_225_600_000;
const fresh = createFreshGameState(NOW, NOW);
const ownedIds = fresh.cubes.filter((c) => c.owner === 'player')
  .map((c) => c.id);
const has = (s: GameState, id: string) =>
  (s.chronicle ?? []).some((e) => e.id === id);

// Shop + school + mosque + well standing, nobody in the kingdom
// to crew the shop or the school.
const themes = ['shop', 'school', 'mosque', 'well'];
const crewless: GameState = {
  ...fresh,
  population: 0,
  citizens: [],
  chronicle: undefined,
  cubes: fresh.cubes.map((c) => {
    const i = ownedIds.indexOf(c.id);
    return i >= 0 && i < themes.length
      ? { ...c, themeId: themes[i] as never, secondThemeId: null, degraded: false }
      : { ...c, themeId: null, secondThemeId: null };
  }),
};
const crewlessAfter = gameReducer(crewless, { type: 'TICK' });
ok('crewless shop is not recorded as opened',
  !has(crewlessAfter, 'first_shop'),
  JSON.stringify(crewlessAfter.chronicle ?? null));
ok('teacherless school is not recorded as opened',
  !has(crewlessAfter, 'first_school'),
  JSON.stringify(crewlessAfter.chronicle ?? null));
ok('built mosque still records (built claim, no crew by design)',
  has(crewlessAfter, 'first_mosque'),
  JSON.stringify(crewlessAfter.chronicle ?? null));
ok('dug well still records (dug claim)',
  has(crewlessAfter, 'first_well'),
  JSON.stringify(crewlessAfter.chronicle ?? null));

// Same buildings with real crew seated: seller + teacher.
const crew = fresh.citizens.slice(0, 2).map((c, i) => ({
  ...c,
  jobCubeId: ownedIds[i],
  jobSlot: 0 as const,
  jobThemeId: themes[i] as never,
  cvFiled: false,
}));
const staffed: GameState = {
  ...crewless,
  population: crew.length,
  citizens: crew,
};
const staffedAfter = gameReducer(staffed, { type: 'TICK' });
ok('staffed shop records as opened',
  has(staffedAfter, 'first_shop'),
  JSON.stringify(staffedAfter.chronicle ?? null));
ok('staffed school records as opened',
  has(staffedAfter, 'first_school'),
  JSON.stringify(staffedAfter.chronicle ?? null));

// Crew seated but maintenance-stopped: opened for nobody.
const degraded: GameState = {
  ...staffed,
  cubes: staffed.cubes.map((c) =>
    c.id === ownedIds[0] || c.id === ownedIds[1]
      ? { ...c, degraded: true } : c),
};
const degradedAfter = gameReducer(degraded, { type: 'TICK' });
ok('degraded shop/school not recorded as opened',
  !has(degradedAfter, 'first_shop') && !has(degradedAfter, 'first_school'),
  JSON.stringify(degradedAfter.chronicle ?? null));

// One-minute simulation: 60 ticks stay sound.
let sim: GameState = fresh;
for (let i = 0; i < 60; i++) sim = gameReducer(sim, { type: 'TICK' });
ok('60 ticks sound', sim.population >= 0 && Number.isFinite(sim.gold),
  `pop=${sim.population} gold=${sim.gold}`);

console.log(`\n${pass}/${pass + fail} passed`);
if (fail > 0) process.exit(1);
