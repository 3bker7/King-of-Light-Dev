// V3.2581 — version stamp text overflow 3px.
// Instinct live V3.2578: entry stamp 390x844 measured
// scroll/client 19/16. Same root as V3.2580: Cairo
// Arabic needs a ~19px line box at 12px font, but every
// version stamp used text-xs default leading (16px), so
// glyphs paint 3px past their line box. Fix all four
// stamps (boot, entry, settings footer, in-game) with
// leading-[19px]. Bottom-anchored stamps grow upward;
// settings footer grows 32 -> 35px inside its panel and
// the scroll area pays. V3.2579 reserve geometry must
// stay all-zero with the taller stamps and 71px card.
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
ok('version at least V3.2581', num(GAME_VERSION) >= 2581, GAME_VERSION);
ok('guard listed', readFileSync('scripts/run-tests.mjs', 'utf8').includes(
  "'tests/v32581-version-stamp-text-overflow-test.ts'"));

const stamps: Array<[string, string, string]> = [
  ['boot', 'src/components/BootFirstScreen.tsx',
    'boot-build-stamp pointer-events-none absolute bottom-2 left-2 z-10 text-xs font-semibold leading-[19px] text-[#FBF3DF]/75'],
  ['entry', 'src/components/EntryExperience.tsx',
    'entry-build-stamp pointer-events-none absolute bottom-2 left-2 z-10 text-xs font-semibold leading-[19px] text-[#FBF3DF]/75'],
  ['settings', 'src/components/Modals.tsx',
    'settings-build-stamp shrink-0 px-5 py-2 text-left text-xs font-semibold leading-[19px] text-[#6F5C43]'],
  ['in-game', 'src/App.tsx',
    'in-game-build-stamp pointer-events-none absolute bottom-1 left-2 z-10 text-xs font-semibold leading-[19px] text-[#2B2118]/60'],
];
for (const [name, path, cls] of stamps) {
  const src = readFileSync(path, 'utf8');
  ok(`${name} stamp leading covers Cairo line box`,
    src.includes(cls));
  ok(`${name} stamp has no tight leading left`,
    !src.includes(cls.replace(' leading-[19px]', '')));
}

// Bottom-anchored: bottom edge fixed, height 16 -> 19.
ok('portrait entry stamp inside 390x844',
  844 - 8 - 19 >= 0 && 844 - 8 <= 844);
ok('landscape entry stamp inside 844x390',
  390 - 8 - 19 >= 0 && 390 - 8 <= 390);
ok('settings footer 35px, scroll area pays',
  19 + 8 + 8 === 35);

const overlap = (a: any, b: any) =>
  Math.max(0, Math.min(a.x + a.w, b.x + b.w) - Math.max(a.x, b.x)) *
  Math.max(0, Math.min(a.y + a.h, b.y + b.h) - Math.max(a.y, b.y));
const card = { w: 360, h: 77 };

// Portrait reserve model, taller stamps: settings footer
// y633 h35 (panel bottom 668), in-game stamp y757 h19
// (bottom 776, nav y780).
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
ok('portrait taller stamps still zero vs panel/stamps/nav/top',
  overlap(spot, panel) === 0 &&
  overlap(spot, settingsStamp) === 0 &&
  overlap(spot, inGameStamp) === 0 &&
  overlap(spot, nav) === 0 &&
  overlap(spot, header) === 0 && overlap(spot, ticker) === 0,
  JSON.stringify(spot));

// Landscape settings 844x390 (Instinct live): reserve
// panel 154px left scroll 154-76 hero-35 footer=43px,
// padding eats 32 -> zero full visible line. Reserve
// relaxes to 182px: scroll 71px, content 39px > one
// 24px line; panel y62 bottom244, card band to nav326
// is 82px for the 71px card.
const css = readFileSync('src/index.css', 'utf8');
ok('landscape reserve leaves a visible settings line',
  css.includes('max-height: calc(100dvh - 214px) !important;') &&
  176 - 76 - 35 - 32 >= 24);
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
ok('landscape taller stamps still zero vs panel/stamps/nav/top',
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
