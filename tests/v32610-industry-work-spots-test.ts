// V3.2610 — newer industry/grove workplaces had no work
// spots of their own. brick_kiln, glass_furnace,
// steel_furnace, rubber_grove and gear_workshop (the
// V3.144-V3.146 buildings) are walkable-field themes with
// 2 workers each, yet getBuildingAnchors fell through to
// the default single doorstep spot: both workers claimed
// the identical point 4.5u south of centre all shift
// (chooseWorkSpotIdx cannot separate a one-spot claim,
// personal offset only 0.55u) and the field-rotation
// branch never ran (it needs >1 spot), so the pair stood
// static in the empty margin beside the building — the
// owner workers-inside/right-beside + movement law.
// Mines/quarry/palace already solve this with two front
// spots flanking the door line; these five join that case.
// Spots stay outside the footprint (no clipping the hall),
// 0.9u from its edge, midpoint 1.6u from the nearest spot
// so the 1.8 far-from-work cut never re-routes mid-swap.
import { readFileSync } from 'node:fs';
import { THEMES } from '../src/game/constants';
import { getBuildingAnchors } from '../src/world3d/anchors';
import { createFreshGameState, gameReducer }
  from '../src/game/gameState';
import { GAME_VERSION } from '../src/game/updateGuard';

let pass = 0, fail = 0;
const ok = (n: string, c: boolean, d = '') => {
  c ? pass++ : fail++;
  console.log(`${c ? 'PASS' : 'FAIL'} ${n}${c ? '' : ' ' + d}`);
};
const num = (v: string) => Number(v.replace('V3.', ''));
ok('version at least V3.2610', num(GAME_VERSION) >= 2610,
  GAME_VERSION);
ok('guard listed', readFileSync('scripts/run-tests.mjs', 'utf8')
  .includes("'tests/v32610-industry-work-spots-test.ts'"));

const FIVE = ['brick_kiln', 'glass_furnace', 'steel_furnace',
  'rubber_grove', 'gear_workshop'] as const;
for (const theme of FIVE) {
  const def = (THEMES as any)[theme];
  const a = getBuildingAnchors(theme, def.footprint, 0,
    { x: 0, z: 0 });
  ok(`${theme} crew of two`, def.workers === 2,
    String(def.workers));
  ok(`${theme} two distinct work spots`,
    a.workSpots.length === 2 &&
    Math.hypot(a.workSpots[0].x - a.workSpots[1].x,
      a.workSpots[0].z - a.workSpots[1].z) >= 3,
    JSON.stringify(a.workSpots));
  ok(`${theme} spots outside hall, beside workplace`,
    a.workSpots.every((s) =>
      (s.z > a.footprintRect.maxZ ||
        s.z < a.footprintRect.minZ ||
        s.x > a.footprintRect.maxX ||
        s.x < a.footprintRect.minX) &&
      Math.abs(s.x) <= 5 && Math.abs(s.z) <= 5),
    JSON.stringify(a.workSpots));
  const second = a.workSpots[1] ?? a.workSpots[0];
  const mid = {
    x: (a.workSpots[0].x + second.x) / 2,
    z: (a.workSpots[0].z + second.z) / 2,
  };
  const nearest = Math.min(...a.workSpots.map((s) =>
    Math.hypot(s.x - mid.x, s.z - mid.z)));
  ok(`${theme} swap midpoint inside 1.8 cut`,
    a.workSpots.length === 2 && nearest <= 1.8,
    nearest.toFixed(3));
}

// Honest neighbours unchanged: field spots stay inside,
// mines keep their two front spots, a one-worker shop
// keeps its single doorstep.
const farm = getBuildingAnchors('wheat_farm', 'full', 0,
  { x: 0, z: 0 });
ok('farm spots still inside field',
  farm.workSpots.length === 2 && farm.workSpots.every((s) =>
    s.x >= farm.footprintRect.minX &&
    s.x <= farm.footprintRect.maxX &&
    s.z >= farm.footprintRect.minZ &&
    s.z <= farm.footprintRect.maxZ));
const mine = getBuildingAnchors('iron_mine', 'full', 0,
  { x: 0, z: 0 });
// V3.2612: three-worker mine keeps flanks + doorstep centre.
ok('mine keeps three front spots', mine.workSpots.length === 3);
const shop = getBuildingAnchors('shop',
  (THEMES as any).shop.footprint, 0, { x: 0, z: 0 });
ok('one-worker shop keeps single doorstep',
  shop.workSpots.length === 1);

let sim: any = createFreshGameState(1_700_000_000_000, 4242);
for (let i = 0; i < 60; i++)
  sim = gameReducer(sim, { type: 'TICK' } as any);
ok('60 tick simulation sound',
  Number.isFinite(sim.gold) && sim.population >= 0,
  `gold=${sim.gold} pop=${sim.population}`);

console.log(`\n${pass} passed, ${fail} failed`);
if (fail) process.exit(1);
