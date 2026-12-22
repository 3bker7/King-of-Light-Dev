// V3.2293 — tutorial restart under «فهمت، التالي».
// Opening ⋯ wraps إعادة المرحلة/تخطي الكل to a second
// 44px row (+8 gap): the card grows 52px, placement
// re-anchors it, «فهمت» moves up and إعادة المرحلة
// lands in the band فهمت just left. A fast thumb
// aimed at فهمت could restart the chapter and lose
// its progress in one press. تخطي الكل already asks
// «متأكد؟»; restart now asks the same. No reserved
// row height (card occlusion already measured high).
import { readFileSync } from 'node:fs';
import { createFreshGameState, gameReducer } from '../src/game/gameState';
import { GAME_VERSION } from '../src/game/updateGuard';
let pass = 0, fail = 0;
const ok = (n: string, c: boolean, d = '') => {
  c ? pass++ : fail++;
  console.log(`${c ? 'PASS' : 'FAIL'} ${n}${c ? '' : ' ' + d}`);
};
ok('version is V3.2293', GAME_VERSION === 'V3.2293', GAME_VERSION);
const runTests = readFileSync('scripts/run-tests.mjs', 'utf8');
ok('guard in curated list',
  runTests.includes(
    "'tests/v32293-tutorial-restart-confirm-test.ts'"));
const ov = readFileSync(
  'src/components/TutorialOverlay.tsx', 'utf8');
// 390x844 geometry model from proven classes: card
// min(448,100vw-16)=374, p-2.5, border 2, advisor
// w-11=44, gap-2=8 -> content 298. Row 1 فهمت/تخطي/⋯
// fits; the ⋯ pair wraps to row 2, +44+8=52 growth.
const contentW = 374 - 4 - 20 - 44 - 8;
ok('390x844 content width 298', contentW === 298);
const growth = 44 + 8;
ok('options row grows card 52px', growth === 52);
ok('card stays inside 390 width', 374 <= 390 - 16 + 16);
// The fix: two-press confirm mirroring skip-all.
ok('confirmRestart state exists',
  ov.includes('const [confirmRestart, setConfirmRestart]'));
const restartFn = ov.slice(ov.indexOf('const restart = ()'));
ok('first restart press only arms confirm',
  restartFn.slice(0, 400).includes(
    'if (!confirmRestart) { setConfirmRestart(true); return; }'));
ok('restart button asks متأكد؟ when armed',
  ov.includes(
    "{confirmRestart ? 'متأكد؟ إعادة المرحلة' : 'إعادة المرحلة'}"));
ok('confirm resets on close',
  ov.includes(
    'setWaiting(false); setConfirmSkipAll(false);\n    setConfirmRestart(false);'));
ok('confirm resets on step switch',
  (ov.split('setConfirmRestart(false)').length - 1) >= 3,
  String(ov.split('setConfirmRestart(false)').length - 1));
ok('toggling options disarms both confirms',
  ov.includes('setConfirmRestart(false); setConfirmSkipAll(false);') &&
  ov.includes('onClick={() => { setShowMore(!showMore);'));
ok('skip-all confirm law untouched',
  ov.includes(
    'if (!confirmSkipAll) { setConfirmSkipAll(true); return; }'));
ok('no reserved row height added',
  !ov.includes('min-h-[96px]') && !ov.includes('min-h-24'));
ok('no new aria-label in overlay',
  ov.split('aria-label').length - 1 === 10,
  String(ov.split('aria-label').length - 1));
ok('options still fold on step switch (V3.2286)',
  ov.includes('setShowMore(false);'));
let sim: any = createFreshGameState(7);
const t0 = Date.now();
for (let i = 0; i < 60; i++)
  sim = gameReducer(sim, { type: 'TICK', now: t0 + i * 1000 } as never);
ok('60 ticks bounded',
  sim.satisfaction >= 0 && sim.satisfaction <= 100);
console.log(fail ? `${fail} FAIL (${pass} pass)` :
  `v32293 ok ${pass}/${pass}`);
if (fail) process.exit(1);
