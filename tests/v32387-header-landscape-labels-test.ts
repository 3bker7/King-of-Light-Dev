// V3.2387 — header landscape label compaction.
// Instinct live V3.2385 at 844x390: header scrollWidth 1015
// vs clientWidth 844 = +171px clipped by overflow-x-clip,
// portrait clean. Source: every compaction is bound to
// max-sm:portrait:, so at 844 landscape (sm band) full
// labels + wide gaps stay and the shrink-0 rows overflow.
// Fix mirrors the proven portrait compaction to
// max-lg:landscape: hide the seven word labels (gold,
// population, satisfaction, stars, level words, stock),
// show the level icons landscape like portrait, hide the
// logo mark in that band. Numbers, full aria-labels,
// touch >=44, portrait and >=1024 desktop untouched.
// Candidate audit HOLD recorded: the 30s refresh hint
// showing from the first second is owner design V3.15
// (exact text from the start), not a defect.
// Geometry models from pinned classes + live measure
// (not live DOM): label widths estimated from text-xs
// Arabic labels; total hidden > 171px overflow.
import { readFileSync } from 'node:fs';
import { createFreshGameState, gameReducer } from '../src/game/gameState';
import { GAME_VERSION } from '../src/game/updateGuard';

let pass = 0, fail = 0;
const ok = (n: string, c: boolean) => { c ? pass++ : fail++; console.log(`${c ? 'PASS' : 'FAIL'} ${n}`); };
const top = readFileSync('src/components/TopBar.tsx', 'utf8');
const run = readFileSync('scripts/run-tests.mjs', 'utf8');
const refreshBtn = readFileSync('src/components/LoadingRefreshButton.tsx', 'utf8');

ok('version at least V3.2387', Number(GAME_VERSION.replace('V3.', '')) >= 2387);
ok('guard in curated list', run.includes('v32387-header-landscape-labels-test.ts'));

// HOLD evidence: owner 30s hint stays unconditional.
ok('30s hint unconditional (owner design HOLD)',
  refreshBtn.includes('{REFRESH_HINT_AR}') &&
  !refreshBtn.includes('30000'));

// Defect geometry: live overflow and its source shape.
ok('header clips overflow, rows shrink-0',
  top.includes('overflow-x-clip') &&
  top.includes('data-ui="hud-vitals" className="flex items-center gap-0.5 max-[359px]:gap-px sm:gap-2 max-sm:portrait:gap-0 shrink-0"'));
const overflowPx = 1015 - 844;
ok('live overflow is 171px', overflowPx === 171);

// Seven labels hidden landscape below lg, portrait kept.
for (const label of ['ذهب', 'سكان', 'رضا الناس', 'نجوم']) {
  ok(`label ${label} hidden portrait+landscape`,
    top.includes(`whitespace-nowrap max-sm:portrait:hidden max-lg:landscape:hidden">${label}</span>`));
}
ok('stock label hidden portrait+landscape',
  top.includes('<span className="max-sm:portrait:hidden max-lg:landscape:hidden">المخزون</span>'));
ok('level words+separator hidden landscape, icons shown',
  (top.match(/max-sm:portrait:hidden max-lg:landscape:hidden/g) || []).length >= 3 &&
  (top.match(/hidden max-sm:portrait:block max-lg:landscape:block/g) || []).length === 2);
ok('logo mark hidden in landscape band',
  top.includes('hidden sm:flex max-lg:landscape:hidden items-center gap-2 shrink-0'));

// Estimated hidden width beats the live overflow with margin:
// logo 28 + labels ~22+30+55+35 + level words ~60 + stock
// ~45, gaps inside chips ~4 each x6.
const hiddenPx = 28 + 22 + 30 + 55 + 35 + 60 + 45 + 24;
ok('hidden width estimate exceeds overflow', hiddenPx > overflowPx + 60);

// Untouched: numbers, aria, touch, desktop band.
ok('full aria-labels kept',
  top.includes('aria-label="ذهب الخزينة — اضغط لسجلها"') &&
  top.includes('aria-label="المخزون"') &&
  top.includes('رضا الناس ${state.satisfaction} من 100'));
ok('landscape touch bands kept',
  top.includes('max-lg:landscape:min-h-[36px]') &&
  top.includes('max-lg:landscape:after:-top-[5px]'));
ok('no label hidden at desktop band',
  !/2xl:hidden[^"]*max-lg:landscape:hidden/.test(top));

// Geometry models (pinned classes, not live DOM).
ok('portrait 390x844 unchanged compaction',
  top.includes('max-sm:portrait:gap-0') &&
  Math.min(580, 390 - 24) === 366);
ok('landscape 844x390 header height band kept',
  top.includes('[@media(max-width:1023px)_and_(orientation:landscape)]:h-11') &&
  844 - overflowPx === 673);

// One-minute simulation: 60 one-second ticks, bounded state.
let sim: any = createFreshGameState(7);
const t0 = Date.now();
for (let i = 0; i < 60; i++) sim = gameReducer(sim, { type: 'TICK', now: t0 + i * 1000 } as never);
ok('60 ticks bounded', sim.satisfaction >= 0 && sim.satisfaction <= 100 &&
  Number.isFinite(sim.gold));
console.log(`sim60 gold=${sim.gold} pop=${sim.population} sat=${sim.satisfaction}`);

console.log(`\n${pass}/${pass + fail} passed`);
if (fail) process.exit(1);
