// V3.2748 — Advisor Actionability slice 8 (dev only).
// Evidence (Instinct live V3.2740, 2026-12-25): first step
// «ابدأ من هنا: افتح شغلًا» / «جهّز محلًا» 60 gold while wood
// 0/2 and stone 0/1, treasury 1857, no market offers, while
// actionable alternatives stood (open bakery, seeds, bread).
// Law: a first step is presented ready only when actionable
// now; providing work is separated from starting trade; a
// trade shop needs sellable goods with net surplus after the
// reserve; missing material routes to its one source place;
// one destination registry takes the player to one highlighted
// target; face text <=11 words, never truncated; button >=44.
// No economy number changes; public V0.08 untouched; Ahmed
// device proof owed; no owner closure. AUD 0/24.
import { readFileSync } from 'node:fs';
import { createFreshGameState, gameReducer } from '../src/game/gameState';
import * as advisor from '../src/game/advisor';
import { THEMES } from '../src/game/constants';
import { GAME_VERSION } from '../src/game/updateGuard';

let pass = 0, fail = 0;
const ok = (n: string, c: boolean, d = '') => {
  c ? pass++ : fail++;
  console.log(`${c ? 'PASS' : 'FAIL'} ${n}${c ? '' : ' ' + d}`);
};
const wc = (s: string) => s.split(/\s+/).filter(Boolean).length;
const derive = (advisor as any).deriveFirstStep;

ok('version at least V3.2748', Number(GAME_VERSION.replace('V3.', '')) >= 2748, GAME_VERSION);
ok('guard in curated list', readFileSync('scripts/run-tests.mjs', 'utf8')
  .includes("'tests/v32748-advisor-actionability-test.ts'"));
ok('shop costs unchanged 60/wood2/stone1',
  THEMES.shop.cost === 60 &&
  THEMES.shop.materialCosts?.wood === 2 &&
  THEMES.shop.materialCosts?.stone === 1);

const fresh: any = createFreshGameState(1_700_000_000_000, 4242);
const clone = (s: any) => structuredClone(s);
// Evidence-like warehouse: bread/flour/wheat stocked, wood and
// stone zero, treasury 1857 (baseline 2026-12-25).
const evidenceWh = (s: any) => ({
  ...s.warehouse, wood: 0, stone: 0, bread: 240, flour: 240,
  wheat: 168, water: 1678, crops: 1426,
});
const actionable = (step: any, s: any, level = 2) => {
  if (!step) return false;
  if (step.action.type !== 'arm_theme') return true;
  const def: any = THEMES[step.action.themeId];
  if ((s.gold ?? 0) < def.cost) return false;
  if (level < 2) return true;
  return Object.entries(def.materialCosts ?? {})
    .every(([r, n]: any) => (s.warehouse?.[r] ?? 0) >= n);
};
const faceOk = (step: any) =>
  [step.titleAr, step.buttonAr, ...(step.reasonAr ?? '').split('\n'),
   ...((step.costAr ?? '').split('\n').filter(Boolean))]
    .every((t: string) => wc(t) <= 11);

// --- case 1: evidence jobs state (shop working+stocked,
// unemployed, wood 0/2 stone 0/1) must not order a shop ---
const many = [...fresh.citizens];
for (let i = 0; i < 20; i++)
  many.push({ ...fresh.citizens[i % fresh.citizens.length], id: 900 + i });
const jobsState: any = {
  ...clone(fresh), gold: 1857, citizens: many,
  population: many.length, warehouse: evidenceWh(fresh),
  chains: { ...fresh.chains, stores: { '119:1': { bread: 50 }, '129:0': { bread: 50 } } },
};
let step = derive(clone(jobsState), 2);
ok('evidence: first step is not arm shop',
  !(step.action.type === 'arm_theme' && step.action.themeId === 'shop'),
  JSON.stringify(step));
ok('evidence: shown step actionable now',
  actionable(step, jobsState), JSON.stringify(step));
ok('evidence: face text <=11 words per line', faceOk(step),
  JSON.stringify(step));

// --- case 2: trade state, surplus bread, no shop standing,
// materials missing -> material source, never the shop ---
const noShop: any = {
  ...clone(fresh), gold: 1857, warehouse: evidenceWh(fresh),
  cubes: fresh.cubes.map((c: any) => ({
    ...c,
    themeId: c.themeId === 'shop' ? null : c.themeId,
    secondThemeId: c.secondThemeId === 'shop' ? null : c.secondThemeId,
  })),
};
step = derive(clone(noShop), 2);
ok('trade+surplus, wood 0: source step, not shop',
  step.action.type === 'arm_theme' &&
  step.action.themeId === 'forest', JSON.stringify(step));
ok('trade+surplus, wood 0: source actionable + face ok',
  actionable(step, noShop) && faceOk(step), JSON.stringify(step));

// existing forest -> focus that one cube only
const withForest: any = clone(noShop);
const empty = withForest.cubes.find((c: any) =>
  c.owner === 'player' && !c.themeId && !c.secondThemeId);
empty.themeId = 'forest';
step = derive(clone(withForest), 2);
ok('existing forest: focus its single cube',
  step.action.type === 'focus_cube' &&
  step.action.cubeId === empty.id, JSON.stringify(step));

// wood enough, stone missing, no quarry -> quarry source
const woodOk: any = clone(noShop);
woodOk.warehouse = { ...woodOk.warehouse, wood: 2, stone: 0 };
step = derive(clone(woodOk), 2);
ok('stone missing only: quarry source step',
  step.action.type === 'arm_theme' &&
  step.action.themeId === 'quarry' && actionable(step, woodOk),
  JSON.stringify(step));

// --- case 3: full materials + surplus -> shop allowed ---
const full: any = clone(noShop);
full.warehouse = { ...full.warehouse, wood: 2, stone: 1 };
step = derive(clone(full), 2);
ok('full materials + surplus: shop first, actionable',
  step.action.type === 'arm_theme' &&
  step.action.themeId === 'shop' && actionable(step, full),
  JSON.stringify(step));

// --- case 4: sellable but no net surplus after reserve ->
// no trade shop even with full materials ---
const noSurplus: any = clone(full);
noSurplus.warehouse = {
  ...noSurplus.warehouse, bread: 40, crops: 0, flour: 0,
  wheat: 0, fish: 0, fruit: 0, dates: 0, honey: 0,
  lamb: 0, beef: 0,
};
const surplusFn = (advisor as any).advisorSellableSurplus;
ok('surplus helper exists', typeof surplusFn === 'function');
if (typeof surplusFn === 'function') {
  ok('bread 40 pop 8: no surplus after week reserve',
    surplusFn(noSurplus.warehouse, 8) === null,
    JSON.stringify(surplusFn(noSurplus.warehouse, 8)));
  const s240 = surplusFn({ ...noSurplus.warehouse, bread: 240 }, 8);
  ok('bread 240 pop 8: net surplus named',
    !!s240 && s240.surplusQty === 240 - 56 && s240.reserve === 56,
    JSON.stringify(s240));
}
step = derive(clone(noSurplus), 2);
ok('no surplus: trade shop not ordered',
  !(step.action.type === 'arm_theme' && step.action.themeId === 'shop'),
  JSON.stringify(step));
ok('no surplus: shown step actionable', actionable(step, noSurplus),
  JSON.stringify(step));

// --- case 5: jobs separated from trade — unemployed with
// full materials still get a workplace, not a trade shop ---
const jobsFull: any = clone(jobsState);
jobsFull.warehouse = { ...jobsFull.warehouse, wood: 9, stone: 9 };
step = derive(clone(jobsFull), 2);
ok('jobs: workplace step, not shop',
  step.id === 'jobs' && step.action.type === 'arm_theme' &&
  step.action.themeId !== 'shop' &&
  (THEMES[step.action.themeId as never] as any).workers > 0 &&
  actionable(step, jobsFull), JSON.stringify(step));

// --- case 6: stale step replaced when resources drop ---
const dropped: any = clone(full);
dropped.warehouse = { ...dropped.warehouse, wood: 0 };
step = derive(clone(dropped), 2);
ok('wood drops: shop replaced by source at next derive',
  !(step.action.type === 'arm_theme' && step.action.themeId === 'shop') &&
  actionable(step, dropped), JSON.stringify(step));

// --- destination registry: one target per action ---
let registry: any = null;
try {
  registry = await import('../src/game/advisorDestination');
} catch { registry = null; }
ok('destination registry module exists', !!registry &&
  typeof registry.advisorDestinationFor === 'function');
if (registry) {
  const cases: any[] = [
    { type: 'arm_theme', themeId: 'forest' },
    { type: 'focus_cube', cubeId: 42 },
    { type: 'open_bank' }, { type: 'open_bourse' },
    { type: 'open_objectives' }, { type: 'open_kingdom' },
    { type: 'open_build_dock' },
    { type: 'open_office', tab: 'labor' }, { type: 'none' },
  ];
  for (const a of cases) {
    const d = registry.advisorDestinationFor(a);
    ok(`destination one target: ${a.type}`,
      !!d && d.highlight === 'single' &&
      [d.themeId, d.cubeId, d.panel].filter((x: any) => x != null).length <= 1,
      JSON.stringify(d));
  }
  const focus = registry.advisorDestinationFor(
    { type: 'focus_cube', cubeId: 42 });
  ok('focus destination is that cube only',
    focus.kind === 'place' && focus.cubeId === 42 && !focus.themeId);
}
const app = readFileSync('src/App.tsx', 'utf8');
ok('App router uses destination registry',
  app.includes('advisorDestinationFor'));
ok('focus route highlights the one cube',
  /focus_cube[\s\S]{0,600}highlightProvinceCenter/.test(app));

// --- face: button >=44, no truncation on step surfaces ---
const overlay = readFileSync('src/components/AdvisorOverlay.tsx', 'utf8');
ok('overlay step button min-h-11, no truncate on step',
  overlay.includes('min-h-11') &&
  !/step\.(titleAr|reasonAr|buttonAr)[^<]*truncate/.test(overlay));
ok('pill step button min-h-11',
  /advice-pill[\s\S]{0,1200}min-h-11/.test(app));

// --- 60 ticks: never an impossible arm step presented ---
let sim: any = clone(jobsState);
let impossible = 0;
for (let i = 0; i < 60; i++) {
  const st = derive(clone(sim), 2);
  if (!actionable(st, sim)) impossible++;
  sim = gameReducer(sim, { type: 'TICK' } as any);
}
ok('60 ticks zero impossible first steps', impossible === 0,
  `${impossible} impossible`);

console.log(`\n==== V32748 RESULT: ${pass} passed, ${fail} failed ====`);
if (fail > 0) process.exit(1);
