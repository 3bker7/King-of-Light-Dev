// V3.2592 — no clothing claim from a paused factory.
// A private loss-making clothing factory is paused by the
// engine, yet beside a working weaver the advisor returned
// null (chain running), so deriveFirstStep ordered/filled
// a clothing shop with zero clothes coming. The gathering
// branch already loss-checked weaver/factory; the working-
// weaver branch did not. Open the paused factory instead.
import { readFileSync } from 'node:fs';
import * as advisor from '../src/game/advisor';
import { createFreshGameState, gameReducer }
  from '../src/game/gameState';
import { GAME_VERSION } from '../src/game/updateGuard';

let pass = 0, fail = 0;
const ok = (n: string, c: boolean, d = '') => {
  c ? pass++ : fail++;
  console.log(`${c ? 'PASS' : 'FAIL'} ${n}${c ? '' : ' ' + d}`);
};
const num = (v: string) => Number(v.replace('V3.', ''));
ok('version at least V3.2592', num(GAME_VERSION) >= 2592,
  GAME_VERSION);
ok('guard listed', readFileSync('scripts/run-tests.mjs', 'utf8')
  .includes(
    "'tests/v32592-advisor-clothing-loss-factory-claim-test.ts'"));

const opportunity = (advisor as any).advisorClothingOpportunity;

function fixture(themes: string[], warehouse: any = {},
  stores: any = {}) {
  const s: any = createFreshGameState(
    Date.UTC(2026, 11, 24, 12), 4242);
  s.citizens = Array.from({ length: 14 }, (_, i) => ({
    ...s.citizens[i % s.citizens.length], id: i + 1,
    wealth: 5, wealthClass: 'unemployed', birthMonth: -29,
    jobCubeId: null, jobSlot: null, jobThemeId: null,
    employerId: null, cvFiled: true,
  }));
  s.population = 14;
  s.cubes = s.cubes.map((c: any) =>
    c.themeId === 'palace'
      ? { ...c, secondThemeId: null }
      : { ...c, themeId: null, secondThemeId: null,
          degraded: false, privateOwnerId: null });
  themes.forEach((theme, i) => {
    const cube = s.cubes.find((c: any) => c.id === 128 + i);
    Object.assign(cube, { themeId: theme,
      secondThemeId: null, degraded: false, owner: 'player' });
  });
  s.warehouse = { ...s.warehouse, water: 500, crops: 0,
    cotton: 0, flax: 0, wool: 0, cloth: 0, clothes: 0,
    ...warehouse };
  s.chains = { ...(s.chains ?? {}), stores, jobs: [],
    progress: {} };
  s.prices = {};
  return s;
}
const opp = (s: any, needing = 8) => opportunity?.({
  cubes: s.cubes, citizens: s.citizens,
  population: s.population, warehouse: s.warehouse,
  chains: s.chains, stores: s.chains.stores,
  prices: s.prices,
}, needing);
const seatPrivate = (s: any, cubeId: number, theme: string) => {
  s.cubes.find((c: any) => c.id === cubeId).privateOwnerId = 14;
  Object.assign(s.citizens[0], { employerId: 14,
    jobCubeId: cubeId, jobThemeId: theme, jobSlot: 0 });
};

// The defect: working weaver + seated private loss factory,
// zero ready clothes — never null (shop order/fill claim).
let s = fixture(['weaver', 'clothing_factory'], {},
  { '128:0': { cotton: 2 } });
seatPrivate(s, 129, 'clothing_factory');
s.prices = { cloth: 100, clothes: 1, cotton: 1, flax: 1,
  wool: 1 };
let o = opp(s);
ok('loss factory beside working weaver opens, never shop',
  !!o && o.cubeId === 129 &&
  o.themeId === 'clothing_factory', JSON.stringify(o));

// Same paused factory, cloth already dispatching: still open.
s = fixture(['weaver', 'clothing_factory'], { cotton: 5 },
  { '128:0': { cloth: 2 } });
seatPrivate(s, 129, 'clothing_factory');
s.prices = { cloth: 100, clothes: 1, cotton: 1, flax: 1,
  wool: 1 };
o = opp(s);
ok('loss factory with cloth dispatch opens',
  !!o && o.cubeId === 129, JSON.stringify(o));

// Honest running kept: working weaver + crown factory.
s = fixture(['weaver', 'clothing_factory'], {},
  { '128:0': { cotton: 2 } });
ok('working weaver feeding crown factory is running',
  opp(s) === null, JSON.stringify(opp(s)));

// A second factory really working covers the paused one.
s = fixture(['weaver', 'clothing_factory',
  'clothing_factory'], {},
  { '128:0': { cotton: 2 }, '130:0': { cloth: 2 } });
seatPrivate(s, 129, 'clothing_factory');
s.prices = { cloth: 100, clothes: 1, cotton: 1, flax: 1,
  wool: 1 };
ok('working second factory covers paused one',
  opp(s) === null, JSON.stringify(opp(s)));

// Private factory at a profit: chain running, no false open.
s = fixture(['weaver', 'clothing_factory'], {},
  { '128:0': { cotton: 2 } });
seatPrivate(s, 129, 'clothing_factory');
s.prices = { cloth: 1, clothes: 100, cotton: 1, flax: 1,
  wool: 1 };
ok('profitable private factory chain running',
  opp(s) === null, JSON.stringify(opp(s)));

// Face law: the opened line stays under 12 words.
s = fixture(['weaver', 'clothing_factory'], {},
  { '128:0': { cotton: 2 } });
seatPrivate(s, 129, 'clothing_factory');
s.prices = { cloth: 100, clothes: 1, cotton: 1, flax: 1,
  wool: 1 };
o = opp(s);
ok('opened line under 12 words', !!o &&
  [o.titleAr, o.reasonAr, o.buttonAr]
    .every((line: string) =>
      line.split(/\s+/).length < 12), JSON.stringify(o));

let sim: any = createFreshGameState(1_700_000_000_000, 4242);
for (let i = 0; i < 60; i++)
  sim = gameReducer(sim, { type: 'TICK' } as any);
ok('60 tick simulation sound',
  Number.isFinite(sim.gold) && sim.population >= 0,
  `gold=${sim.gold} pop=${sim.population}`);

console.log(`\n${pass} passed, ${fail} failed`);
if (fail) process.exit(1);
