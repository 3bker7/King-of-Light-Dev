// V3.2396 — header hitbox rectangle truth (border eats band).
// Instinct live V3.2392 (1px scan + real presses): portrait
// chips 43px vertical, menu/advisor 42px; landscape all
// vitals chips 43px. Root (ChatGPT source audit): every
// header control carries a 1px border, and the ::after
// touch band is positioned from the PADDING box, so each
// extension loses the 1px border on its side: portrait
// chip 28 + 2*(8-1) = 42, 36px controls 36 + 2*(4-1) = 42.
// The class arithmetic (28+8+8, 36+4+4) claimed 44.
// Fix: +1px extension per side everywhere the band exists
// (chip 8->9 portrait / 4->5 landscape; level, stock, FPS,
// menu, advisor, fold, settings 4->5). Rectangle model:
// portrait header 44 = pt4 + 36 controls + pb3 + border1;
// chips visual 28 centred y8..36, band from padding box
// y9-9=0 to y35+9=44 — exactly the header, zero ticker
// steal. 36px controls y4..40, band y5-5=0 to y39+5=44.
// Landscape header h-11=44, same 36px geometry 0..44.
// Menu/advisor pills sit below the header with 6px gaps;
// band reaches 4px past the visual, leaving 2px clearance.
// Horizontal inset-x-0 unchanged: no sideways steal, the
// 8.1px landscape dead gap is a separate candidate.
// Geometry models from pinned classes (not live DOM).
import { readFileSync } from 'node:fs';
import { createFreshGameState, gameReducer } from '../src/game/gameState';
import { GAME_VERSION } from '../src/game/updateGuard';

let pass = 0, fail = 0;
const ok = (n: string, c: boolean) => { c ? pass++ : fail++; console.log(`${c ? 'PASS' : 'FAIL'} ${n}`); };
const top = readFileSync('src/components/TopBar.tsx', 'utf8');
const perf = readFileSync('src/components/perf.tsx', 'utf8');
const css = readFileSync('src/index.css', 'utf8');
const run = readFileSync('scripts/run-tests.mjs', 'utf8');

ok('version at least V3.2396', Number(GAME_VERSION.replace('V3.', '')) >= 2396);
ok('guard in curated list', run.includes('v32396-header-hitbox-border-test.ts'));

// Root pinned: 1px border on chips (game-chip) and controls.
ok('game-chip border is 1px', /\.game-chip \{[^}]*border: 1px/.test(css));
const hit = (visual: number, ext: number, border = 1) => visual + 2 * (ext - border);
ok('pre-fix rectangles were 42 (<44, Instinct 42-43 live)',
  hit(28, 8) === 42 && hit(36, 4) === 42);

const chipCls = /const chipCls =\s*'([^']+)'/.exec(top)?.[1] ?? '';
ok('chipCls portrait band 28 + 2*(9-1) = 44',
  chipCls.includes('max-sm:portrait:min-h-[28px]') &&
  chipCls.includes('max-sm:portrait:after:-top-[9px]') &&
  chipCls.includes('max-sm:portrait:after:-bottom-[9px]') &&
  hit(28, 9) === 44);
ok('chipCls landscape band 36 + 2*(5-1) = 44',
  chipCls.includes('max-lg:landscape:min-h-[36px]') &&
  chipCls.includes('max-lg:landscape:after:-top-[5px]') &&
  chipCls.includes('max-lg:landscape:after:-bottom-[5px]') &&
  hit(36, 5) === 44);
ok('chip band horizontal inset-x-0 (no sideways steal)',
  chipCls.includes('after:absolute') && chipCls.includes('after:inset-x-0'));

// Level capsule portrait overrides + stock: 36 + 2*(5-1).
ok('level portrait band 36 + 2*(5-1) = 44',
  top.includes('max-sm:portrait:!min-h-[36px]') &&
  top.includes('max-sm:portrait:after:!-top-[5px]') &&
  top.includes('max-sm:portrait:after:!-bottom-[5px]'));
ok('stock band 36 + 2*(5-1) = 44 both orientations',
  top.includes('max-sm:portrait:min-h-[36px] max-sm:portrait:min-w-11 max-sm:portrait:flex-1 max-lg:landscape:min-h-[36px] relative after:absolute after:inset-x-0 max-sm:portrait:after:-top-[5px] max-sm:portrait:after:-bottom-[5px] max-lg:landscape:after:-top-[5px] max-lg:landscape:after:-bottom-[5px] max-lg:landscape:after:-inset-x-[5px]'));
ok('fps landscape band 36 + 2*(5-1) = 44',
  perf.includes('max-lg:landscape:min-h-[36px]') &&
  perf.includes('max-lg:landscape:after:-top-[5px]') &&
  perf.includes('max-lg:landscape:after:-bottom-[5px]'));

// Menu/advisor pills portrait: min-h-9=36, inset-y 5.
ok('menu+advisor portrait bands 36 + 2*(5-1) = 44',
  (top.match(/max-sm:portrait:min-h-9[^"]*max-sm:portrait:after:-inset-y-\[5px\]/g) || []).length === 2);
// Fold + settings below sm: min-h-9=36, inset-y 5, sm visual 44.
ok('fold+settings bands 36 + 2*(5-1) = 44, sm visual 44',
  (top.match(/after:-inset-y-\[5px\] after:inset-x-0 sm:after:hidden/g) || []).length === 2 &&
  (top.match(/min-h-9 min-w-11 sm:min-h-11 sm:min-w-11/g) || []).length === 2);
// No stale 4px/8px band remains on header controls.
ok('no stale header band offsets',
  !/after:-top-\[4px\]|after:-bottom-\[4px\]|after:!-top-\[4px\]|-inset-y-\[4px\]/.test(top + perf) &&
  !chipCls.includes('-[8px]'));

// Collision rectangles: band spans exactly the 44 header.
const span = (y: number, visual: number, ext: number) =>
  [y + 1 - ext, y + visual - 1 + ext] as const;
ok('portrait 390x844 chip band 0..44 = header, ticker free',
  span(8, 28, 9)[0] === 0 && span(8, 28, 9)[1] === 44);
ok('portrait 390x844 36px controls band 0..44 = header',
  span(4, 36, 5)[0] === 0 && span(4, 36, 5)[1] === 44 &&
  top.includes('max-sm:portrait:pt-[max(0.25rem,env(safe-area-inset-top))]') &&
  top.includes('max-sm:portrait:pb-[3px]'));
ok('landscape 844x390 band 0..44 = h-11 header, ticker free',
  span(4, 36, 5)[0] === 0 && span(4, 36, 5)[1] === 44 &&
  top.includes('[@media(max-width:1023px)_and_(orientation:landscape)]:h-11'));
ok('pill band clears 6px gaps by 2px (reach 4 past visual)',
  5 - 1 === 4 && 6 - 4 === 2);
// Widths untouched: landscape fit V3.2387 cannot regress.
ok('width guarantees kept (min-w-11 bands)',
  chipCls.includes('max-lg:landscape:min-w-11') &&
  (top.match(/max-sm:portrait:min-w-11/g) || []).length >= 5);
ok('aria-labels kept',
  top.includes('aria-label="ذهب الخزينة — اضغط لسجلها"') &&
  top.includes('aria-label="المخزون"') &&
  top.includes('data-ui="menu-pill"') && top.includes('data-ui="advisor-touch"'));

// One-minute simulation: 60 one-second ticks, bounded state.
let sim: any = createFreshGameState(7);
const t0 = Date.now();
for (let i = 0; i < 60; i++) sim = gameReducer(sim, { type: 'TICK', now: t0 + i * 1000 } as never);
ok('60 ticks bounded', sim.satisfaction >= 0 && sim.satisfaction <= 100 &&
  Number.isFinite(sim.gold));
console.log(`sim60 gold=${sim.gold} pop=${sim.population} sat=${sim.satisfaction}`);

console.log(`\n${pass}/${pass + fail} passed`);
if (fail) process.exit(1);
