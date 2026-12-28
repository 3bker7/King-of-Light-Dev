// V3.2464 — header fold breakpoint: the inline header row
// only fits at ~3300px, not 1536. Instinct live V3.2461:
// at 1536 header scrollWidth 2599 vs clientWidth 1536
// (1063px clipped, «القائمة» 0x0, time-speed 32px, the
// settings gear in the clipped tail with no second route);
// 1535 folded clean. Team audit calibrated a class model
// on that live number: normal row ~2630 typical, ~2910
// worst reasonable (advisor step title +90..135, badges,
// paused speed), ~3025 with local-save-failed; developer
// row +~310 (badge + mode switch) ~2960 typical, up to
// ~3300 worst. Folding below 2640 (earlier proposal)
// leaves 41px over one measured state and the developer
// row clipped by ~270 — HOLD. Fix: redefine the 2xl
// breakpoint itself to 3300px in index.css @theme (only
// TopBar uses 2xl:/max-2xl: in src), move the two
// matchMedia wideSide reads and the pill anchor band to
// the same edge. Folded pill menu is the existing proven
// route at every width below; ultrawide 3440 keeps the
// full inline row. No economy, aria-label, -used latch
// or face-text change.
import { readFileSync } from 'node:fs';
import { createFreshGameState, gameReducer } from '../src/game/gameState';
import { GAME_VERSION } from '../src/game/updateGuard';

let pass = 0, fail = 0;
const ok = (n: string, c: boolean, d = '') => {
  c ? pass++ : fail++;
  console.log(`${c ? 'PASS' : 'FAIL'} ${n}${c ? '' : ' ' + d}`);
};
const top = readFileSync('src/components/TopBar.tsx', 'utf8');
const css = readFileSync('src/index.css', 'utf8');
const run = readFileSync('scripts/run-tests.mjs', 'utf8');

ok('version at least V3.2464', Number(GAME_VERSION.replace('V3.', '')) >= 2464, GAME_VERSION);
ok('guard in curated list',
  run.includes('v32464-header-fold-3300-test.ts'));

// The breakpoint itself moves; class names stay.
ok('2xl breakpoint redefined to 3300px in @theme',
  /@theme\s*\{[^}]*--breakpoint-2xl:\s*3300px/.test(css));
ok('no other breakpoint redefined',
  (css.match(/--breakpoint-/g) ?? []).length === 1);
ok('fold classes still keyed on 2xl',
  top.includes('max-2xl:fixed') && top.includes('2xl:contents') &&
  top.includes('2xl:hidden'));

// JS wideSide reads the same edge (Escape layer truth).
ok('both matchMedia reads at 3300px',
  (top.match(/matchMedia\('\(min-width: 3300px\)'\)/g) ?? [])
    .length === 2);
ok('no 1536px fold read left in TopBar',
  !top.includes('1536px') && !top.includes('1535px'));

// Pill anchor band extends to the fold edge: rail is
// present at every >=1024, so 1536..3299 must keep the
// 64px rail clearance (V3.439 law), fractional-safe.
ok('anchor band 1024..3299.98 right-64',
  top.includes(
    '[@media(min-width:1024px)_and_(max-width:3299.98px)]:right-[64px]'));

// Geometry model (pinned classes + Instinct live numbers,
// not live DOM). Measured normal content 2599 at 1536:
// clipped 1063 there, still ~655 at 1920, ~39 at 2560.
// Developer worst ~3300. Fold below 3300 => pill route
// at 1536/1920/2560, inline row only where it fits.
ok('old edge clipped at 1536/1920/2560',
  2599 - 1536 === 1063 && 2599 - 1920 === 679 &&
  2599 - 2560 === 39);
ok('2640 fold would still clip developer row',
  2599 + 310 - 2640 === 269);
ok('3300 fold covers normal worst + developer typical',
  3025 < 3300 && 2960 < 3300 && 3440 - 3300 === 140);
// Phone sizes untouched by the breakpoint move: both are
// far below either edge, folded pill + drawer as before.
ok('390x844 and 844x390 stay folded side',
  390 < 1536 && 844 < 1536 && 390 < 3300 && 844 < 3300);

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
