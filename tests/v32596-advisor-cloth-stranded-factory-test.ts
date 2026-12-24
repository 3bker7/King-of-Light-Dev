// V3.2596 — weaver cloth counts for a staffed factory
// only where dispatch actually sends it. dispatchFlow
// (chains.ts) sends weaver cloth to the NEAREST standing
// clothing factory regardless of staffing, up to its
// 600-per-good store room; a nearer unstaffed (private,
// no crew) factory absorbs the cloth and the farther
// staffed factory starves. clothReachable summed every
// weaver store for every staffed factory, returning null
// (shop order/fill) while nothing could sew. Reachable
// now allocates each weaver pool nearest-first with the
// same room law, and stranded cloth opens the unstaffed
// factory holding it instead of ordering a shop.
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
ok('version at least V3.2596', num(GAME_VERSION) >= 2596,
  GAME_VERSION);
ok('guard listed', readFileSync('scripts/run-tests.mjs', 'utf8')
  .includes(
    "'tests/v32596-advisor-cloth-stranded-factory-test.ts'"));

const opportunity = (advisor as any).advisorClothingOpportunity;

function fixture(themes: string[], stores: any = {},
  jobs: any[] = []) {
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
    cotton: 0, flax: 0, wool: 0, cloth: 0, clothes: 0 };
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
const priv = (s: any, id: number) => {
  s.cubes.find((c: any) => c.id === id).privateOwnerId = 14;
};

// Proven false-null: cloth strands at nearer unstaffed
// private factory, staffed crown factory starves.
let s = fixture(['weaver', 'clothing_factory',
  'clothing_factory'], { '128:0': { cloth: 2 } });
priv(s, 129);
let o = opp(s);
ok('stranded cloth opens unstaffed nearer factory',
  !!o && o.cubeId === 129 &&
  o.themeId === 'clothing_factory', JSON.stringify(o));

// Two weavers 1+1 both dispatch to the nearer unstaffed.
s = fixture(['weaver', 'weaver', 'clothing_factory',
  'clothing_factory'],
  { '128:0': { cloth: 1 }, '129:0': { cloth: 1 } });
priv(s, 130);
o = opp(s);
ok('cloth 1+1 stranding together opens its factory',
  !!o && o.cubeId === 130, JSON.stringify(o));

// Cloth inbound to the weaver strands the same way.
s = fixture(['weaver', 'clothing_factory',
  'clothing_factory'], {},
  [job('cloth', 2, '128:0', 128)]);
priv(s, 129);
o = opp(s);
ok('inbound weaver cloth stranding opens factory',
  !!o && o.cubeId === 129, JSON.stringify(o));

// Staffed factory own 1 + stranded weaver 2: still short.
s = fixture(['weaver', 'clothing_factory',
  'clothing_factory'],
  { '128:0': { cloth: 2 }, '130:0': { cloth: 1 } });
priv(s, 129);
o = opp(s);
ok('own cloth 1 plus stranded 2 opens stranded factory',
  !!o && o.cubeId === 129, JSON.stringify(o));

// Honest: staffed factory nearer than unstaffed one.
s = fixture(['weaver', 'clothing_factory',
  'clothing_factory'], { '128:0': { cloth: 2 } });
priv(s, 130);
ok('staffed nearer factory receives cloth, pending',
  opp(s) === null, JSON.stringify(opp(s)));

// Honest: nearer unstaffed factory store full (600), so
// dispatch skips it and the staffed factory receives.
s = fixture(['weaver', 'clothing_factory',
  'clothing_factory'],
  { '128:0': { cloth: 2 }, '129:0': { cloth: 600 } });
priv(s, 129);
ok('full nearer factory skipped, cloth reaches staffed',
  opp(s) === null, JSON.stringify(opp(s)));

// Honest: nearer unstaffed factory degraded — dispatch
// targets exclude it, cloth reaches the staffed factory.
s = fixture(['weaver', 'clothing_factory',
  'clothing_factory'], { '128:0': { cloth: 2 } });
priv(s, 129);
s.cubes.find((c: any) => c.id === 129).degraded = true;
ok('degraded nearer factory skipped, cloth pending',
  opp(s) === null, JSON.stringify(opp(s)));

// Honest partial room: nearer absorbs 1 of 2, staffed
// receives 1 beside its own 1 — recipe complete.
s = fixture(['weaver', 'clothing_factory',
  'clothing_factory'],
  { '128:0': { cloth: 2 }, '129:0': { cloth: 599 },
    '130:0': { cloth: 1 } });
priv(s, 129);
ok('partial room still completes staffed recipe',
  opp(s) === null, JSON.stringify(opp(s)));

// One stranded cloth alone never opens over gathering.
s = fixture(['weaver', 'clothing_factory',
  'clothing_factory'], { '128:0': { cloth: 1 } });
priv(s, 129);
o = opp(s);
ok('one cloth alone gathers first, no shop',
  !!o && o.themeId === 'flax_farm', JSON.stringify(o));

let sim: any = createFreshGameState(1_700_000_000_000, 4242);
for (let i = 0; i < 60; i++)
  sim = gameReducer(sim, { type: 'TICK' } as any);
ok('60 tick simulation sound',
  Number.isFinite(sim.gold) && sim.population >= 0,
  `gold=${sim.gold} pop=${sim.population}`);

console.log(`\n${pass} passed, ${fail} failed`);
if (fail) process.exit(1);
