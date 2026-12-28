// V3.2073 — ready AUD candidate: a glow target with only a
// 2px sliver on screen counted as on-screen (pickGlowTarget
// accepted any overlap > 0), so the ring clamped to the edge
// lit a place the player cannot see or press, and the
// offscreen direction hint never fired. A target counts as
// on screen only when a real part of it shows: at least a
// quarter of each dimension (and at least 12px, capped by
// its own size); otherwise the direction hint speaks.
import { readFileSync } from 'node:fs';
import { GAME_VERSION } from '../src/game/updateGuard';
let pass = 0, fail = 0;
const ok = (n: string, c: boolean, d = '') => {
  c ? pass++ : fail++;
  console.log(`${c ? 'PASS' : 'FAIL'} ${n}${c ? '' : ' ' + d}`);
};
ok('version at least V3.2073', Number(GAME_VERSION.replace('V3.','')) >= 2073, GAME_VERSION);
const runTests = readFileSync('scripts/run-tests.mjs', 'utf8');
ok('guard in curated list',
  runTests.includes("'tests/v32073-tutorial-glow-sliver-test.ts'"));
const tut: any = await import('../src/game/tutorial');
const VW = 390, VH = 844;
const cand = (x: number, y: number, w = 100, h = 44) =>
  ({ label: 'بطاقة بناء مقبرة', x, y, w, h, vw: VW, vh: VH,
    insideTutorial: false });
const pick = (cs: any[]) => tut.pickGlowTarget(cs, 'بطاقة بناء مقبرة');
const hint = (cs: any[]) =>
  tut.tutorialOffscreenHint(cs, 'بطاقة بناء مقبرة');
// The defect: 2px showing on each side counted as on screen.
ok('2px right sliver does not ring', pick([cand(VW - 2, 100)]) === null);
ok('2px left sliver does not ring', pick([cand(-98, 100)]) === null);
ok('2px bottom sliver does not ring', pick([cand(100, VH - 2)]) === null);
ok('2px top sliver does not ring', pick([cand(100, -42)]) === null);
// ...and the player gets the direction instead of silence.
ok('right sliver hints right', hint([cand(VW - 2, 100)])?.dir === 'right');
ok('left sliver hints left', hint([cand(-98, 100)])?.dir === 'left');
ok('bottom sliver hints below', hint([cand(100, VH - 2)])?.dir === 'below');
ok('top sliver hints above', hint([cand(100, -42)])?.dir === 'above');
// A real part showing still rings (old V3.1446 partial pin:
// 20px of a 60px chip), and a visible twin beats a sliver.
const partial = cand(VW - 20, 100, 60, 44);
ok('20px of 60px chip still rings', pick([partial]) === partial);
const full = cand(20, 700);
ok('visible twin beats sliver twin',
  pick([cand(VW - 2, 100), full]) === full);
ok('fully visible still rings', pick([full]) === full);
ok('no hint when ring shows', hint([full]) === null);
// Quarter rule on a big panel: 50px of 374 is a sliver,
// 100px of 374 is a real part the player can use.
ok('50px of 374px panel does not ring',
  pick([cand(VW - 50, 100, 374, 300)]) === null);
const panel = cand(VW - 100, 100, 374, 300);
ok('100px of 374px panel rings', pick([panel]) === panel);
// 390x844: ring for the partial chip clamps inside, and the
// card still dodges HUD + build sheet with zero overlap.
const ring = tut.clampGlowRing(
  { x: partial.x - 6, y: partial.y - 6, w: partial.w + 12,
    h: partial.h + 12 }, VW, VH);
ok('390x844 ring inside viewport', ring.x >= 0 && ring.y >= 0 &&
  ring.x + ring.w <= VW && ring.y + ring.h <= VH,
  JSON.stringify(ring));
const overlap = (a: any, b: any) =>
  Math.max(0, Math.min(a.x + a.w, b.x + b.w) - Math.max(a.x, b.x)) *
  Math.max(0, Math.min(a.y + a.h, b.y + b.h) - Math.max(a.y, b.y));
const hud = { x: 0, y: 0, w: 390, h: 64 };
const sheet = { x: 0, y: 520, w: 390, h: 324 };
const spot = tut.tutorialCardPlacement({ vw: VW, vh: VH,
  card: { w: 374, h: 170 }, obstacles: [hud, sheet], target: ring });
ok('390x844 card inside', spot.x >= 0 && spot.y >= 0 &&
  spot.x + 374 <= VW && spot.y + 170 <= VH, JSON.stringify(spot));
ok('390x844 zero overlap hud+sheet',
  overlap({ ...spot, w: 374, h: 170 }, hud) === 0 &&
  overlap({ ...spot, w: 374, h: 170 }, sheet) === 0,
  JSON.stringify(spot));
const { createFreshGameState, gameReducer } =
  await import('../src/game/gameState');
let s: any = createFreshGameState(1_700_000_000_000, 4242);
for (let i = 0; i < 60; i++)
  s = gameReducer(s, { type: 'TICK', now: 1_700_000_000_000 + i * 1000 });
ok('60 ticks sound', !!s && typeof s.gold === 'number');
console.log(`\n${pass}/${pass + fail}`);
if (fail) process.exit(1);
