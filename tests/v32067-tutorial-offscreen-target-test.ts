// V3.2067 — owner defect follow-up: when the glow target is
// off screen or hidden inside a closed menu, the ring vanished
// and the card still said «بص على المكان المضيء» with no
// direction — a stuck player with zero design intelligence.
// Now the tutorial names the direction and the exact swipe, or
// honestly says the place is not shown yet.
import { readFileSync } from 'node:fs';
import { GAME_VERSION } from '../src/game/updateGuard';
let pass = 0, fail = 0;
const ok = (n: string, c: boolean, d = '') => {
  c ? pass++ : fail++;
  console.log(`${c ? 'PASS' : 'FAIL'} ${n}${c ? '' : ' ' + d}`);
};
ok('version at least V3.2067',
  Number(GAME_VERSION.replace('V3.', '')) >= 2067, GAME_VERSION);
const runTests = readFileSync('scripts/run-tests.mjs', 'utf8');
ok('guard in curated list',
  runTests.includes("'tests/v32067-tutorial-offscreen-target-test.ts'"));
const tut: any = await import('../src/game/tutorial');
ok('offscreen helper exists',
  typeof tut.tutorialOffscreenHint === 'function');
const cand = (x: number, y: number, label = 'افتح السوق') => ({
  label, x, y, w: 80, h: 44, vw: 390, vh: 844, insideTutorial: false });
const hint = (cs: any[]) => tut.tutorialOffscreenHint?.(cs, 'السوق');
// Visible target: no offscreen hint, ring does the work.
ok('visible target needs no hint', !hint([cand(100, 400)]));
// Each direction named with its swipe.
const below = hint([cand(100, 900)]);
ok('below named', below?.dir === 'below' &&
  below.textAr.includes('تحت'), JSON.stringify(below));
const above = hint([cand(100, -120)]);
ok('above named', above?.dir === 'above' &&
  above.textAr.includes('فوق'), JSON.stringify(above));
const left = hint([cand(-200, 400)]);
ok('left named', left?.dir === 'left' &&
  left.textAr.includes('شمال'), JSON.stringify(left));
const right = hint([cand(500, 400)]);
ok('right named', right?.dir === 'right' &&
  right.textAr.includes('يمين'), JSON.stringify(right));
// No matching place at all: honest hidden, never invented.
const hidden = hint([cand(100, 400, 'افتح البنك')]);
ok('hidden declared honestly', hidden?.dir === 'hidden' &&
  hidden.textAr.includes('مش ظاهر'), JSON.stringify(hidden));
// Zero-size / tutorial-internal matches never count as the place.
ok('zero-size match is hidden',
  hint([{ ...cand(100, 400), w: 0 }])?.dir === 'hidden');
ok('tutorial-internal match is hidden',
  hint([{ ...cand(100, 400), insideTutorial: true }])?.dir === 'hidden');
// A visible twin wins over an offscreen twin.
ok('visible twin wins', !hint([cand(100, 900), cand(100, 400)]));
// Nearest offscreen twin speaks, not the farthest.
ok('nearest twin speaks',
  hint([cand(100, 2000), cand(100, -120)])?.dir === 'above');
for (const h of [below, above, left, right, hidden])
  ok(`hint under 12 words ${h?.dir}`,
    (h?.textAr ?? 'x '.repeat(13)).split(/\s+/).length < 12, h?.textAr);
// 390x844: card with the offscreen line still dodges sheet+target.
const overlap = (a: any, b: any) =>
  Math.max(0, Math.min(a.x + a.w, b.x + b.w) - Math.max(a.x, b.x)) *
  Math.max(0, Math.min(a.y + a.h, b.y + b.h) - Math.max(a.y, b.y));
const sheet = { x: 0, y: 470, w: 390, h: 374 };
const spot = tut.tutorialCardPlacement({ vw: 390, vh: 844,
  card: { w: 374, h: 262 }, obstacles: [sheet], target: null });
ok('390x844 zero overlap sheet', overlap(spot, sheet) === 0,
  JSON.stringify(spot));
ok('390x844 inside screen', spot.x >= 0 && spot.y >= 0 &&
  spot.x + spot.w <= 390 && spot.y + spot.h <= 844);
const overlay = readFileSync('src/components/TutorialOverlay.tsx', 'utf8');
ok('overlay shows offscreen direction',
  overlay.includes('tutorialOffscreenHint') &&
  overlay.includes('tutorial-offscreen'));
ok('idle line yields to offscreen truth',
  /offHint \?/.test(overlay));
const { createFreshGameState, gameReducer } =
  await import('../src/game/gameState');
let s: any = createFreshGameState(1_700_000_000_000, 4242);
for (let i = 0; i < 60; i++)
  s = gameReducer(s, { type: 'TICK', now: 1_700_000_000_000 + i * 1000 });
ok('60 ticks sound', !!s && typeof s.gold === 'number');
console.log(`\n${pass}/${pass + fail}`);
if (fail) process.exit(1);
