// V3.2580 — tutorial card text overflow 3-5px.
// Instinct live V3.2578 (390x844): scroll/client overflow
// «خلصت الخطوة دي» 5px, «القمح يبقى دقيق…» 3px, step
// numbers 3px. Root in source: Cairo Arabic metrics need
// ~25px line box at 16px font and ~19px at 12px, but the
// card set leading-5 (20px) / leading-4 (16px) / text-xs
// default (16px) — glyphs paint past their line box and
// crowd the next line. No overflow-hidden, so nothing is
// clipped or untouchable; the fix is honest line-height,
// paid for by trimming card vertical padding (buttons
// stay min-h-11) so the V3.2579 reserve band and the
// all-zero modal geometry survive: worst card (2-line
// sub) 68 -> 71px, 1-line card 60 -> 52px.
import { readFileSync } from 'node:fs';
import {
  tutorialCardPlacement, filterOccludedProtectedRects,
  tutorialSafeTop,
} from '../src/game/tutorial';
import { createFreshGameState, gameReducer }
  from '../src/game/gameState';
import { GAME_VERSION } from '../src/game/updateGuard';

let pass = 0, fail = 0;
const ok = (n: string, c: boolean, d = '') => {
  c ? pass++ : fail++;
  console.log(`${c ? 'PASS' : 'FAIL'} ${n}${c ? '' : ' ' + d}`);
};
const num = (v: string) => Number(v.replace('V3.', ''));
ok('version at least V3.2580', num(GAME_VERSION) >= 2580, GAME_VERSION);
ok('guard listed', readFileSync('scripts/run-tests.mjs', 'utf8').includes(
  "'tests/v32580-tutorial-card-text-overflow-test.ts'"));

const overlay = readFileSync(
  'src/components/TutorialOverlay.tsx', 'utf8');
// Measured natural line boxes: 20+5 title, 16+3 sub/numbers.
ok('title leading covers Cairo line box',
  overlay.includes('text-base font-black leading-[25px]'));
ok('sub leading covers Cairo line box',
  overlay.includes('text-xs font-bold leading-[19px]'));
ok('step numbers leading covers Cairo line box',
  overlay.includes('text-xs font-extrabold leading-[19px]'));
ok('no tight leading left on card text',
  !overlay.includes('text-base font-black leading-5') &&
  !overlay.includes('text-xs font-bold leading-4'));
ok('card padding pays for line-height, buttons keep 44px',
  overlay.includes('py-0.5 pe-1.5 ps-4') &&
  overlay.includes('min-h-11 shrink-0 rounded-full'));
ok('no clipping container invented',
  !/tutorial-in[^"]*overflow-hidden/.test(overlay));

// Player-face lines stay under 12 words.
for (const s of ['خلصت الخطوة دي',
  'القمح يبقى دقيق، والدقيق يبقى خبز.'])
  ok(`line under 12 words: ${s.slice(0, 12)}`,
    s.split(/\s+/).length < 12);

// Geometry: content = max(text, 44 button); card adds
// py 2+2 and border 2+2.
const cardH = (subLines: number) =>
  Math.max(25 + 19 * subLines, 44) + 4 + 4;
ok('worst 2-line card 71px (was 68)',
  cardH(2) === 71, String(cardH(2)));
ok('1-line card 52px (was 60)', cardH(1) === 52, String(cardH(1)));

const overlap = (a: any, b: any) =>
  Math.max(0, Math.min(a.x + a.w, b.x + b.w) - Math.max(a.x, b.x)) *
  Math.max(0, Math.min(a.y + a.h, b.y + b.h) - Math.max(a.y, b.y));
const card = { w: 360, h: cardH(2) };

// Portrait 390x844 reserve model from V3.2579.
const panel = { x: 18, y: 76, w: 354, h: 592 };
const settingsStamp = { x: 18, y: 636, w: 354, h: 32 };
const inGameStamp = { x: 8, y: 760, w: 72, h: 16 };
const header = { x: 0, y: 0, w: 390, h: 96 };
const ticker = { x: 0, y: 96, w: 390, h: 32 };
const nav = { x: 0, y: 780, w: 390, h: 64 };
const kept = filterOccludedProtectedRects(
  [inGameStamp, settingsStamp], [panel]);
const spot = tutorialCardPlacement({ vw: 390, vh: 844,
  card, obstacles: [panel, header, ticker, nav, inGameStamp],
  target: null, safeTop: tutorialSafeTop(header, ticker),
  protectedRects: kept, dialogRects: [panel] });
ok('portrait taller card still zero vs panel/stamps/nav/top',
  overlap(spot, panel) === 0 &&
  overlap(spot, settingsStamp) === 0 &&
  overlap(spot, inGameStamp) === 0 &&
  overlap(spot, nav) === 0 &&
  overlap(spot, header) === 0 && overlap(spot, ticker) === 0,
  JSON.stringify(spot));

// Landscape 844x390 reserve model from V3.2579.
const lPanel = { x: 230, y: 76, w: 384, h: 154 };
const lStamp = { x: 230, y: 198, w: 384, h: 32 };
const lInGame = { x: 8, y: 366, w: 72, h: 16 };
const lHeader = { x: 0, y: 0, w: 844, h: 44 };
const lNav = { x: 0, y: 326, w: 844, h: 64 };
const lKept = filterOccludedProtectedRects(
  [lInGame, lStamp], [lPanel]);
const lSpot = tutorialCardPlacement({ vw: 844, vh: 390,
  card, obstacles: [lPanel, lHeader, lNav, lInGame],
  target: null, safeTop: tutorialSafeTop(lHeader, null),
  protectedRects: lKept, dialogRects: [lPanel] });
ok('landscape taller card still zero vs panel/stamps/nav/top',
  overlap(lSpot, lPanel) === 0 &&
  overlap(lSpot, lStamp) === 0 &&
  overlap(lSpot, lInGame) === 0 &&
  overlap(lSpot, lNav) === 0 &&
  overlap(lSpot, lHeader) === 0,
  JSON.stringify(lSpot));

let sim: any = createFreshGameState(1_700_000_000_000, 4242);
for (let i = 0; i < 60; i++)
  sim = gameReducer(sim, { type: 'TICK' } as any);
ok('60 tick simulation sound',
  Number.isFinite(sim.gold) && sim.population >= 0,
  `gold=${sim.gold} pop=${sim.population}`);

console.log(`\n${pass} passed, ${fail} failed`);
if (fail) process.exit(1);
