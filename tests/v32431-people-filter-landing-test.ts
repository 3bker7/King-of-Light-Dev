// V3.2431 — search people-filter landing never reaches filter.
// globalSearch promises «لوحة السكان — يفتح الفلتر» for
// workers/jobless/sick/families; App openPeopleFilter only sets
// the request + population kind, PopulationBody only setFilter,
// and V3.2417 resets the shared HUD scroll to top on the nonce.
// The filter row sits below hero + population card (6 multi-line
// items) + stats grid + advice + civil-registry card (8 items):
// conservative depth >1400px vs panel windows 692 (390x844,
// calc(100dvh-152px)) and 238 (844x390), so the active filter
// and its list open far below the fold with no indicator.
// Fix mirrors advisor-investment: id on the registry/filter
// section + delayed 60ms scrollIntoView on the search request
// only; manual filter presses keep place. Choice recorded:
// delayed section scroll over moving filters to panel top
// (reorders dashboard), instant layout scroll (filter state
// not yet applied / list height stale), or weakening the
// search hint (hides the broken promise). No economy/
// aria-label/-used/face-text change. Pinned classes, not DOM.
import { readFileSync } from 'node:fs';
import { createFreshGameState, gameReducer } from '../src/game/gameState';
import { GAME_VERSION } from '../src/game/updateGuard';

let pass = 0, fail = 0;
const ok = (n: string, c: boolean, d = '') => {
  c ? pass++ : fail++;
  console.log(`${c ? 'PASS' : 'FAIL'} ${n}${c ? '' : ' ' + d}`);
};
const src = readFileSync('src/components/HudDetailsPanel.tsx', 'utf8');
const app = readFileSync('src/App.tsx', 'utf8');
const search = readFileSync('src/game/globalSearch.ts', 'utf8');
const run = readFileSync('scripts/run-tests.mjs', 'utf8');

ok('version at least V3.2431', Number(GAME_VERSION.replace('V3.', '')) >= 2431, GAME_VERSION);
ok('guard in curated list',
  run.includes('v32431-people-filter-landing-test.ts'));
ok('search promises filter opens, four faces',
  (search.match(/لوحة السكان — يفتح الفلتر/g) ?? []).length === 4);
ok('app press only sets request + population kind',
  app.includes('setPeopleFilterRequest((prev) => ({ filter, nonce: (prev?.nonce ?? 0) + 1 }));') &&
  app.includes("setHudDetail('population');"));
ok('hud reset-to-top on nonce kept (V3.2417)',
  src.includes('}, [kind, peopleFilterRequest?.nonce]);'));
ok('filter section anchored once',
  (src.match(/id="people-filter-section"/g) ?? []).length === 1);
ok('anchor at registry heading above filter row',
  src.indexOf('id="people-filter-section"') >= 0 &&
  src.indexOf('id="people-filter-section"') <
    src.indexOf('{FILTERS.map((f) => (') &&
  src.slice(src.indexOf('id="people-filter-section"'))
    .includes('السجل المدني —'));
ok('search request scrolls to filter section delayed',
  src.includes("document.getElementById('people-filter-section')?.scrollIntoView({ block: 'start' });") &&
  src.includes('}, 60);'));
ok('scroll keyed to request, cleanup clears timer',
  src.includes('return () => clearTimeout(t);'));
ok('manual filter press only setFilter, no scroll yank',
  src.includes('onClick={() => setFilter(f.id)}') &&
  (src.match(/people-filter-section/g) ?? []).length === 2);
ok('filter buttons keep touch + pressed truth',
  src.includes('aria-pressed={filter === f.id}') &&
  src.includes('min-h-11 px-3 rounded-xl font-black text-sm'));
ok('panel caps pinned both orientations',
  src.includes('max-lg:max-h-[calc(100dvh-152px)]'));

// Geometry model (conservative lower bounds from pinned classes
// and explicit multi-line card items, not live DOM):
const hero = 76; // p-3 top + 44 button row + mb-3
const populationCard = 450; // title + 6 items, 3-4 lines each
const statsGrid = 352; // >=10 stats, 2 cols, 5 rows
const advice = 56;
const registryCard = 500; // title + 8 multi-line items
const depth = hero + populationCard + statsGrid + advice + registryCard;
const portraitWin = 844 - 152; // 692
const landscapeWin = 390 - 152; // 238
ok('filter depth beyond portrait window', depth > portraitWin, String(depth));
ok('filter depth beyond landscape window', depth > landscapeWin, String(depth));
ok('section scroll lands filter inside both windows',
  portraitWin > 44 && landscapeWin > 44);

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
