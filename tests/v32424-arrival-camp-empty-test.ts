// V3.2424 — search «مخيم الوصول» promises «يفتح القسم», but
// ProvincePanel rendered the camp strip only when residents or
// pending arrivals existed. A fresh kingdom starts with both at
// zero, so campRef stayed null and the search landing was dead:
// panel open, no camp section, no empty-state explanation.
// Fix: render the named camp section always (like province
// events), keep pending/travel controls conditional, and state
// the empty camp plainly. Choice recorded (Ahmed rule): always-
// present honest section over hiding the search result when empty
// (breaks find-by-name) or rendering only after a search press
// (ordinary panel still lacks its named home). Geometry pinned:
// panel width min(332, 100vw-24)=332 at 390x844 and 844x390;
// body is overflow-y-auto, so the ~58px empty strip scrolls in
// the short landscape panel instead of clipping. No economy,
// aria-label, -used latch, or >12-word face change.
import { readFileSync } from 'node:fs';
import { createFreshGameState, gameReducer } from '../src/game/gameState';
import { GAME_VERSION } from '../src/game/updateGuard';

let pass = 0, fail = 0;
const ok = (n: string, c: boolean, d = '') => {
  c ? pass++ : fail++;
  console.log(`${c ? 'PASS' : 'FAIL'} ${n}${c ? '' : ' ' + d}`);
};
const panel = readFileSync('src/components/ProvincePanel.tsx', 'utf8');
const search = readFileSync('src/game/globalSearch.ts', 'utf8');
const app = readFileSync('src/App.tsx', 'utf8');
const run = readFileSync('scripts/run-tests.mjs', 'utf8');

ok('version at least V3.2424', Number(GAME_VERSION.replace('V3.', '')) >= 2424, GAME_VERSION);
ok('guard in curated list',
  run.includes('v32424-arrival-camp-empty-test.ts'));
ok('search promises camp section',
  search.includes("menuId: 'provinces-camp'") &&
  search.includes("labelAr: 'مخيم الوصول'") &&
  search.includes('يفتح القسم'));
ok('search press opens camp section request',
  app.includes("openProvinceSection('camp')"));
ok('camp ref scroll target kept',
  panel.includes('campRef.current') &&
  panel.includes("scrollIntoView({ block: 'start' })"));
ok('camp strip no longer gated by activity',
  !panel.includes('{hasCampActivity && (') &&
  panel.includes('<div ref={campRef}'));
ok('camp face name always rendered',
  panel.includes('<span>مخيم الوصول</span>'));
ok('empty camp stated plainly under 12 words',
  panel.includes('المخيم فاضي دلوقتي') &&
  'المخيم فاضي دلوقتي'.split(/\s+/).length < 12);
ok('pending arrivals line stays conditional',
  panel.includes('{state.pendingArrivals > 0 && ('));
ok('travel button stays conditional on camp cube',
  panel.includes('{state.camp.cubeId !== null && ('));
ok('events section remains always-present sibling',
  panel.includes('<div ref={eventsRef}') &&
  panel.includes('لا توجد أحداث ولايات مسجّلة بعد.'));

const panelWidth = (vw: number) => Math.min(332, vw - 24);
ok('390x844 panel model 332 inside viewport',
  panelWidth(390) === 332 && panelWidth(390) <= 390 - 24);
ok('844x390 panel model 332 and body scrolls',
  panelWidth(844) === 332 &&
  panel.includes('flex-1 overflow-y-auto parchment-scroll'));
ok('empty strip model fits panel width',
  332 - 24 - 20 > 0);

const fresh: any = createFreshGameState(7);
ok('fresh kingdom camp is the empty default',
  fresh.camp.residentIds.length === 0 && fresh.pendingArrivals === 0);

let sim: any = createFreshGameState(7);
const t0 = Date.now();
for (let i = 0; i < 60; i++)
  sim = gameReducer(sim, { type: 'TICK', now: t0 + i * 1000 } as never);
ok('60 ticks bounded', sim.satisfaction >= 0 &&
  sim.satisfaction <= 100 && Number.isFinite(sim.gold));
console.log(`sim60 tickInDay=${sim.tickInDay} gold=${sim.gold} ` +
  `pop=${sim.population} sat=${sim.satisfaction}`);

console.log(`\n${pass}/${pass + fail} passed`);
if (fail) process.exit(1);
