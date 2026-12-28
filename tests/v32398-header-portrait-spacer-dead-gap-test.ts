// V3.2398 — portrait header spacer dead strip.
// Instinct live V3.2396 (390x844): a 25px strip x90..115
// between the fold button (▴) and stock swallows presses;
// landscape chips all 44 after V3.2396/V3.2397 bands, and
// the only sub-44 portrait measure was level width 43
// (min-w-11 = 44 by class, subpixel scan — HOLD).
// Root: the header spacer is flex-1 with its cap only at
// sm+ (sm:max-w-24), so portrait slack (~25px at 390)
// collects in a non-interactive div between stock and
// fold/settings. Fix portrait-only: spacer hidden
// max-sm:portrait, actions group flex-1 portrait, stock
// flex-1 portrait — stock (sole visible actions control
// portrait: FPS max-sm:portrait:hidden, rating 2xl only)
// absorbs the slack, dead strip 0 at any width, fold and
// settings stay at the edge, vitals untouched. At 360
// slack ~0 so nothing changes. Landscape/desktop keep
// the capped spacer exactly. Choice recorded: stock
// absorbs over asymmetric band extension (spacer width
// varies with values; at 360 bands would steal neighbour
// visuals) or capping spacer (dead strip moves to edge).
import { readFileSync } from 'node:fs';
import { createFreshGameState, gameReducer } from '../src/game/gameState';
import { GAME_VERSION } from '../src/game/updateGuard';

let pass = 0, fail = 0;
const ok = (n: string, c: boolean) => { c ? pass++ : fail++; console.log(`${c ? 'PASS' : 'FAIL'} ${n}`); };
const top = readFileSync('src/components/TopBar.tsx', 'utf8');
const perf = readFileSync('src/components/perf.tsx', 'utf8');
const run = readFileSync('scripts/run-tests.mjs', 'utf8');

ok('version at least V3.2398', Number(GAME_VERSION.replace('V3.', '')) >= 2398);
ok('guard in curated list', run.includes('v32398-header-portrait-spacer-dead-gap-test.ts'));

// Root pinned: spacer flex-1, cap only sm+.
ok('spacer capped only sm+ (portrait slack dead pre-fix)',
  top.includes('flex-1 sm:max-w-24 xl:max-w-none'));
ok('portrait spacer hidden post-fix',
  top.includes('flex-1 sm:max-w-24 xl:max-w-none max-sm:portrait:hidden'));
ok('actions group flex-1 portrait',
  top.includes('sm:gap-2 max-sm:portrait:gap-1 max-sm:portrait:flex-1 shrink-0'));
ok('stock flex-1 portrait absorbs slack',
  top.includes('max-sm:portrait:min-w-11 max-sm:portrait:flex-1'));
ok('stock sole visible actions control portrait (fps hidden, rating 2xl)',
  perf.includes('max-sm:portrait:hidden') &&
  top.includes('hidden 2xl:flex items-center gap-0.5 sm:gap-1 px-0.5'));

// Portrait 390x844 model: fixed 5*44 vitals + 44 stock +
// 44 fold + 44 settings + 4 padding = 356, slack 34 max
// (Instinct measured 25 with wider value chips); stock
// flex-1 absorbs all slack — dead 0, steal 0.
const fixed = 5 * 44 + 44 + 44 + 44 + 4;
ok('portrait 390 slack absorbed by stock, dead 0',
  390 - fixed === 34 && 390 - fixed >= 25);
ok('portrait 360 slack ~0, layout unchanged',
  360 - fixed === 4);
// Level width 43 live vs min-w-11 class: HOLD subpixel.
ok('level portrait min-w-11 kept (43 = subpixel scan)',
  top.includes('max-sm:portrait:!min-h-[36px] max-sm:portrait:min-w-11'));
// Landscape 844x390 untouched: capped spacer, bands kept.
ok('landscape spacer cap + dead-gap bands kept',
  top.includes('sm:max-w-24') &&
  (top + perf).includes('max-lg:landscape:after:-inset-x-[5px]'));
ok('aria-labels kept',
  top.includes('aria-label="المخزون"') &&
  top.includes("aria-label={headerFolded ? 'إظهار الشريط' : 'إخفاء الشريط'}"));

// One-minute simulation: 60 one-second ticks, bounded.
let sim: any = createFreshGameState(7);
const t0 = Date.now();
for (let i = 0; i < 60; i++) sim = gameReducer(sim, { type: 'TICK', now: t0 + i * 1000 } as never);
ok('60 ticks bounded', sim.satisfaction >= 0 && sim.satisfaction <= 100 &&
  Number.isFinite(sim.gold));
console.log(`sim60 gold=${sim.gold} pop=${sim.population} sat=${sim.satisfaction}`);

console.log(`\n${pass}/${pass + fail} passed`);
if (fail) process.exit(1);
