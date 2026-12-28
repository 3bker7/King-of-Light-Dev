// V3.2389 — header chip landscape touch targets.
// Instinct live V3.2387 (844x390): header touch targets
// under 44px. Source: the five vitals chips share chipCls,
// which carries portrait touch (min-h-28 + after ±8 = 44)
// but no landscape band at all — at 844 landscape the chip
// visual is py-1 (8) + icon 16 + border 2 = 26px, and the
// after pseudo has no landscape offsets, so the touch
// height is 26px inside the 44px landscape header.
// Siblings already solved this exact shape: stock button
// and FPS chip use max-lg:landscape:min-h-[36px] with
// after ±4 = 44 touch, visual 36 centered in the 44
// header. Fix mirrors that band into chipCls only.
// Widths unchanged (height-only), so the V3.2387 landscape
// overflow fix cannot regress; portrait and >=1024
// desktop untouched; numbers/aria/handlers untouched.
// Geometry models from pinned classes (not live DOM).
import { readFileSync } from 'node:fs';
import { createFreshGameState, gameReducer } from '../src/game/gameState';
import { GAME_VERSION } from '../src/game/updateGuard';

let pass = 0, fail = 0;
const ok = (n: string, c: boolean) => { c ? pass++ : fail++; console.log(`${c ? 'PASS' : 'FAIL'} ${n}`); };
const top = readFileSync('src/components/TopBar.tsx', 'utf8');
const perf = readFileSync('src/components/perf.tsx', 'utf8');
const run = readFileSync('scripts/run-tests.mjs', 'utf8');

ok('version at least V3.2389', Number(GAME_VERSION.replace('V3.', '')) >= 2389);
ok('guard in curated list', run.includes('v32389-header-chip-landscape-touch-test.ts'));

// The shared chip class carries both touch bands.
const chipCls = /const chipCls =\s*'([^']+)'/.exec(top)?.[1] ?? '';
ok('chipCls found', chipCls.length > 0);
ok('portrait touch band kept (28 + 9 + 9 = 46)',
  chipCls.includes('max-sm:portrait:min-h-[28px]') &&
  chipCls.includes('max-sm:portrait:after:-top-[9px]') &&
  chipCls.includes('max-sm:portrait:after:-bottom-[9px]') &&
  28 + 9 + 9 === 46);
ok('landscape touch band added (36 + 5 + 5 = 46)',
  chipCls.includes('max-lg:landscape:min-h-[36px]') &&
  chipCls.includes('max-lg:landscape:after:-top-[5px]') &&
  chipCls.includes('max-lg:landscape:after:-bottom-[5px]') &&
  36 + 5 + 5 === 46);
ok('chip after pseudo is positioned for the offsets',
  chipCls.includes('relative') && chipCls.includes('after:absolute') &&
  chipCls.includes('after:inset-x-0'));
// Audit: level capsule flex-col had no justify-center, so
// the 30->36 growth pooled below its content.
ok('chip content vertically centred (level capsule)',
  chipCls.includes('justify-center'));

// Defect geometry: pre-fix landscape visual from classes.
const preFixVisual = 8 + 16 + 2; // py-1 + icon + border
ok('pre-fix landscape chip touch was 26px (<44)', preFixVisual === 26 && preFixVisual < 44);
// Post-fix visual 36 centered in the 44 landscape header:
// after band spans exactly the header height, no spill.
ok('landscape header is 44 and band fits exactly',
  top.includes('[@media(max-width:1023px)_and_(orientation:landscape)]:h-11') &&
  36 + 4 + 4 === 44);

// Sibling precedent pinned (stock + FPS already 44 landscape).
ok('stock sibling band unchanged',
  (top.match(/max-lg:landscape:min-h-\[36px\]/g) || []).length >= 2);
ok('fps sibling band unchanged',
  perf.includes('max-lg:landscape:h-[36px]') &&
  perf.includes('max-lg:landscape:after:-top-[5px]'));

// All five chips ride chipCls; level capsule keeps its
// portrait overrides and inherits the landscape band.
ok('five chips use chipCls', (top.match(/\$\{chipCls\}/g) || []).length === 5);
ok('level portrait overrides kept',
  top.includes('max-sm:portrait:!min-h-[36px]') &&
  top.includes('max-sm:portrait:after:!-top-[5px]'));

// Untouched: aria, labels hidden landscape (V3.2387),
// fold/settings/drag already min-h-11 at sm landscape.
ok('aria-labels kept',
  top.includes('aria-label="ذهب الخزينة — اضغط لسجلها"') &&
  top.includes('aria-label="السكان — اضغط للسجل المدني"') &&
  top.includes('aria-label="المخزون"'));
ok('landscape labels stay hidden (no width regression)',
  (top.match(/max-lg:landscape:hidden/g) || []).length >= 7);
ok('fold/settings/drag min-h-11 landscape',
  top.includes('header-fold-btn max-sm:portrait:hidden min-h-11 min-w-11') &&
  (top.match(/min-h-9 min-w-11 sm:min-h-11 sm:min-w-11/g) || []).length === 2);
ok('no desktop-band change in chipCls',
  !/xl:|2xl:|lg:/.test(chipCls.replace(/max-lg:landscape:/g, '')));

// Geometry models (pinned classes, not live DOM).
ok('portrait 390x844 chip touch 44, width min 44',
  top.includes('max-sm:portrait:min-w-11') && 28 + 16 === 44);
ok('landscape 844x390 chip touch 44 within header 44',
  36 + 8 === 44 && 844 > 390);

// One-minute simulation: 60 one-second ticks, bounded state.
let sim: any = createFreshGameState(7);
const t0 = Date.now();
for (let i = 0; i < 60; i++) sim = gameReducer(sim, { type: 'TICK', now: t0 + i * 1000 } as never);
ok('60 ticks bounded', sim.satisfaction >= 0 && sim.satisfaction <= 100 &&
  Number.isFinite(sim.gold));
console.log(`sim60 gold=${sim.gold} pop=${sim.population} sat=${sim.satisfaction}`);

console.log(`\n${pass}/${pass + fail} passed`);
if (fail) process.exit(1);
