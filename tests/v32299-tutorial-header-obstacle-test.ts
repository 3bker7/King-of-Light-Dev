// V3.2299 — Instinct live V3.2296 at 390x844 measured the
// tutorial card [8,8,374,177.3] covering the header
// [0,0,390,44]: 374x36 = 78.4% of the header hidden.
// Mechanism: the obstacle registry counted only header
// fragments (hud-vitals + settings gear), never the whole
// header bar, so the stock/fold/badge/clock lane was free
// in the placement score. Fix: tag and count the whole
// header, and dedupe obstacles geometrically — DOM nesting
// must not drop the fixed menu pill / advisor / side menu
// that live inside <header> but render far below it.
import { readFileSync } from 'node:fs';
import { createFreshGameState, gameReducer } from '../src/game/gameState';
import { GAME_VERSION } from '../src/game/updateGuard';
let pass = 0, fail = 0;
const ok = (n: string, c: boolean, d = '') => {
  c ? pass++ : fail++;
  console.log(`${c ? 'PASS' : 'FAIL'} ${n}${c ? '' : ' ' + d}`);
};
ok('version at least V3.2299', Number(GAME_VERSION.replace('V3.', '')) >= 2299, GAME_VERSION);
const runTests = readFileSync('scripts/run-tests.mjs', 'utf8');
ok('guard in curated list',
  runTests.includes(
    "'tests/v32299-tutorial-header-obstacle-test.ts'"));
const overlay = readFileSync(
  'src/components/TutorialOverlay.tsx', 'utf8');
const topBar = readFileSync('src/components/TopBar.tsx', 'utf8');
ok('header bar tagged for the registry',
  topBar.includes('data-ui="top-header"'));
ok('registry counts the whole header',
  overlay.includes('[data-ui="top-header"]'));
ok('obstacle dedupe is geometric, not DOM nesting',
  overlay.includes('tutorialObstacleRects') &&
  !/obstacleEls\.some\(\s*\(o\) => o !== n && o\.contains\(n\)\)/
    .test(overlay));

const tut: any = await import('../src/game/tutorial');
const header = { x: 0, y: 0, w: 390, h: 44 };
const hud = { x: 96, y: 4, w: 250, h: 36 };
const settings = { x: 4, y: 4, w: 44, h: 36 };
const pill = { x: 190, y: 158, w: 110, h: 44 };
const advisor = { x: 306, y: 158, w: 76, h: 44 };
const side = { x: 202, y: 210, w: 176, h: 520 };
const goals = { x: 12, y: 108, w: 120, h: 44 };
const homes = { x: 0, y: 780, w: 390, h: 64 };
const deduped = typeof tut.tutorialObstacleRects === 'function'
  ? tut.tutorialObstacleRects(
    [header, hud, settings, pill, advisor, side, goals, homes,
     { ...header },
     { x: 0, y: 0, w: 390, h: 844 },
     { x: -500, y: 0, w: 100, h: 40 },
     { x: 0, y: 0, w: 0, h: 0 }], 390, 844)
  : [];
const has = (r: any) => deduped.some((o: any) =>
  o.x === r.x && o.y === r.y && o.w === r.w && o.h === r.h);
ok('whole header counted once',
  deduped.filter((o: any) => o.w === 390 && o.h === 44).length === 1,
  JSON.stringify(deduped));
ok('header fragments not double-counted',
  !has(hud) && !has(settings));
ok('fixed pill/advisor below header retained',
  has(pill) && has(advisor));
ok('open side menu below header retained', has(side));
ok('fullscreen/offscreen/empty layers skipped',
  !deduped.some((o: any) => o.h === 844) &&
  deduped.every((o: any) => o.w > 0 && o.h > 0 && o.x + o.w > 0));

const overlap = (a: any, b: any) =>
  Math.max(0, Math.min(a.x + a.w, b.x + b.w) - Math.max(a.x, b.x)) *
  Math.max(0, Math.min(a.y + a.h, b.y + b.h) - Math.max(a.y, b.y));
const card = { w: 374, h: 177.3 };
const target = { x: 330, y: 4, w: 52, h: 36 };
// Measured state, side menu open: header must stay visible.
let spot = tut.tutorialCardPlacement({ vw: 390, vh: 844, card,
  obstacles: deduped, target });
ok('390x844 card inside screen',
  spot.x >= 8 && spot.y >= 8 && spot.x + spot.w <= 382 &&
  spot.y + spot.h <= 836, JSON.stringify(spot));
ok('390x844 zero overlap with header (side menu open)',
  overlap(spot, header) === 0, JSON.stringify(spot));
ok('390x844 glow target in header uncovered',
  overlap(spot, target) === 0, JSON.stringify(spot));
// Side menu closed: the free band below the pill row is used,
// zero overlap with every counted obstacle.
const closed = deduped.filter((o: any) => o !== side &&
  !(o.x === side.x && o.y === side.y));
spot = tut.tutorialCardPlacement({ vw: 390, vh: 844, card,
  obstacles: closed, target });
ok('390x844 free band zero overlap all obstacles',
  closed.every((o: any) => overlap(spot, o) === 0),
  JSON.stringify(spot));
ok('no new aria-label on the header tag',
  !/data-ui="top-header"[^>]*aria-label/.test(topBar));
let sim: any = createFreshGameState(7);
const t0 = Date.now();
for (let i = 0; i < 60; i++)
  sim = gameReducer(sim, { type: 'TICK', now: t0 + i * 1000 } as never);
ok('60 ticks bounded',
  sim.satisfaction >= 0 && sim.satisfaction <= 100);
console.log(fail ? `${fail} FAIL (${pass} pass)` :
  `v32299 ok ${pass}/${pass}`);
if (fail) process.exit(1);
