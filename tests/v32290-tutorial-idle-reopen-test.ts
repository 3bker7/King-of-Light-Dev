// V3.2290 — tutorial idle clock on reopen.
// The overlay stays mounted while closed (active=false).
// The idle reset effect depended only on step/beat, so
// reopening the same step after a long absence kept the
// old lastAct stamp: the first 1s interval recomputed
// idleMs from before the close and fired the level-3
// «اضغط دلوقتي» hint at a player who just returned.
// Fix: active joins the reset law — every reopen (and
// close) restarts the clock and clears the hint; the
// 8/20/40s escalation while open is untouched.
import { readFileSync } from 'node:fs';
import { createFreshGameState, gameReducer } from '../src/game/gameState';
import { GAME_VERSION } from '../src/game/updateGuard';
let pass = 0, fail = 0;
const ok = (n: string, c: boolean, d = '') => {
  c ? pass++ : fail++;
  console.log(`${c ? 'PASS' : 'FAIL'} ${n}${c ? '' : ' ' + d}`);
};
ok('version at least V3.2290', Number(GAME_VERSION.replace('V3.', '')) >= 2290, GAME_VERSION);
const runTests = readFileSync('scripts/run-tests.mjs', 'utf8');
ok('guard in curated list',
  runTests.includes(
    "'tests/v32290-tutorial-idle-reopen-test.ts'"));
const ov = readFileSync(
  'src/components/TutorialOverlay.tsx', 'utf8');
// Idle reset effect slice.
const at = ov.indexOf('const [idleMs, setIdleMs]');
const slice = at >= 0 ? ov.slice(at, at + 900) : '';
ok('idle reset effect resets stamp and hint',
  slice.includes('lastAct.current = Date.now()') &&
  slice.includes('setIdleMs(0)'), slice.slice(0, 300));
const deps = slice.match(
  /setIdleMs\(0\); \},\s*\[([^\]]*)\]\);/)?.[1] ?? '';
ok('reset fires on reopen (active dep)',
  /\bactive\b/.test(deps), deps);
ok('reset still fires on step switch (control)',
  deps.includes('step?.id'), deps);
ok('reset still fires on beat switch (control)',
  deps.includes('beat?.id'), deps);
// Interval + press law untouched.
ok('interval still recomputes from lastAct',
  ov.includes('setIdleMs(Date.now() - lastAct.current)'));
ok('real press still resets stamp',
  ov.includes("window.addEventListener('pointerdown', act)") &&
  ov.includes("window.addEventListener('keydown', clear)"));
ok('no new aria-label in overlay',
  ov.split('aria-label').length - 1 === 16,
  String(ov.split('aria-label').length - 1));
// Escalation thresholds unchanged while open.
const tut: any = await import('../src/game/tutorial');
const step = tut.TUTORIAL_MAIN_STEPS[0];
const beats = tut.tutorialBeats(step, [], [], 1);
ok('no hint under 8s (fresh reopen)',
  tut.tutorialIdleHint(step, beats, 0) === null &&
  tut.tutorialIdleHint(step, beats, 7999) === null);
ok('level 1 at 8s, 2 at 20s, 3 at 40s (control)',
  tut.tutorialIdleHint(step, beats, 8000)?.level === 1 &&
  tut.tutorialIdleHint(step, beats, 20000)?.level === 2 &&
  tut.tutorialIdleHint(step, beats, 40000)?.level === 3);
// 390x844: card placement zero overlap, inside screen
// (proven classes/model, not live DOM).
const overlap = (a: any, b: any) =>
  Math.max(0, Math.min(a.x + a.w, b.x + b.w) - Math.max(a.x, b.x)) *
  Math.max(0, Math.min(a.y + a.h, b.y + b.h) - Math.max(a.y, b.y));
const target = { x: 12, y: 12, w: 44, h: 44 };
const spot = tut.tutorialCardPlacement({ vw: 390, vh: 844,
  card: { w: 374, h: 170 },
  obstacles: [{ x: 0, y: 0, w: 390, h: 64 }], target });
ok('390x844 zero overlap card',
  overlap(spot, target) === 0, JSON.stringify(spot));
ok('390x844 inside screen',
  spot.x >= 0 && spot.y >= 0 &&
  spot.x + 374 <= 390 && spot.y + 170 <= 844,
  JSON.stringify(spot));
let sim: any = createFreshGameState(7);
const t0 = Date.now();
for (let i = 0; i < 60; i++)
  sim = gameReducer(sim, { type: 'TICK', now: t0 + i * 1000 } as never);
ok('60 ticks bounded',
  sim.satisfaction >= 0 && sim.satisfaction <= 100);
console.log(fail ? `${fail} FAIL (${pass} pass)` :
  `v32290 ok ${pass}/${pass}`);
if (fail) process.exit(1);
