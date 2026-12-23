// V3.2567 — tutorial card covers settings text.
// Instinct live V3.2565: stamp coverage 0%, but card
// moved onto settings text. Root: in-game stamp sits
// behind the settings modal backdrop (unreadable),
// yet protected-first placement sacrificed the open
// panel to avoid it. Occluded stamps must not be
// protected; the settings stamp inside the dialog is.
import { readFileSync } from 'node:fs';
import { tutorialCardPlacement } from '../src/game/tutorial';
import { createFreshGameState, gameReducer }
  from '../src/game/gameState';
import { GAME_VERSION } from '../src/game/updateGuard';

let pass = 0, fail = 0;
const ok = (n: string, c: boolean, d = '') => {
  c ? pass++ : fail++;
  console.log(`${c ? 'PASS' : 'FAIL'} ${n}${c ? '' : ' ' + d}`);
};
const num = (v: string) => Number(v.replace('V3.', ''));
ok('version at least V3.2567', num(GAME_VERSION) >= 2567, GAME_VERSION);
ok('guard listed', readFileSync('scripts/run-tests.mjs', 'utf8').includes(
  "'tests/v32567-tutorial-settings-text-test.ts'"));

const tutorial: any = await import('../src/game/tutorial');
const filter = tutorial.filterOccludedProtectedRects;
ok('occlusion filter exported', typeof filter === 'function');

const panel = { x: 18, y: 76, w: 354, h: 692 };
const settingsStamp = { x: 18, y: 734, w: 354, h: 32 };
const inGameStamp = { x: 8, y: 760, w: 72, h: 16 };
const header = { x: 0, y: 0, w: 390, h: 120 };
const overlap = (a: any, b: any) =>
  Math.max(0, Math.min(a.x + a.w, b.x + b.w) - Math.max(a.x, b.x)) *
  Math.max(0, Math.min(a.y + a.h, b.y + b.h) - Math.max(a.y, b.y));

if (typeof filter === 'function') {
  const kept = filter([inGameStamp, settingsStamp], [panel]);
  ok('backdrop-occluded stamp dropped',
    !kept.includes(inGameStamp), JSON.stringify(kept));
  ok('settings stamp inside dialog kept',
    kept.includes(settingsStamp), JSON.stringify(kept));
  ok('no dialog keeps every stamp',
    filter([inGameStamp, settingsStamp], []).length === 2);
  const spot = tutorialCardPlacement({ vw: 390, vh: 844,
    card: { w: 360, h: 68 },
    obstacles: [header, panel], target: null, safeTop: 128,
    protectedRects: kept });
  ok('card clear of settings panel text',
    overlap(spot, panel) === 0, JSON.stringify(spot));
  ok('card clear of settings stamp',
    overlap(spot, settingsStamp) === 0, JSON.stringify(spot));
  const landscape = tutorialCardPlacement({ vw: 844, vh: 390,
    card: { w: 360, h: 68 },
    obstacles: [{ x: 230, y: 76, w: 384, h: 238 }],
    target: null, safeTop: 64,
    protectedRects: filter(
      [{ x: 8, y: 366, w: 72, h: 16 },
       { x: 230, y: 282, w: 384, h: 32 }],
      [{ x: 230, y: 76, w: 384, h: 238 }]) });
  ok('landscape card clear of settings panel',
    overlap(landscape, { x: 230, y: 76, w: 384, h: 238 }) === 0,
    JSON.stringify(landscape));
}
const overlay = readFileSync(
  'src/components/TutorialOverlay.tsx', 'utf8');
ok('overlay filters occluded protected rects',
  overlay.includes('filterOccludedProtectedRects'));

let sim: any = createFreshGameState(1_700_000_000_000, 4242);
for (let i = 0; i < 60; i++)
  sim = gameReducer(sim, { type: 'TICK' } as any);
ok('60 tick simulation sound',
  Number.isFinite(sim.gold) && sim.population >= 0);

console.log(`\n${pass} passed, ${fail} failed`);
if (fail) process.exit(1);
