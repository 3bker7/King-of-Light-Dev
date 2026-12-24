// V3.2595 — cloth/clothes jobs count only where they land.
// clothDispatch summed weaver stores + every cloth job
// regardless of destination, and readyClothes summed every
// clothes job: a warehouse-bound cloth job beside one cloth
// in a weaver store returned null (shop order/fill) while a
// crown factory could only ever receive 1 of the recipe 2,
// and clothes bound for a private warehouse building or a
// degraded clothing shop counted as ready for everyone.
// Reachable cloth is per staffed factory and destination;
// ready clothes are jobs addressed to the central warehouse
// or a standing factory/clothing shop.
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
ok('version at least V3.2595', num(GAME_VERSION) >= 2595,
  GAME_VERSION);
ok('guard listed', readFileSync('scripts/run-tests.mjs', 'utf8')
  .includes(
    "'tests/v32595-advisor-cloth-dispatch-truth-test.ts'"));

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

// Proven false-null shapes: destination-blind cloth jobs.
let s = fixture(['weaver', 'clothing_factory'], {},
  { '128:0': { cloth: 1 } },
  [job('cloth', 1, 'warehouse', 140)]);
let o = opp(s);
ok('weaver cloth 1 + warehouse job 1 never orders shop',
  !!o && o.themeId === 'flax_farm', JSON.stringify(o));

s = fixture(['weaver', 'clothing_factory'], {}, {},
  [job('cloth', 2, 'warehouse', 140)]);
o = opp(s);
ok('warehouse-bound cloth 2, crown factory, never shop',
  !!o && o.themeId === 'flax_farm', JSON.stringify(o));

s = fixture(['weaver', 'warehouse_bldg', 'clothing_factory'],
  {}, { '128:0': { cloth: 1 } },
  [job('cloth', 1, '129:0', 129)]);
o = opp(s);
ok('cloth job to private warehouse never orders shop',
  !!o && o.themeId === 'flax_farm', JSON.stringify(o));

s = fixture(['weaver', 'clothing_factory',
  'clothing_factory'], {}, { '128:0': { cloth: 1 } },
  [job('cloth', 1, '129:0', 129)]);
s.cubes.find((c: any) => c.id === 129).degraded = true;
o = opp(s);
ok('cloth job to degraded factory never orders shop',
  !!o && o.themeId === 'flax_farm', JSON.stringify(o));

// Proven false-ready shapes: destination-blind clothes jobs.
s = fixture(['warehouse_bldg'], {}, {},
  [job('clothes', 8, '128:0', 128)]);
o = opp(s);
ok('clothes to private warehouse are not ready for all',
  !!o && o.themeId === 'flax_farm', JSON.stringify(o));

s = fixture(['clothing_shop'], {}, {},
  [job('clothes', 8, '128:0', 128)]);
s.cubes.find((c: any) => c.id === 128).degraded = true;
o = opp(s);
ok('clothes to degraded shop are not ready for all',
  !!o && o.themeId === 'flax_farm', JSON.stringify(o));

// Honest convergence stays pending production (null).
s = fixture(['weaver', 'weaver', 'clothing_factory'], {},
  { '128:0': { cloth: 1 }, '129:0': { cloth: 1 } });
ok('cloth 1+1 in two weavers converges at factory',
  opp(s) === null, JSON.stringify(opp(s)));

s = fixture(['weaver', 'clothing_factory'], {},
  { '128:0': { cloth: 1 } },
  [job('cloth', 1, '129:0', 129)]);
ok('weaver cloth 1 + job to factory 1 is pending',
  opp(s) === null, JSON.stringify(opp(s)));

s = fixture(['weaver', 'clothing_factory'], {}, {},
  [job('cloth', 2, '129:0', 129)]);
ok('cloth job 2 addressed to factory is pending',
  opp(s) === null, JSON.stringify(opp(s)));

// Private factory pull leg keeps warehouse cloth honest.
s = fixture(['weaver', 'clothing_factory'], {},
  { '128:0': { cloth: 1 } },
  [job('cloth', 1, 'warehouse', 140)]);
s.cubes.find((c: any) => c.id === 129).privateOwnerId = 14;
Object.assign(s.citizens[0], { employerId: 14,
  jobCubeId: 129, jobThemeId: 'clothing_factory',
  jobSlot: 0 });
s.prices = { cloth: 1, clothes: 100 };
ok('private factory pulls warehouse cloth on arrival',
  opp(s) === null, JSON.stringify(opp(s)));

// Central-warehouse clothes never reach a crown shop.
s = fixture([], { clothes: 8 });
o = opp(s);
ok('warehouse clothes 8, no shop, never orders shop',
  !!o && o.themeId === 'flax_farm', JSON.stringify(o));

s = fixture(['clothing_shop'], { clothes: 8 });
o = opp(s);
ok('warehouse clothes beside crown shop never fills it',
  !!o && o.themeId === 'flax_farm', JSON.stringify(o));

s = fixture([], {}, {}, [job('clothes', 8, 'warehouse', 140)]);
o = opp(s);
ok('clothes job to warehouse, no private shop, not ready',
  !!o && o.themeId === 'flax_farm', JSON.stringify(o));

s = fixture([], { cloth: 2 });
o = opp(s);
ok('warehouse cloth alone never claims factory cloth',
  !!o && o.themeId === 'flax_farm', JSON.stringify(o));

// Honest ready clothes keep the shop step.
s = fixture(['clothing_shop'], { clothes: 8 });
s.cubes.find((c: any) => c.id === 128).privateOwnerId = 14;
ok('private clothing shop pulls warehouse clothes',
  opp(s) === null, JSON.stringify(opp(s)));

s = fixture(['weaver', 'clothing_factory'], {},
  { '128:0': { cloth: 1 }, '129:0': { cloth: 1 } });
ok('factory own cloth 1 + weaver cloth 1 is pending',
  opp(s) === null, JSON.stringify(opp(s)));

s = fixture(['clothing_shop'], {}, {},
  [job('clothes', 8, '128:0', 128)]);
ok('clothes job to standing clothing shop is ready',
  opp(s) === null, JSON.stringify(opp(s)));

let sim: any = createFreshGameState(1_700_000_000_000, 4242);
for (let i = 0; i < 60; i++)
  sim = gameReducer(sim, { type: 'TICK' } as any);
ok('60 tick simulation sound',
  Number.isFinite(sim.gold) && sim.population >= 0,
  `gold=${sim.gold} pop=${sim.population}`);

console.log(`\n${pass} passed, ${fail} failed`);
if (fail) process.exit(1);
