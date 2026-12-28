// V3.2291 — tutorial idle hint clears on press.
// A real press/key reset only the lastAct stamp; the
// rendered idleMs stayed at its escalated value until
// the next 1s interval tick, so «اضغط دلوقتي» and the
// strong pulse lingered up to a second after the
// player already acted — the card scolding an active
// player. Fix: release/key clear idleMs at once
// (pointerdown stamps only, lest the card shrink and
// shift «فهمت» mid-press); 8/20/40s escalation while truly idle,
// reopen reset (V3.2290) and interval law untouched.
import { readFileSync } from 'node:fs';
import { createFreshGameState, gameReducer } from '../src/game/gameState';
import { GAME_VERSION } from '../src/game/updateGuard';
let pass = 0, fail = 0;
const ok = (n: string, c: boolean, d = '') => {
  c ? pass++ : fail++;
  console.log(`${c ? 'PASS' : 'FAIL'} ${n}${c ? '' : ' ' + d}`);
};
ok('version at least V3.2291', Number(GAME_VERSION.replace('V3.', '')) >= 2291, GAME_VERSION);
const runTests = readFileSync('scripts/run-tests.mjs', 'utf8');
ok('guard in curated list',
  runTests.includes(
    "'tests/v32291-tutorial-idle-press-test.ts'"));
const ov = readFileSync(
  'src/components/TutorialOverlay.tsx', 'utf8');
// Handler slices: release/key clear the rendered idle
// value at once, not at next interval; pointerdown
// stamps only, so the top-anchored card cannot shrink
// and shift «فهمت» out from under the press.
const at = ov.indexOf('const act =');
const slice = at >= 0 ? ov.slice(at, at + 320) : '';
ok('press resets stamp (control)',
  slice.includes('lastAct.current = Date.now()'), slice);
ok('clear handler clears rendered idleMs',
  /const clear = \(\) => \{[^}]*setIdleMs\(0\)/.test(slice),
  slice);
ok('pointerdown stamps only (no card shrink mid-press)',
  ov.includes("window.addEventListener('pointerdown', act)") &&
  !ov.includes("window.addEventListener('pointerdown', clear)"));
ok('pointerup clears hint on release',
  ov.includes("window.addEventListener('pointerup', clear)"));
ok('pointercancel clears hint too',
  ov.includes("window.addEventListener('pointercancel', clear)"));
ok('keydown clears hint immediately',
  ov.includes("window.addEventListener('keydown', clear)"));
ok('listeners still cleaned up',
  ov.includes("window.removeEventListener('pointerdown', act)") &&
  ov.includes("window.removeEventListener('pointerup', clear)") &&
  ov.includes("window.removeEventListener('keydown', clear)"));
// Interval + reopen laws untouched.
ok('interval still recomputes from lastAct',
  ov.includes('setIdleMs(Date.now() - lastAct.current)'));
const deps = ov.match(
  /setIdleMs\(0\); \},\s*\[([^\]]*)\]\);/)?.[1] ?? '';
ok('reopen reset deps intact (V3.2290 control)',
  /\bactive\b/.test(deps) && deps.includes('step?.id') &&
  deps.includes('beat?.id'), deps);
ok('no new aria-label in overlay',
  ov.split('aria-label').length - 1 === 16,
  String(ov.split('aria-label').length - 1));
// Escalation thresholds unchanged while truly idle;
// cleared value shows no hint at once.
const tut: any = await import('../src/game/tutorial');
const step = tut.TUTORIAL_MAIN_STEPS[0];
const beats = tut.tutorialBeats(step, [], [], 1);
ok('cleared idle shows no hint immediately',
  tut.tutorialIdleHint(step, beats, 0) === null);
ok('level 1 at 8s, 2 at 20s, 3 at 40s (control)',
  tut.tutorialIdleHint(step, beats, 8000)?.level === 1 &&
  tut.tutorialIdleHint(step, beats, 20000)?.level === 2 &&
  tut.tutorialIdleHint(step, beats, 40000)?.level === 3);
ok('strong pulse still keyed to idle level >= 2',
  ov.includes('idleHint.level >= 2'));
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
  `v32291 ok ${pass}/${pass}`);
if (fail) process.exit(1);
