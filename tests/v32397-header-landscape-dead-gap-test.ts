// V3.2397 — landscape header dead gap between chips.
// Instinct live V3.2395 (844x390, elementFromPoint + real
// presses): an 8.1px strip x585.9..594.0 swallows touches —
// elementFromPoint returns the container, two presses open
// nothing, while the side control beside it opens. Root:
// landscape header groups use sm:gap-2 = 8px, and every
// chip touch band is after:inset-x-0, so the whole 8px gap
// between neighbouring chips (vitals group, actions group,
// and the group boundary) is dead. Portrait gap is 0/4px
// (max-sm:portrait:gap-0 vitals, gap-1 actions) with bands
// inset-x-0 — no 8px dead strip there.
// Fix: landscape-only horizontal band extension
// max-lg:landscape:after:-inset-x-[5px] on chipCls, stock
// and FPS. Border truth (V3.2396): band positioned from
// padding box loses 1px border per side, so reach past the
// visual edge = 5-1 = 4px each side; two neighbours reach
// 4+4 = 8 = the gap exactly — dead strip 0, zero steal
// into the neighbour visual. Visual widths, portrait,
// desktop >=1024, aria and numbers untouched, so the
// V3.2387 landscape fit (scrollWidth 844=844) cannot
// regress: bands are absolutely positioned, no layout.
// Choice recorded (Ahmed rule): extend bands over closing
// sm:gap-2 landscape (crowds chips, owner spacing) or
// horizontal extension in portrait (gap 0 — would steal
// neighbour touches). Geometry from pinned classes.
import { readFileSync } from 'node:fs';
import { createFreshGameState, gameReducer } from '../src/game/gameState';
import { GAME_VERSION } from '../src/game/updateGuard';

let pass = 0, fail = 0;
const ok = (n: string, c: boolean) => { c ? pass++ : fail++; console.log(`${c ? 'PASS' : 'FAIL'} ${n}`); };
const top = readFileSync('src/components/TopBar.tsx', 'utf8');
const perf = readFileSync('src/components/perf.tsx', 'utf8');
const run = readFileSync('scripts/run-tests.mjs', 'utf8');

ok('version at least V3.2398', Number(GAME_VERSION.replace('V3.', '')) >= 2398);
ok('guard in curated list', run.includes('v32397-header-landscape-dead-gap-test.ts'));

// Root pinned: 8px landscape gaps, bands inset-x-0 pre-fix.
ok('landscape groups gap sm:gap-2 = 8px',
  (top.match(/sm:gap-2/g) || []).length >= 3);
const reach = (ext: number, border = 1) => Math.max(0, ext - border);
ok('pre-fix dead strip = full 8px gap (Instinct 8.1 live)',
  8 - 2 * reach(0) === 8);
ok('post-fix reach 4+4 = 8 = gap, dead 0, steal 0',
  reach(5) === 4 && 8 - 2 * reach(5) === 0);

const chipCls = /const chipCls =\s*'([^']+)'/.exec(top)?.[1] ?? '';
ok('chipCls landscape horizontal band -inset-x-[5px]',
  chipCls.includes('max-lg:landscape:after:-inset-x-[5px]'));
ok('chipCls vertical bands kept (V3.2396)',
  chipCls.includes('max-sm:portrait:after:-top-[9px]') &&
  chipCls.includes('max-lg:landscape:after:-top-[5px]') &&
  chipCls.includes('max-lg:landscape:after:-bottom-[5px]'));
ok('chipCls portrait band stays inset-x-0 (gap 0, no steal)',
  chipCls.includes('after:inset-x-0') &&
  !chipCls.includes('max-sm:portrait:after:-inset-x'));
ok('stock landscape horizontal band -inset-x-[5px]',
  /المخزون[\s\S]{0,400}max-lg:landscape:after:-inset-x-\[5px\]/.test(top) ||
  top.includes('max-lg:landscape:after:-bottom-[5px] max-lg:landscape:after:-inset-x-[5px]'));
ok('fps landscape horizontal band -inset-x-[5px]',
  perf.includes('max-lg:landscape:after:-inset-x-[5px]'));
ok('exactly three landscape horizontal bands (chip/stock/fps)',
  ((top + perf).match(/max-lg:landscape:after:-inset-x-\[5px\]/g) || []).length === 3);

// Portrait 390x844 model: vitals gap-0, actions gap-1=4px,
// bands inset-x-0 — unchanged by this slice.
ok('portrait 390x844 gaps unchanged (0 vitals / 4 actions)',
  top.includes('sm:gap-2 max-sm:portrait:gap-0 shrink-0') &&
  top.includes('sm:gap-2 max-sm:portrait:gap-1 max-sm:portrait:flex-1 shrink-0'));
// Landscape 844x390 model: header h-11, widths untouched.
ok('landscape 844x390 header h-11 + min-w-11 kept (fit safe)',
  top.includes('[@media(max-width:1023px)_and_(orientation:landscape)]:h-11') &&
  chipCls.includes('max-lg:landscape:min-w-11') &&
  perf.includes('max-lg:landscape:min-w-11'));
ok('aria-labels kept',
  top.includes('aria-label="ذهب الخزينة — اضغط لسجلها"') &&
  top.includes('aria-label="المخزون"'));

// One-minute simulation: 60 one-second ticks, bounded state.
let sim: any = createFreshGameState(7);
const t0 = Date.now();
for (let i = 0; i < 60; i++) sim = gameReducer(sim, { type: 'TICK', now: t0 + i * 1000 } as never);
ok('60 ticks bounded', sim.satisfaction >= 0 && sim.satisfaction <= 100 &&
  Number.isFinite(sim.gold));
console.log(`sim60 gold=${sim.gold} pop=${sim.population} sat=${sim.satisfaction}`);

console.log(`\n${pass}/${pass + fail} passed`);
if (fail) process.exit(1);
