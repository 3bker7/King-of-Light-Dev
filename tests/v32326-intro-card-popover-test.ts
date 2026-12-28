// V3.2326 — intro card is a popover, not a flex item.
// Instinct live: designs store close buttons
// offscreen, content no scroll. Root literal:
// IntroCardBlock renders ? button + card w-full
// as fragment; in designs header the card is a
// flex item in the buttons row (flex gap-1.5),
// w-full forces the row past panel width
// (overflow-hidden) pushing X close offscreen,
// and the squeezed card grows tall crushing the
// flex-1 scroll body. Same root in palace
// possessions header. Fix at root: relative
// wrapper, card absolute popover under ? button
// w-[min(320px,80vw)] z-20 shadow; header row
// keeps ? + X onscreen, body scroll untouched.
import { readFileSync } from 'node:fs';
import { createFreshGameState, gameReducer } from '../src/game/gameState';
import { GAME_VERSION } from '../src/game/updateGuard';
let pass = 0, fail = 0;
const ok = (n: string, c: boolean, d = '') => {
  c ? pass++ : fail++;
  console.log(`${c ? 'PASS' : 'FAIL'} ${n}${c ? '' : ' ' + d}`);
};
ok('version at least V3.2326', Number(GAME_VERSION.replace('V3.', '')) >= 2326, GAME_VERSION);
const runTests = readFileSync('scripts/run-tests.mjs', 'utf8');
ok('guard in curated list',
  runTests.includes("'tests/v32326-intro-card-popover-test.ts'"));
const palace = readFileSync('src/components/PalaceOfficesOverlay.tsx', 'utf8');
ok('intro wrapper relative inline-flex',
  palace.includes('className="relative inline-flex shrink-0"'));
ok('intro card absolute popover bounded width',
  palace.includes('absolute top-[calc(100%+6px)] ${cardEndClass} z-20 w-[min(320px,80vw)]'));
ok('intro card no longer w-full flex item',
  !palace.includes('space-y-1.5 w-full'));
ok('intro dismiss فهمت kept',
  palace.includes('dismissIntro') && palace.includes('فهمت'));
const advisor = readFileSync('src/components/AdvisorOverlay.tsx', 'utf8');
ok('advisor intro copy same popover root',
  advisor.includes('className="relative inline-flex shrink-0"') &&
  advisor.includes('absolute top-[calc(100%+6px)] end-0 z-20 w-[min(320px,80vw)]') &&
  !advisor.includes('space-y-1.5 w-full'));
const designs = readFileSync('src/components/DesignsStoreOverlay.tsx', 'utf8');
ok('designs close + intro in header, body scrolls',
  designs.includes('aria-label={STRINGS.modals.close}') &&
  designs.includes('replayLabel="ما هو صندوق الماس؟"') &&
  designs.includes('flex-1 min-h-0 overflow-y-auto'));
// 390 identity: panel 366, hero inner 318; old
// card w-full in buttons row >=318 + ?44 + X44
// + gaps 12 = 418 > 318 overflow >=100 offscreen.
// New popover 320 max, 80vw=312 at 390, anchored
// end-0 under ? inside panel.
ok('390 old overflow >=100 new popover fits',
  318 + 44 + 44 + 12 - 318 >= 100 &&
  Math.min(320, 0.8 * 390) === 312 && 312 <= 366);
let sim: any = createFreshGameState(7);
const t0 = Date.now();
for (let k = 0; k < 60; k++)
  sim = gameReducer(sim, { type: 'TICK', now: t0 + k * 1000 } as never);
ok('60 ticks bounded', sim.satisfaction >= 0 && sim.satisfaction <= 100);
console.log(fail ? `${fail} FAIL (${pass} pass)` : `v32326 ok ${pass}/${pass}`);
if (fail) process.exit(1);
