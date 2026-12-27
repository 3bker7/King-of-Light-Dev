// V3.2586 — advisor ordered «ابنِ محل ملابس» (65 gold)
// with 8 outfit-less citizens, warehouse clothes/cotton/
// cloth 0/0/0 and no clothing chain staffed: the shop
// would sell nothing (owner 2026-12-23 gather ->
// manufacture -> trade, «نتاجر بإيه واحنا معندناش موارد»).
// Rank the real chain first; ready clothes or a running
// chain still order/fill the shop.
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
ok('version at least V3.2586', num(GAME_VERSION) >= 2586,
  GAME_VERSION);
ok('guard listed', readFileSync('scripts/run-tests.mjs', 'utf8')
  .includes(
    "'tests/v32586-advisor-clothing-chain-first-test.ts'"));

// V3.2591: opportunity reads building stores / operating
// gate, so unit fixtures carry real cubes and stores.
function opp(w: any, staffed: string[], stores: any = {}) {
  const s: any = createFreshGameState(
    Date.UTC(2026, 11, 24, 12), 4242);
  s.citizens = Array.from({ length: 14 }, (_, i) => ({
    ...s.citizens[i % s.citizens.length], id: i + 1,
    birthMonth: -29, jobCubeId: null, jobSlot: null,
    jobThemeId: null, employerId: null, cvFiled: true,
  }));
  s.population = 14;
  s.cubes = s.cubes.map((c: any) =>
    c.themeId === 'palace'
      ? { ...c, secondThemeId: null }
      : { ...c, themeId: null, secondThemeId: null,
          degraded: false, privateOwnerId: null });
  staffed.forEach((theme, i) => {
    Object.assign(s.cubes.find((c: any) => c.id === 128 + i),
      { themeId: theme, secondThemeId: null,
        degraded: false, owner: 'player' });
  });
  s.warehouse = { ...s.warehouse, water: 500, crops: 0,
    cotton: 0, flax: 0, wool: 0, cloth: 0, clothes: 0, ...w };
  s.chains = { ...s.chains, stores, jobs: [], progress: {} };
  return (advisor as any).advisorClothingOpportunity?.({
    cubes: s.cubes, citizens: s.citizens,
    population: s.population, warehouse: s.warehouse,
    chains: s.chains, stores, prices: {},
  }, 8);
}

// Chain ranking, unit level.
ok('zero stock no chain -> gather flax first',
  opp({}, [])?.themeId === 'flax_farm', JSON.stringify(opp({}, [])));
// V3.2595: ready/cloth count at sellable/reachable
// locations, not stranded central-warehouse stock.
ok('ready clothes cover outfit-less -> shop right (null)',
  opp({}, ['clothing_factory'],
    { '128:0': { clothes: 8 } }) === null);
ok('cloth, no factory -> factory',
  opp({}, ['weaver'],
    { '128:0': { cloth: 5 } })?.themeId ===
    'clothing_factory');
ok('cloth in factory store -> factory running (null)',
  opp({}, ['clothing_factory'],
    { '128:0': { cloth: 2 } }) === null);
// V3.2598: warehouse cotton has no leg to a crown
// weaver — gather, not «عندك ألياف».
ok('warehouse cotton, no weaver -> gather',
  opp({ cotton: 5 }, [])?.themeId === 'flax_farm');
ok('warehouse wool, no broker/weaver -> gather',
  opp({ wool: 5 }, [])?.themeId === 'flax_farm');
ok('fiber in weaver store + factory -> null',
  opp({}, ['weaver', 'clothing_factory'],
    { '128:0': { cotton: 2 } }) === null);
ok('staffed flax farm only -> weaver next',
  opp({}, ['flax_farm'])?.themeId === 'weaver');
ok('staffed flax+weaver -> factory next',
  opp({}, ['flax_farm', 'weaver'])?.themeId ===
    'clothing_factory');
ok('full chain staffed and watered -> shop right (null)',
  opp({}, ['flax_farm', 'weaver', 'clothing_factory']) === null);
ok('starved factory alone -> gather first',
  opp({}, ['clothing_factory'])?.themeId === 'flax_farm');
ok('opp lines under 12 words',
  [opp({}, []), opp({}, ['weaver'],
      { '128:0': { cloth: 5 } }), opp({ cotton: 5 }, [])]
    .every((o: any) => o &&
      [o.titleAr, o.reasonAr, o.buttonAr]
        .every((s: string) => s.split(/\s+/).length < 12)),
  JSON.stringify(opp({}, [])));

// Reproduced state: fresh kingdom, basics covered,
// 8 outfit-less, warehouse 0/0/0, no clothing chain.
const base: any = createFreshGameState(1_700_000_000_000, 4242);
const elders = [900, 901].map((id) => ({
  ...base.citizens[0], id, spouseId: null, birthMonth: -65,
  jobCubeId: null, jobSlot: null, jobThemeId: null,
  cvFiled: true,
}));
function state(warehouse: any, cubes?: any, extra = 2,
  extraStores: any = {}) {
  const folks = [900,901,902,903,904,905].slice(0, extra)
    .map((id) => ({ ...base.citizens[0], id, spouseId: null,
      birthMonth: -65, jobCubeId: null, jobSlot: null,
      jobThemeId: null, cvFiled: true }));
  return {
    ...base,
    chains: { ...base.chains, stores: {
      ...base.chains.stores,
      '119:1': { crops: 10 }, '129:0': { crops: 10 },
      ...extraStores } },
    citizens: [...base.citizens, ...folks],
    population: base.population + extra,
    cubes: cubes ?? base.cubes.map((c: any) =>
      c.id === 118 ? { ...c, secondThemeId: 'school' } : c),
    warehouse: { ...base.warehouse, clothes: 0, cotton: 0,
      cloth: 0, flax: 0, wool: 0, ...warehouse },
  };
}
let step: any = advisor.deriveFirstStep(state({}), 2);
ok('zero stock: no clothing-shop order',
  !(step.action.type === 'arm_theme' &&
    step.action.themeId === 'clothing_shop'),
  JSON.stringify(step));
ok('zero stock: arms flax farm, names shortage',
  step.id === 'clothing' &&
  step.action.type === 'arm_theme' &&
  step.action.themeId === 'forest' /* V3.2748 source first */ &&
  step.reasonAr.includes('ناقص خشب'),
  JSON.stringify(step));

// V3.2595: central-warehouse clothes/cloth are stranded
// for crown buildings (only a private shop/factory pulls
// them), so they never order a shop/factory by themselves.
step = advisor.deriveFirstStep(state({ clothes: 10 }), 2);
ok('warehouse clothes stranded: chain first, no shop',
  step.action.type === 'arm_theme' &&
  step.action.themeId === 'forest' /* V3.2748 source first */,
  JSON.stringify(step));

step = advisor.deriveFirstStep(state({ cloth: 10 }), 2);
ok('warehouse cloth stranded: chain first, no factory',
  step.action.type === 'arm_theme' &&
  step.action.themeId === 'forest' /* V3.2748 source first */,
  JSON.stringify(step));

// Staffed empty clothing shop, nothing anywhere to fill
// it: chain first, not «املأ محل الملابس».
const shopCubes = base.cubes.map((c: any) =>
  c.id === 118 ? { ...c, secondThemeId: 'school' }
  : c.id === 143 ? { ...c, themeId: 'clothing_shop' } : c);
step = advisor.deriveFirstStep(state({}, shopCubes, 6), 2);
ok('empty shop + zero stock: no fill order',
  !step.titleAr.includes('املأ محل الملابس') &&
  step.action.themeId === 'forest' /* V3.2748 source first */,
  JSON.stringify(step));
step = advisor.deriveFirstStep(
  state({ clothes: 20 }, shopCubes, 6), 2);
ok('empty crown shop + warehouse clothes: no fill order',
  !step.titleAr.includes('املأ محل الملابس') &&
  step.action.themeId === 'forest' /* V3.2748 source first */,
  JSON.stringify(step));

let sim: any = createFreshGameState(1_700_000_000_000, 4242);
for (let i = 0; i < 60; i++)
  sim = gameReducer(sim, { type: 'TICK' } as any);
ok('60 tick simulation sound',
  Number.isFinite(sim.gold) && sim.population >= 0,
  `gold=${sim.gold} pop=${sim.population}`);

console.log(`\n${pass} passed, ${fail} failed`);
if (fail) process.exit(1);
