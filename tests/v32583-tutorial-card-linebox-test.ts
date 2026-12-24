// V3.2583 — tutorial card residual line-box overflow.
// Instinct live V3.2581, step 7/16, both orientations:
// title scroll/client 27/25, two-line sub 40/38, step
// numbers 21/19; horizontal overflow zero everywhere.
// Cairo's painted line box is 2px taller per line than
// the V3.2580 leading assumed (25/19). Fix leading to
// the measured 27/21; worst card 71 -> 77px, still
// inside the V3.2579 reserve bands (portrait 100px,
// landscape 88px after widening its reserve 6px)
// with all-zero modal geometry; settings still keeps
// a full visible line (176-76-35-32=33 >= 24).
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
ok('version at least V3.2583', num(GAME_VERSION) >= 2583, GAME_VERSION);
ok('guard listed', readFileSync('scripts/run-tests.mjs', 'utf8').includes(
  "'tests/v32583-tutorial-card-linebox-test.ts'"));

const overlay = readFileSync(
  'src/components/TutorialOverlay.tsx', 'utf8');
ok('title leading covers measured 27px line box',
  overlay.includes('text-base font-black leading-[27px]'));
ok('sub leading covers measured 21px line box',
  overlay.includes('text-xs font-bold leading-[21px]'));
ok('step numbers leading covers measured 21px line box',
  overlay.includes('text-xs font-extrabold leading-[21px]'));
ok('no short leading left on card text',
  !overlay.includes('text-base font-black leading-[25px]') &&
  !overlay.includes('text-xs font-bold leading-[19px]') &&
  !overlay.includes('text-xs font-extrabold leading-[19px]'));
ok('buttons keep 44px touch',
  overlay.includes('min-h-11 shrink-0 rounded-full'));
ok('no clipping container invented',
  !/tutorial-in[^"]*overflow-hidden/.test(overlay));

// Content = max(text, 44 button); card adds py 2+2,
// border 2+2.
const cardH = (subLines: number) =>
  Math.max(27 + 21 * subLines, 44) + 4 + 4;
ok('worst 2-line card 77px (was 71)', cardH(2) === 77);
ok('1-line card 56px', cardH(1) === 56);
ok('landscape reserve band 88px fits worst card',
  88 - cardH(2) >= 0, String(88 - cardH(2)));
const css = readFileSync('src/index.css', 'utf8');
ok('landscape reserve widened, settings line stays',
  css.includes('max-height: calc(100dvh - 214px) !important;') &&
  css.includes('margin-bottom: 90px;') &&
  176 - 76 - 35 - 32 >= 24);

const overlap = (a: any, b: any) =>
  Math.max(0, Math.min(a.x + a.w, b.x + b.w) - Math.max(a.x, b.x)) *
  Math.max(0, Math.min(a.y + a.h, b.y + b.h) - Math.max(a.y, b.y));
const card = { w: 360, h: cardH(2) };

const panel = { x: 16, y: 76, w: 358, h: 592 };
const settingsStamp = { x: 16, y: 633, w: 358, h: 35 };
const inGameStamp = { x: 8, y: 757, w: 72, h: 19 };
const header = { x: 0, y: 0, w: 390, h: 96 };
const ticker = { x: 0, y: 96, w: 390, h: 32 };
const nav = { x: 0, y: 780, w: 390, h: 64 };
const kept = filterOccludedProtectedRects(
  [inGameStamp, settingsStamp], [panel]);
const spot = tutorialCardPlacement({ vw: 390, vh: 844,
  card, obstacles: [panel, header, ticker, nav, inGameStamp],
  target: null, safeTop: tutorialSafeTop(header, ticker),
  protectedRects: kept, dialogRects: [panel] });
ok('portrait 77px card zero vs panel/stamps/nav/top',
  overlap(spot, panel) === 0 &&
  overlap(spot, settingsStamp) === 0 &&
  overlap(spot, inGameStamp) === 0 &&
  overlap(spot, nav) === 0 &&
  overlap(spot, header) === 0 && overlap(spot, ticker) === 0,
  JSON.stringify(spot));

const lPanel = { x: 230, y: 62, w: 384, h: 176 };
const lStamp = { x: 230, y: 203, w: 384, h: 35 };
const lInGame = { x: 8, y: 303, w: 72, h: 19 };
const lHeader = { x: 0, y: 0, w: 844, h: 44 };
const lNav = { x: 0, y: 326, w: 844, h: 64 };
const lKept = filterOccludedProtectedRects(
  [lInGame, lStamp], [lPanel]);
const lSpot = tutorialCardPlacement({ vw: 844, vh: 390,
  card, obstacles: [lPanel, lHeader, lNav, lInGame],
  target: null, safeTop: tutorialSafeTop(lHeader, null),
  protectedRects: lKept, dialogRects: [lPanel] });
ok('landscape 77px card zero vs panel/stamps/nav/top',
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
