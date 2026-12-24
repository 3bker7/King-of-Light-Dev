// V3.2591 — a full clothing crew is not a running
// clothing chain. Staffed themes alone made the advisor
// claim «النسيج شغال» / order or fill a clothing shop
// while the weaver/factory/gathering cycle could not run
// (owner advisor truth 2026-12-23: gather -> manufacture
// -> trade, every shown word backed by real logic).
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
ok('version at least V3.2591', num(GAME_VERSION) >= 2591,
  GAME_VERSION);
ok('guard listed', readFileSync('scripts/run-tests.mjs', 'utf8')
  .includes(
    "'tests/v32591-advisor-clothing-running-truth-test.ts'"));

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

// Split/insufficient fiber: no shop, no running claim.
let s = fixture(['weaver', 'clothing_factory'],
  { cotton: 1, flax: 1, wool: 1 });
let o = opp(s);
ok('split fiber 1+1+1 gathers, never shop/null',
  !!o && o.themeId === 'flax_farm' &&
  !o.reasonAr.includes('النسيج شغال'), JSON.stringify(o));

s = fixture(['weaver'], { cotton: 1 });
o = opp(s);
ok('one fiber does not claim weaver running',
  !!o && o.themeId === 'flax_farm' &&
  !o.reasonAr.includes('النسيج شغال'), JSON.stringify(o));

// V3.2598: warehouse cotton has no leg to a crown
// weaver, so opening it feeds nothing — gather instead.
s = fixture(['weaver', 'clothing_factory'], { cotton: 5 });
o = opp(s);
ok('warehouse fiber starved weaver gathers, no shop',
  !!o && o.themeId === 'flax_farm' &&
  !o.reasonAr.includes('النسيج شغال'), JSON.stringify(o));

// Weaver really working: factory next, claim is honest.
s = fixture(['weaver'], {}, { '128:0': { cotton: 2 } });
o = opp(s);
ok('working weaver orders factory with true claim',
  !!o && o.themeId === 'clothing_factory' &&
  o.reasonAr.includes('النسيج شغال'), JSON.stringify(o));

// Working weaver + staffed factory: chain running, shop ok.
s = fixture(['weaver', 'clothing_factory'], {},
  { '128:0': { cotton: 2 } });
ok('working weaver feeding factory is running',
  opp(s) === null, JSON.stringify(opp(s)));

// One cloth cannot run the factory: gather/manufacture first.
s = fixture(['clothing_factory'], { cloth: 1 });
o = opp(s);
ok('one cloth never orders/fills shop',
  !!o && o.themeId === 'flax_farm', JSON.stringify(o));

// Cloth in weaver store dispatches to staffed factory.
s = fixture(['weaver', 'clothing_factory'], {},
  { '128:0': { cloth: 2 } });
ok('cloth in weaver store reaches factory',
  opp(s) === null, JSON.stringify(opp(s)));

// Dry gathering + staffed downstream: open the dry farm.
s = fixture(['flax_farm', 'weaver', 'clothing_factory'],
  { water: 0 });
o = opp(s);
ok('dry flax chain opens farm, never shop',
  !!o && o.cubeId === 128 && o.themeId === 'flax_farm',
  JSON.stringify(o));

// Watered gathering + staffed downstream: chain running.
s = fixture(['flax_farm', 'weaver', 'clothing_factory']);
ok('watered flax chain running', opp(s) === null,
  JSON.stringify(opp(s)));

// Sheep with crops only in warehouse: its store is empty.
s = fixture(['sheep_pasture', 'weaver', 'clothing_factory'],
  { crops: 10 });
o = opp(s);
ok('sheep without store crops opens pasture',
  !!o && o.cubeId === 128 && o.themeId === 'sheep_pasture',
  JSON.stringify(o));

// Sheep fed in its own store: chain running.
s = fixture(['sheep_pasture', 'weaver', 'clothing_factory'],
  {}, { '128:0': { crops: 1 } });
ok('fed sheep chain running', opp(s) === null,
  JSON.stringify(opp(s)));

// Ready clothes short of the outfit-less: chain first.
s = fixture([], { clothes: 1 });
o = opp(s, 8);
ok('one ready outfit for eight gathers first',
  !!o && o.themeId === 'flax_farm', JSON.stringify(o));
// V3.2595: ready means sellable location (factory store),
// not stranded central-warehouse clothes.
s = fixture(['clothing_factory'], {},
  { '128:0': { clothes: 8 } });
ok('enough ready clothes orders shop',
  opp(s, 8) === null, JSON.stringify(opp(s, 8)));

// Inbound fiber is pending production, not a duplicate farm.
s = fixture(['weaver', 'clothing_factory'], {}, {}, [{
  id: 1, resource: 'cotton', amount: 2,
  fromKey: '140:0', toKey: '128:0',
  fromCubeId: 140, toCubeId: 128,
  departTick: 0, arriveTick: 1,
}]);
ok('inbound fiber to weaver is pending',
  opp(s) === null, JSON.stringify(opp(s)));

// Private loss-making weaver is paused by the engine too.
s = fixture(['weaver', 'clothing_factory'], {},
  { '128:0': { cotton: 2 } });
s.cubes.find((c: any) => c.id === 128).privateOwnerId = 14;
s.citizens[0].employerId = 14;
s.citizens[0].jobCubeId = 128;
s.citizens[0].jobThemeId = 'weaver';
s.citizens[0].jobSlot = 0;
s.prices = { cotton: 100, flax: 100, wool: 100, cloth: 1 };
o = opp(s);
ok('private loss-making weaver opens, never shop',
  !!o && o.cubeId === 128 && o.themeId === 'weaver',
  JSON.stringify(o));

// Face law: every opportunity line under 12 words.
ok('opportunity lines under 12 words',
  [opp(fixture([])), opp(fixture(['weaver'], { cotton: 1 })),
    opp(fixture(['flax_farm', 'weaver'], { water: 0 }))]
    .every((x: any) => x &&
      [x.titleAr, x.reasonAr, x.buttonAr]
        .every((line: string) =>
          line.split(/\s+/).length < 12)));

let sim: any = createFreshGameState(1_700_000_000_000, 4242);
for (let i = 0; i < 60; i++)
  sim = gameReducer(sim, { type: 'TICK' } as any);
ok('60 tick simulation sound',
  Number.isFinite(sim.gold) && sim.population >= 0,
  `gold=${sim.gold} pop=${sim.population}`);

console.log(`\n${pass} passed, ${fail} failed`);
if (fail) process.exit(1);
