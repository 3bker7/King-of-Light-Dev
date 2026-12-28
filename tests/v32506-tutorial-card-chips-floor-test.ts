// V3.2506 — Instinct live V3.2503: step-3 tutorial
// card covered the «الولايات» chip 63% at 390x844.
// Root (team audit): the chip was only a weighted
// obstacle and the hard safeTop floor stopped 4px
// ABOVE it (advice-pill bottom + 8), so any crowded
// live geometry — or the 300ms glide from a top spot
// to the low resting spot — rested/passed over the
// chip. Fix: safeTop floor = chips row bottom + 8,
// so the card always rests below the chips and the
// glide between resting spots never crosses them.
import { readFileSync } from 'node:fs';
import { GAME_VERSION } from '../src/game/updateGuard';
import { createFreshGameState, gameReducer }
  from '../src/game/gameState';
import { tutorialCardPlacement, tutorialObstacleRects,
  tutorialSafeTop } from '../src/game/tutorial';

let pass = 0, fail = 0;
const ok = (n: string, c: boolean) => {
  c ? pass++ : fail++;
  console.log(`${c ? 'PASS' : 'FAIL'} ${n}`); };
const read = (p: string) => readFileSync(p, 'utf8');

ok('version at least V3.2506', Number(GAME_VERSION.replace('V3.', '')) >= 2506);
ok('guard listed', read('scripts/run-tests.mjs')
  .includes('v32506-tutorial-card-chips-floor-test.ts'));

const overlay = read('src/components/TutorialOverlay.tsx');
ok('safeTop floor reads both chips',
  overlay.includes("chipBottomOf('goals-chip')") &&
  overlay.includes("chipBottomOf('provinces-chip')") &&
  overlay.includes('chipBottom ? chipBottom + 8 : 0'));

type R = { x: number; y: number; w: number; h: number };
const overlap = (a: R, b: R) =>
  Math.max(0, Math.min(a.x + a.w, b.x + b.w) -
    Math.max(a.x, b.x)) *
  Math.max(0, Math.min(a.y + a.h, b.y + b.h) -
    Math.max(a.y, b.y));

// The overlay formula after the fix.
const floorOf = (header: R | null, ticker: R | null,
    pill: R | null, chips: (R | null)[]) => {
  const chipBottom = Math.max(0, ...chips.map(
    (r) => (r ? r.y + r.h : 0)));
  return Math.max(tutorialSafeTop(header, ticker, pill),
    chipBottom ? chipBottom + 8 : 0);
};

// 390x844 place step, advice pill shown (audit rects):
// header+ticker 0..64, pill 70..128, chips 140..184,
// menu/advisor 190..226, build banner 176..230,
// mark ring 418..490, cancel 724..769, dock 780..844.
{
  const header = { x: 0, y: 0, w: 390, h: 40 };
  const ticker = { x: 0, y: 40, w: 390, h: 24 };
  const pill = { x: 12, y: 70, w: 366, h: 58 };
  const goals = { x: 12, y: 140, w: 150, h: 44 };
  const provinces = { x: 168, y: 140, w: 120, h: 44 };
  const raw = [header, ticker, pill, goals, provinces,
    { x: 38, y: 190, w: 177, h: 36 },
    { x: 221, y: 190, w: 140, h: 36 },
    { x: 48, y: 176, w: 294, h: 54 },
    { x: 90, y: 724, w: 210, h: 45 },
    { x: 0, y: 780, w: 390, h: 64 }];
  const obstacles = tutorialObstacleRects(raw, 390, 844);
  const mark = { x: 159, y: 418, w: 72, h: 72 };
  const spot = tutorialCardPlacement({ vw: 390, vh: 844,
    card: { w: 360, h: 60 }, obstacles, target: mark,
    safeTop: floorOf(header, ticker, pill,
      [goals, provinces]) });
  ok('390 card zero overlap provinces chip',
    overlap(spot, provinces) === 0);
  ok('390 card rests below chips +8',
    spot.y >= provinces.y + provinces.h + 8);
  // Crowded: an inspector sheet closes the middle band.
  // Old floor (136, above the chip) rests on the chip;
  // the chips floor keeps it clear.
  const crowded = tutorialObstacleRects(
    [...raw, { x: 8, y: 240, w: 374, h: 520 }], 390, 844);
  const newSpot = tutorialCardPlacement({ vw: 390,
    vh: 844, card: { w: 360, h: 60 },
    obstacles: crowded, target: mark,
    safeTop: floorOf(header, ticker, pill,
      [goals, provinces]) });
  // Defect premise: the old hard floor sat ABOVE the
  // chip bottom, so a top resting spot / glide could
  // cross it; the chips floor is below it by 8.
  ok('390 old floor above chip, new floor below +8',
    tutorialSafeTop(header, ticker, pill) <
      provinces.y + provinces.h &&
    floorOf(header, ticker, pill, [goals, provinces]) ===
      provinces.y + provinces.h + 8);
  ok('390 crowded chips floor zero chip overlap',
    overlap(newSpot, provinces) === 0 &&
    newSpot.y >= provinces.y + provinces.h + 8);
}

// 844x390 place step, advice pill shown: chips
// 148..192, dock 326..390, mark ring centred.
{
  const header = { x: 0, y: 0, w: 844, h: 40 };
  const ticker = { x: 0, y: 40, w: 844, h: 24 };
  const pill = { x: 12, y: 70, w: 500, h: 58 };
  const goals = { x: 12, y: 148, w: 150, h: 44 };
  const provinces = { x: 168, y: 148, w: 120, h: 44 };
  const raw = [header, ticker, pill, goals, provinces,
    { x: 640, y: 148, w: 190, h: 44 },
    { x: 300, y: 140, w: 294, h: 54 },
    { x: 317, y: 270, w: 210, h: 44 },
    { x: 0, y: 326, w: 844, h: 64 }];
  const obstacles = tutorialObstacleRects(raw, 844, 390);
  const mark = { x: 386, y: 159, w: 72, h: 72 };
  const spot = tutorialCardPlacement({ vw: 844, vh: 390,
    card: { w: 360, h: 60 }, obstacles, target: mark,
    safeTop: floorOf(header, ticker, pill,
      [goals, provinces]) });
  ok('844 card zero overlap provinces chip',
    overlap(spot, provinces) === 0);
  ok('844 card rests below chips +8',
    spot.y >= provinces.y + provinces.h + 8);
}

let s = createFreshGameState();
for (let i = 0; i < 60; i++)
  s = gameReducer(s, { type: 'TICK', seconds: 1 } as never);
ok('sim60 finite', Number.isFinite(s.gold) &&
  s.citizens.length > 0);
console.log(`\n${pass}/${pass + fail} passed`);
if (fail) process.exit(1);
