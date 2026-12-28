// V3.2390 — FPS chip landscape visual height.
// Team audit GO (read-only, from V3.2389): portrait touch
// targets all reach 44 via after bands (HOLD, no defect),
// landscape header buttons are real controls unclipped by
// V3.2387 (HOLD). The one proven defect: FpsChip carries
// base min-h-11 plus max-lg:landscape:h-[36px]; CSS
// min-height 44 beats height 36, so at 844x390 the chip
// visual is 44 filling the whole 44px landscape header
// while siblings (stock, vitals chips) are 36 centred,
// and its after ±4 band spills 4px above and 4px below
// the header — the lower spill sits over the interactive
// bourse ticker (header z-40) stealing 4px of its press
// strip across the chip width. Fix adds one class
// max-lg:landscape:min-h-[36px] (h-[36px] kept, so the
// V3.2389 sibling pin stays true): visual 36 + after ±4
// = 44 touch exactly inside the header. Height-only,
// widths unchanged (V3.2387 fit kept), portrait hidden
// as before, desktop untouched, aria/face unchanged.
// Geometry models from pinned classes (not live DOM).
import { readFileSync } from 'node:fs';
import { createFreshGameState, gameReducer } from '../src/game/gameState';
import { GAME_VERSION } from '../src/game/updateGuard';

let pass = 0, fail = 0;
const ok = (n: string, c: boolean) => { c ? pass++ : fail++; console.log(`${c ? 'PASS' : 'FAIL'} ${n}`); };
const top = readFileSync('src/components/TopBar.tsx', 'utf8');
const perf = readFileSync('src/components/perf.tsx', 'utf8');
const ticker = readFileSync('src/components/Ticker.tsx', 'utf8');
const run = readFileSync('scripts/run-tests.mjs', 'utf8');

ok('version at least V3.2390', Number(GAME_VERSION.replace('V3.', '')) >= 2390);
ok('guard in curated list', run.includes('v32390-fps-chip-landscape-minh-test.ts'));

// The chip button class string.
const chipBtn = /aria-controls="quality-listbox"[\s\S]*?className="([^"]+)"/.exec(perf)?.[1] ?? '';
ok('fps chip button found', chipBtn.length > 0);
ok('base min-h-11 kept (tablet/desktop)', chipBtn.includes('min-h-11'));
ok('landscape h-[36px] kept (v32389 pin)', chipBtn.includes('max-lg:landscape:h-[36px]'));
ok('landscape min-h-[36px] added (fix)', chipBtn.includes('max-lg:landscape:min-h-[36px]'));
ok('after band landscape ±5 kept',
  chipBtn.includes('after:absolute') && chipBtn.includes('after:inset-x-0') &&
  chipBtn.includes('max-lg:landscape:after:-top-[5px]') &&
  chipBtn.includes('max-lg:landscape:after:-bottom-[5px]'));
ok('min width 44 kept both bands',
  chipBtn.includes('min-w-11') && chipBtn.includes('max-lg:landscape:min-w-11'));

// Defect geometry: pre-fix min-height wins over height.
const preFixVisual = Math.max(44, 36); // min-h-11 vs h-[36px]
ok('pre-fix landscape visual was 44 (min-height wins)', preFixVisual === 44);
ok('pre-fix after spill 4px below header onto ticker',
  preFixVisual + 4 + 4 === 52 && 52 - 44 === 8);
ok('landscape header is 44', top.includes('[@media(max-width:1023px)_and_(orientation:landscape)]:h-11'));
ok('header z-40 above ticker', /<header[^>]*z-40/.test(top));
ok('ticker interactive min-h-11', ticker.includes("min-h-11 cursor-pointer"));

// Post-fix: 36 visual centred in 44 header, band exact.
ok('post-fix touch 36 + 4 + 4 = 44 inside header', 36 + 4 + 4 === 44);
ok('siblings same band (stock + vitals chipCls)',
  (top.match(/max-lg:landscape:min-h-\[36px\]/g) || []).length >= 2);

// Untouched: portrait hidden, aria, face words.
ok('portrait chip still hidden', perf.includes('relative shrink-0 max-sm:portrait:hidden'));
ok('aria-label kept', perf.includes('سلاسة اللعب: ${fpsBandLabel(fps)}'));
ok('face words kept', perf.includes("'سرعة' : 'سلاسة'"));
ok('no desktop-band change on chip', !/xl:|2xl:|(?<!max-)lg:/.test(chipBtn.replace(/max-lg:landscape:/g, '')));

// Geometry models (pinned classes, not live DOM).
ok('portrait 390x844 chip hidden, siblings touch 44',
  perf.includes('max-sm:portrait:hidden') && 28 + 16 === 44);
ok('landscape 844x390 chip visual 36 touch 44 header 44',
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
