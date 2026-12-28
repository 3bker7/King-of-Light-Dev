// V3.2108 — owner tutorial defect follow-up (team
// research): on wide screens (2xl+) the advisor door
// «افتح المستشار» ringed nothing while the door was
// visible. The touch pill (data-ui advisor-touch,
// aria-label «المستشار — …») sits inside a 2xl:hidden
// wrapper, and the header row button that carries the
// advisor at 2xl (hidden 2xl:flex) had title only —
// the glow scans [aria-label], so no candidate
// matched «المستشار», and the V3.2106 menu fallback
// rightly never fires at 2xl (no pill). Now the wide
// row button carries the same dynamic aria-label as
// the pill, so the visible door rings itself at every
// width; below 2xl the row is 0x0 and the pill wins.
import { readFileSync } from 'node:fs';
import { GAME_VERSION } from '../src/game/updateGuard';
let pass = 0, fail = 0;
const ok = (n: string, c: boolean, d = '') => {
  c ? pass++ : fail++;
  console.log(`${c ? 'PASS' : 'FAIL'} ${n}${c ? '' : ' ' + d}`);
};
ok('version at least V3.2163', Number(GAME_VERSION.replace('V3.','')) >= 2163, GAME_VERSION);
const runTests = readFileSync('scripts/run-tests.mjs', 'utf8');
ok('guard in curated list',
  runTests.includes(
    "'tests/v32107-tutorial-advisor-wide-door-test.ts'"));
const tut: any = await import('../src/game/tutorial');
const words = (s: string) =>
  (s ?? '').split(/\s+/).filter(Boolean).length;
// Door beat names the advisor and targets its label.
const step = tut.tutorialStepById('advisor-goals');
const beat = tut.tutorialBeats(step, [], [], 1)[0];
ok('advisor door beat names place',
  beat?.labelAr === 'افتح المستشار' &&
  beat?.targetAr === 'المستشار' &&
  words(beat?.labelAr ?? '') < 12,
  JSON.stringify(beat));
// Source pins: the wide row button itself (the one
// with hidden 2xl:flex) carries an aria-label naming
// the advisor — title alone never rings.
const topBar = readFileSync('src/components/TopBar.tsx', 'utf8');
const wideAt = topBar.indexOf('relative hidden 2xl:flex');
const wideChunk = wideAt >= 0
  ? topBar.slice(Math.max(0, wideAt - 600), wideAt + 200) : '';
ok('wide advisor row has aria-label',
  wideChunk.includes('aria-label') &&
  wideChunk.includes('المستشار'),
  wideChunk.slice(-300));
ok('wide advisor label is dynamic like pill',
  wideChunk.includes('advisorStepAr') &&
  wideChunk.includes('advisorBadge'));
// Pill below 2xl keeps its label (phone door).
const pillAt = topBar.indexOf('data-ui="advisor-touch"');
const pillChunk = pillAt >= 0
  ? topBar.slice(pillAt, pillAt + 600) : '';
ok('advisor pill keeps aria-label',
  pillChunk.includes('aria-label') &&
  pillChunk.includes('المستشار'));
// Behaviour, wide 1600x900: row visible, pill folded
// 0x0 — the ring lands on the row itself.
const rowWide = { label: 'المستشار — نصائح مملكتك',
  x: 1200, y: 8, w: 110, h: 32, vw: 1600, vh: 900,
  insideTutorial: false, inSideMenu: true };
const pillFolded = { label: 'المستشار — نصائح مملكتك',
  x: 0, y: 0, w: 0, h: 0, vw: 1600, vh: 900,
  insideTutorial: false };
ok('wide ring lands on advisor row',
  tut.pickGlowTarget([pillFolded, rowWide],
    'المستشار') === rowWide);
ok('wide no menu fallback hijack',
  tut.tutorialMenuDoorFallback([pillFolded, rowWide],
    'المستشار') === null);
// Behaviour, phone 390x844: pill visible, row 0x0 in
// side menu — pill rings, no fallback needed.
const pillPhone = { label: 'المستشار — نصائح مملكتك',
  x: 250, y: 158, w: 110, h: 44, vw: 390, vh: 844,
  insideTutorial: false };
const rowFolded = { ...rowWide, x: 0, y: 0, w: 0, h: 0,
  vw: 390, vh: 844 };
ok('phone ring lands on advisor pill',
  tut.pickGlowTarget([rowFolded, pillPhone],
    'المستشار') === pillPhone);
// Card placement: zero overlap with the door ring and
// inside screen, phone and wide.
const overlap = (a: any, b: any) =>
  Math.max(0, Math.min(a.x + a.w, b.x + b.w) - Math.max(a.x, b.x)) *
  Math.max(0, Math.min(a.y + a.h, b.y + b.h) - Math.max(a.y, b.y));
for (const [name, vw, vh, obstacles, target] of [
  ['390x844 advisor pill', 390, 844,
    [{ x: 214, y: 158, w: 168, h: 44 }],
    { x: 244, y: 152, w: 122, h: 56 }],
  ['1600x900 advisor row', 1600, 900,
    [{ x: 0, y: 0, w: 1600, h: 48 }],
    { x: 1194, y: 2, w: 122, h: 44 }],
] as const) {
  const spot = tut.tutorialCardPlacement({ vw, vh,
    card: { w: 374, h: 110 }, obstacles: [...obstacles], target });
  ok(`${name} zero overlap card`,
    overlap(spot, target) === 0, JSON.stringify(spot));
  ok(`${name} inside screen`, spot.x >= 0 && spot.y >= 0 &&
    spot.x + spot.w <= vw && spot.y + spot.h <= vh);
}
// 60 ticks still sound.
const { createFreshGameState, gameReducer } =
  await import('../src/game/gameState');
let s: any = createFreshGameState(1_700_000_000_000, 4242);
for (let i = 0; i < 60; i++)
  s = gameReducer(s, { type: 'TICK', now: 1_700_000_000_000 + i * 1000 });
ok('60 ticks sound', !!s && typeof s.gold === 'number');
console.log(`\n${pass}/${pass + fail}`);
if (fail) process.exit(1);
