// V3.2594 — split fiber is not a weaver recipe.
// fiberDispatch summed one kind across every source store
// and every job, regardless of destination: cotton 1+1 in
// two weaver stores, a warehouse-bound cotton job, and
// sheep wool 1 + a warehouse-bound wool job (no broker)
// all returned null, so the advisor ordered/filled a
// clothing shop while no single weaver could ever receive
// the recipe's 2 of one kind. Reachable fiber must be
// counted per staffed weaver and destination.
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
ok('version at least V3.2594', num(GAME_VERSION) >= 2594,
  GAME_VERSION);
ok('guard listed', readFileSync('scripts/run-tests.mjs', 'utf8')
  .includes(
    "'tests/v32594-advisor-fiber-dispatch-truth-test.ts'"));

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

// The three proven false-null shapes.
let s = fixture(['weaver', 'weaver', 'clothing_factory'],
  {}, { '128:0': { cotton: 1 }, '129:0': { cotton: 1 } });
let o = opp(s);
ok('cotton 1+1 in two weavers never orders shop',
  !!o && o.cubeId === 128 && o.themeId === 'weaver',
  JSON.stringify(o));

s = fixture(['weaver', 'clothing_factory'], {}, {},
  [job('cotton', 2, 'warehouse', 140)]);
o = opp(s);
// V3.2598: warehouse-bound fiber never reaches a crown
// weaver, so gather is the honest next step, not opening it.
ok('warehouse-bound cotton job never orders shop',
  !!o && o.themeId === 'flax_farm',
  JSON.stringify(o));

s = fixture(['sheep_pasture', 'weaver', 'clothing_factory'],
  {}, { '128:0': { wool: 1 } },
  [job('wool', 1, 'warehouse', 140)]);
o = opp(s);
ok('sheep wool + warehouse job, no broker, never shop',
  !!o && o.cubeId === 128 && o.themeId === 'sheep_pasture',
  JSON.stringify(o));

// Honest reachable fiber stays pending production (null).
s = fixture(['weaver', 'clothing_factory'], {},
  { '128:0': { cotton: 1 } },
  [job('cotton', 1, '128:0', 128)]);
ok('own 1 + inbound 1 to same weaver is pending',
  opp(s) === null, JSON.stringify(opp(s)));

s = fixture(['cotton_farm', 'weaver', 'clothing_factory'],
  { water: 0 },
  { '128:0': { cotton: 1 }, '129:0': { cotton: 1 } });
ok('dry farm store 1 + weaver own 1 is pending',
  opp(s) === null, JSON.stringify(opp(s)));

s = fixture(['cotton_farm', 'cotton_farm', 'weaver',
  'clothing_factory'], { water: 0 },
  { '128:0': { cotton: 1 }, '129:0': { cotton: 1 } });
ok('two farm stores 1+1 to one weaver is pending',
  opp(s) === null, JSON.stringify(opp(s)));

s = fixture(['sheep_pasture', 'shop', 'weaver',
  'clothing_factory'], {}, { '128:0': { wool: 1 } },
  [job('wool', 1, '129:0', 129)]);
ok('sheep wool + wool job to broker shop is pending',
  opp(s) === null, JSON.stringify(opp(s)));

// Private pull and broker warehouse wool keep their legs.
s = fixture(['weaver', 'clothing_factory'], { cotton: 2 });
s.cubes.find((c: any) => c.id === 128).privateOwnerId = 14;
Object.assign(s.citizens[0], { employerId: 14,
  jobCubeId: 128, jobThemeId: 'weaver', jobSlot: 0 });
s.prices = { cotton: 1, flax: 1, wool: 1, cloth: 100 };
ok('private weaver pulls warehouse cotton',
  opp(s) === null, JSON.stringify(opp(s)));

s = fixture(['shop', 'weaver', 'clothing_factory'],
  { wool: 2 });
ok('broker restocks warehouse wool toward weaver',
  opp(s) === null, JSON.stringify(opp(s)));

// Split kinds never mix into a recipe.
s = fixture(['cotton_farm', 'weaver', 'clothing_factory'],
  { water: 0 },
  { '128:0': { cotton: 1 }, '129:0': { flax: 1 } });
o = opp(s);
ok('cotton 1 + flax 1 opens dry farm, never shop',
  !!o && o.cubeId === 128 && o.themeId === 'cotton_farm',
  JSON.stringify(o));

// No convergence across weavers, private pull included.
s = fixture(['weaver', 'weaver', 'clothing_factory'], {},
  { '129:0': { cotton: 1 } },
  [job('cotton', 1, '128:0', 128)]);
o = opp(s);
ok('job to weaver A + own 1 in weaver B never shop',
  !!o && o.themeId === 'weaver', JSON.stringify(o));

s = fixture(['weaver', 'weaver', 'clothing_factory'],
  { cotton: 1 }, { '129:0': { cotton: 1 } });
s.cubes.find((c: any) => c.id === 128).privateOwnerId = 14;
Object.assign(s.citizens[0], { employerId: 14,
  jobCubeId: 128, jobThemeId: 'weaver', jobSlot: 0 });
s.prices = { cotton: 1, flax: 1, wool: 1, cloth: 100 };
o = opp(s);
ok('private warehouse 1 + other weaver 1 never shop',
  !!o && o.themeId === 'weaver', JSON.stringify(o));

// Jobs addressed to a dispatching source ride onward.
s = fixture(['cotton_farm', 'weaver', 'clothing_factory'],
  { water: 0 }, {}, [job('cotton', 2, '128:0', 128)]);
ok('cotton job to cotton farm dispatches to weaver',
  opp(s) === null, JSON.stringify(opp(s)));

s = fixture(['sheep_pasture', 'weaver', 'clothing_factory'],
  {}, { '129:0': { wool: 1 } },
  [job('wool', 1, '128:0', 128)]);
ok('wool job to sheep + weaver own 1 is pending',
  opp(s) === null, JSON.stringify(opp(s)));

// Warehouse-bound jobs live only through private pull or
// broker restock, never for a crown weaver alone.
s = fixture(['weaver', 'clothing_factory'], {},
  { '128:0': { cotton: 1 } },
  [job('cotton', 1, 'warehouse', 140)]);
s.cubes.find((c: any) => c.id === 128).privateOwnerId = 14;
Object.assign(s.citizens[0], { employerId: 14,
  jobCubeId: 128, jobThemeId: 'weaver', jobSlot: 0 });
s.prices = { cotton: 1, flax: 1, wool: 1, cloth: 100 };
ok('private own 1 + warehouse job 1 pulls on arrival',
  opp(s) === null, JSON.stringify(opp(s)));

s = fixture(['shop', 'weaver', 'clothing_factory'], {},
  { '129:0': { wool: 1 } },
  [job('wool', 1, 'warehouse', 140)]);
ok('broker + weaver wool 1 + warehouse job 1 pending',
  opp(s) === null, JSON.stringify(opp(s)));

let sim: any = createFreshGameState(1_700_000_000_000, 4242);
for (let i = 0; i < 60; i++)
  sim = gameReducer(sim, { type: 'TICK' } as any);
ok('60 tick simulation sound',
  Number.isFinite(sim.gold) && sim.population >= 0,
  `gold=${sim.gold} pop=${sim.population}`);

console.log(`\n${pass} passed, ${fail} failed`);
if (fail) process.exit(1);
