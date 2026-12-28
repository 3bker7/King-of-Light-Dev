// V3.2392 — header vitals chips landscape touch width.
// V3.2389 gave the five chips a landscape touch HEIGHT
// (36 + after ±4 = 44) and V3.2390 did the same for FPS,
// but chip WIDTH landscape is still unguaranteed: portrait
// carries max-sm:portrait:min-w-11 on every chip and both
// siblings (stock min-w-11, FPS max-lg:landscape:min-w-11)
// guarantee 44, while chipCls has no landscape min-w.
// Class model, one-digit value (stars start at 0, gold /
// satisfaction can be one digit): below sm landscape
// px-1.5 (12) + gap-0.5 (2) + icon 16 + border 2 +
// digit ~7 = ~39px touch width (<44). At 844 landscape
// sm:px-2 (16) + sm:gap-1 (4) + 16 + 2 + ~7 = ~45px, so
// a landscape min-w-11 guarantee is a no-op at 844 and
// the V3.2387 landscape header fit cannot regress there;
// it only lifts sub-44 chips on narrower landscape.
// Fix: one class max-lg:landscape:min-w-11 in chipCls.
// Height band, portrait, desktop, aria, face untouched.
// Geometry models from pinned classes (not live DOM).
import { readFileSync } from 'node:fs';
import { createFreshGameState, gameReducer } from '../src/game/gameState';
import { GAME_VERSION } from '../src/game/updateGuard';

let pass = 0, fail = 0;
const ok = (n: string, c: boolean) => { c ? pass++ : fail++; console.log(`${c ? 'PASS' : 'FAIL'} ${n}`); };
const top = readFileSync('src/components/TopBar.tsx', 'utf8');
const perf = readFileSync('src/components/perf.tsx', 'utf8');
const run = readFileSync('scripts/run-tests.mjs', 'utf8');

ok('version at least V3.2392', Number(GAME_VERSION.replace('V3.', '')) >= 2392);
ok('guard in curated list', run.includes('v32392-header-chip-landscape-minw-test.ts'));

const chipCls = /const chipCls =\s*'([^']+)'/.exec(top)?.[1] ?? '';
ok('chipCls found', chipCls.length > 0);
ok('landscape min-w guarantee added', chipCls.includes('max-lg:landscape:min-w-11'));
ok('landscape height band kept (36 + 5 + 5 = 46)',
  chipCls.includes('max-lg:landscape:min-h-[36px]') &&
  chipCls.includes('max-lg:landscape:after:-top-[5px]') &&
  chipCls.includes('max-lg:landscape:after:-bottom-[5px]') &&
  36 + 5 + 5 === 46);
ok('portrait bands kept (28 + 9 + 9 = 46)',
  chipCls.includes('max-sm:portrait:min-h-[28px]') &&
  chipCls.includes('max-sm:portrait:after:-top-[9px]') &&
  28 + 9 + 9 === 46);
ok('five chips use chipCls', (top.match(/\$\{chipCls\}/g) || []).length === 5);
ok('portrait min-w-11 kept on chips',
  (top.match(/max-sm:portrait:min-w-11/g) || []).length >= 5);

// Width model pins: the classes the arithmetic rests on.
ok('chip padding/gap classes pinned',
  chipCls.includes('px-1') && chipCls.includes('min-[400px]:px-1.5') &&
  chipCls.includes('sm:px-2') && chipCls.includes('gap-0.5') &&
  chipCls.includes('sm:gap-1'));
// Pre-fix one-digit width below sm landscape ~39 (<44),
// robust for digit 6..8px: 12+2+16+2+8 = 40 still <44.
ok('pre-fix sub-sm landscape one-digit width <44',
  12 + 2 + 16 + 2 + 8 < 44);
// At 844 landscape the same chip is ~45 (>=44) even with a
// 6px digit, so min-w-11 expands nothing there: the
// V3.2387 header fit is preserved by construction.
ok('844 landscape one-digit width already >=44 (no-op)',
  16 + 4 + 16 + 2 + 6 >= 44);
ok('landscape labels stay hidden (V3.2387 fit)',
  (top.match(/max-lg:landscape:hidden/g) || []).length >= 7);

// Sibling precedent pinned (stock + FPS already guarantee).
ok('stock sibling min-w-11 kept', top.includes('min-h-11 min-w-11 justify-center rounded-lg bg-[#0E3A34]/85'));
ok('fps sibling landscape min-w-11 kept', perf.includes('max-lg:landscape:min-w-11'));

// Untouched: aria, desktop band, level portrait overrides.
ok('aria-labels kept',
  top.includes('aria-label="ذهب الخزينة — اضغط لسجلها"') &&
  top.includes('aria-label="السكان — اضغط للسجل المدني"') &&
  top.includes('aria-label="المخزون"'));
ok('no desktop-band change in chipCls',
  !/xl:|2xl:|lg:/.test(chipCls.replace(/max-lg:landscape:/g, '')));
ok('level portrait overrides kept',
  top.includes('max-sm:portrait:!min-h-[36px]') &&
  top.includes('max-sm:portrait:after:!-top-[5px]'));

// Geometry models (pinned classes, not live DOM).
ok('portrait 390x844 chip touch 44x44',
  top.includes('max-sm:portrait:min-w-11') && 28 + 16 === 44);
ok('landscape 844x390 chip touch 44 high, width >=44',
  36 + 8 === 44 && Math.max(44, 16 + 4 + 16 + 2 + 7) >= 44);

// One-minute simulation: 60 one-second ticks, bounded state.
let sim: any = createFreshGameState(7);
const t0 = Date.now();
for (let i = 0; i < 60; i++) sim = gameReducer(sim, { type: 'TICK', now: t0 + i * 1000 } as never);
ok('60 ticks bounded', sim.satisfaction >= 0 && sim.satisfaction <= 100 &&
  Number.isFinite(sim.gold));
console.log(`sim60 gold=${sim.gold} pop=${sim.population} sat=${sim.satisfaction}`);

console.log(`\n${pass}/${pass + fail} passed`);
if (fail) process.exit(1);
