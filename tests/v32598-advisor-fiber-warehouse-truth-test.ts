// V3.2598 — warehouse fiber is not «عندك ألياف» for a
// crown weaver. fiberTotal added central-warehouse stock
// and every fiber job regardless of destination: cotton 2
// sitting in the warehouse (no broker leg exists for
// cotton/flax; only a private weaver pulls the warehouse,
// wool only via broker restock) ordered a weaver with
// «عندك ألياف، النسيج يعمل قماشًا» while the new crown
// weaver could never receive it. Same destination blindness
// V3.2595 fixed for clothTotal.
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
ok('version at least V3.2598', num(GAME_VERSION) >= 2598,
  GAME_VERSION);
ok('guard listed', readFileSync('scripts/run-tests.mjs', 'utf8')
  .includes(
    "'tests/v32598-advisor-fiber-warehouse-truth-test.ts'"));

const opportunity = (advisor as any).advisorClothingOpportunity;

function fixture(themes: string[], warehouse: any = {},
  stores: any = {}, jobs: any[] = []) {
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
  s.chains = { ...(s.chains ?? {}), stores, jobs,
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
const job = (resource: string, amount: number,
  toKey: string, toCubeId: number) => ({
  id: 1, resource, amount, fromKey: '140:0', toKey,
  fromCubeId: 140, toCubeId, departTick: 0, arriveTick: 1,
});

// Warehouse fiber alone never orders a crown weaver.
let s = fixture([], { cotton: 2 });
let o = opp(s);
ok('warehouse cotton 2 orders gather, not weaver',
  !!o && o.themeId === 'flax_farm', JSON.stringify(o));

s = fixture(['clothing_factory'], { flax: 2 });
o = opp(s);
ok('warehouse flax 2 + factory orders gather',
  !!o && o.themeId === 'flax_farm', JSON.stringify(o));

s = fixture([], { wool: 2 });
o = opp(s);
ok('warehouse wool 2, no broker, orders gather',
  !!o && o.themeId === 'flax_farm', JSON.stringify(o));

// Jobs bound for a private warehouse building or the
// central warehouse land where no crown weaver pulls.
s = fixture(['warehouse_bldg'], {}, {},
  [job('cotton', 2, '128:0', 128)]);
o = opp(s);
ok('cotton job to warehouse building orders gather',
  !!o && o.themeId === 'flax_farm', JSON.stringify(o));

s = fixture([], {}, {}, [job('flax', 2, 'warehouse', 140)]);
o = opp(s);
ok('flax job to central warehouse orders gather',
  !!o && o.themeId === 'flax_farm', JSON.stringify(o));

// Honest legs keep ordering the weaver.
s = fixture(['shop'], { wool: 2 });
o = opp(s);
ok('broker + warehouse wool still orders weaver',
  !!o && o.themeId === 'weaver', JSON.stringify(o));

s = fixture(['cotton_farm'], { water: 0 },
  { '128:0': { cotton: 2 } });
o = opp(s);
ok('farm-store cotton 2 still orders weaver',
  !!o && o.themeId === 'weaver', JSON.stringify(o));

s = fixture(['cotton_farm'], { water: 0 }, {},
  [job('cotton', 2, '128:0', 128)]);
o = opp(s);
ok('cotton job to standing farm still orders weaver',
  !!o && o.themeId === 'weaver', JSON.stringify(o));

// Private weaver pull leg unchanged (pending, null).
s = fixture(['weaver', 'clothing_factory'], { cotton: 2 });
s.cubes.find((c: any) => c.id === 128).privateOwnerId = 14;
Object.assign(s.citizens[0], { employerId: 14,
  jobCubeId: 128, jobThemeId: 'weaver', jobSlot: 0 });
s.prices = { cotton: 1, flax: 1, wool: 1, cloth: 100 };
ok('private weaver pulls warehouse cotton',
  opp(s) === null, JSON.stringify(opp(s)));

let sim: any = createFreshGameState(1_700_000_000_000, 4242);
for (let i = 0; i < 60; i++)
  sim = gameReducer(sim, { type: 'TICK' } as any);
ok('60 tick simulation sound',
  Number.isFinite(sim.gold) && sim.population >= 0,
  `gold=${sim.gold} pop=${sim.population}`);

console.log(`\n${pass} passed, ${fail} failed`);
if (fail) process.exit(1);
