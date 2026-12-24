// V3.2614 — frontage crews field-rotating through each
// other's claimed spots. coal_mine and the V3.2610
// industry/grove five (brick_kiln, glass_furnace,
// steel_furnace, rubber_grove, gear_workshop) sit in
// WALKABLE_FIELD_THEMES, so the WORKING branch took the
// field-rotation path: every 3.2-5.6s each worker's
// workSpotIdx incremented unconditionally, with no claim
// condition — a fully staffed crew walked onto each
// other's claimed front spots, shared them while timers
// were out of phase, and crossed paths all shift,
// undoing the V3.2613 claim law. Their spots are
// frontage stations OUTSIDE the footprint (mine face /
// kiln front, 0.9u from the edge), exactly like
// iron_mine and workshop, whose crews never rotate:
// they tend their own claimed spot with station mill
// capped at 0.45u (dig/hammer/tend). True field themes
// keep rotating: their spots lie INSIDE the plot they
// tend. WALKABLE_FIELD_THEMES itself is untouched —
// field-entry/pathing law still names these plots.
import { readFileSync } from 'node:fs';
import { THEMES } from '../src/game/constants';
import {
  getBuildingAnchors,
  WALKABLE_FIELD_THEMES,
} from '../src/world3d/anchors';
import * as people from '../src/world3d/peopleAgents';
import { actionForRole } from '../src/world3d/actionPose';
import { createFreshGameState, gameReducer }
  from '../src/game/gameState';
import { GAME_VERSION } from '../src/game/updateGuard';

let pass = 0, fail = 0;
const ok = (n: string, c: boolean, d = '') => {
  c ? pass++ : fail++;
  console.log(`${c ? 'PASS' : 'FAIL'} ${n}${c ? '' : ' ' + d}`);
};
const num = (v: string) => Number(v.replace('V3.', ''));
ok('version at least V3.2614', num(GAME_VERSION) >= 2614,
  GAME_VERSION);
ok('guard listed', readFileSync('scripts/run-tests.mjs', 'utf8')
  .includes(
    "'tests/v32614-frontage-station-rotation-test.ts'"));

const rotates = (people as any).rotatesBetweenWorkSpots as
  ((theme: string, count: number) => boolean) | undefined;
ok('rotation classifier exported',
  typeof rotates === 'function');

const inside = (s: any, r: any) =>
  s.x >= r.minX && s.x <= r.maxX &&
  s.z >= r.minZ && s.z <= r.maxZ;

const STATION = ['coal_mine', 'brick_kiln', 'glass_furnace',
  'steel_furnace', 'rubber_grove', 'gear_workshop'] as const;
for (const theme of STATION) {
  const def = (THEMES as any)[theme];
  const a = getBuildingAnchors(theme, def.footprint, 0,
    { x: 0, z: 0 });
  ok(`${theme} frontage spots outside footprint`,
    a.workSpots.length === def.workers &&
    a.workSpots.every((s) => !inside(s, a.footprintRect)),
    JSON.stringify(a.workSpots));
  ok(`${theme} crew does not field-rotate`,
    rotates?.(theme, a.workSpots.length) === false);
  // Station mill instead: own claimed spot, 0.45u cap,
  // personal offset 0.55u — inside the 1.8 far cut.
  const role = theme === 'coal_mine' ? 'miner' : 'worker';
  const action = actionForRole(role, theme);
  ok(`${theme} station mill cap 0.45`,
    people.millAnchorCap('WORKING', false, action, theme)
      === 0.45 && 0.55 + 0.45 < 1.8, action);
  // Inside the hall is not at the face: no rotation
  // exemption from the far-from-work cut.
  ok(`${theme} inside hall not rotation-exempt`,
    !people.fieldRotationInsideWorkplace(
      theme as any, a.workSpots.length, 0, 0,
      a.footprintRect));
}

const FIELD = ['farm', 'wheat_farm', 'cotton_farm',
  'flax_farm', 'orchard', 'palm_grove', 'tea_farm',
  'sheep_pasture', 'pasture', 'forest'] as const;
for (const theme of FIELD) {
  const def = (THEMES as any)[theme];
  const a = getBuildingAnchors(theme, def.footprint, 0,
    { x: 0, z: 0 });
  ok(`${theme} spots inside tended plot`,
    a.workSpots.length > 1 &&
    a.workSpots.every((s) => inside(s, a.footprintRect)),
    JSON.stringify(a.workSpots));
  ok(`${theme} crew still field-rotates`,
    rotates?.(theme, a.workSpots.length) === true);
}

// Full audit: classification agrees with geometry for
// every walkable-field theme — rotate iff spots inside.
for (const theme of WALKABLE_FIELD_THEMES) {
  const def = (THEMES as any)[theme];
  const a = getBuildingAnchors(theme, def.footprint, 0,
    { x: 0, z: 0 });
  const spotsInside = a.workSpots.length > 1 &&
    a.workSpots.every((s) => inside(s, a.footprintRect));
  ok(`${theme} rotation matches spot geometry`,
    rotates?.(theme, a.workSpots.length) === spotsInside,
    `rotates=${rotates?.(theme, a.workSpots.length)} ` +
    `inside=${spotsInside}`);
}

// Honest neighbours: non-field frontage crews already
// mill at their claimed spot and must keep doing so;
// a single spot never rotates.
for (const theme of ['iron_mine', 'copper_mine', 'workshop',
  'blacksmith', 'grand_market', 'shop'] as const) {
  const def = (THEMES as any)[theme];
  const a = getBuildingAnchors(theme, def.footprint, 0,
    { x: 0, z: 0 });
  ok(`${theme} neighbour does not field-rotate`,
    rotates?.(theme, a.workSpots.length) === false);
}
ok('single spot never rotates',
  rotates?.('wheat_farm', 1) === false);
ok('field-entry set unchanged',
  STATION.every((t) => WALKABLE_FIELD_THEMES.has(t as any)));

// Wiring: the WORKING branch gates rotation on the
// classifier, the increment stays for true fields, and
// station crews fall through to stepMill.
const src = readFileSync('src/world3d/peopleAgents.ts', 'utf8');
ok('branch gates on classifier',
  src.includes(
    'rotatesBetweenWorkSpots(a.workSpot.themeId,'));
ok('field increment kept',
  src.includes(
    'a.workSpotIdx = (a.workSpotIdx + 1) % ' +
    'a.workSpot.workSpots.length'));
ok('station crews fall to mill',
  src.includes('} else if (this.stepMill(a, dt)) {'));

let sim: any = createFreshGameState(1_700_000_000_000, 4242);
for (let i = 0; i < 60; i++)
  sim = gameReducer(sim, { type: 'TICK' } as any);
ok('60 tick simulation sound',
  Number.isFinite(sim.gold) && sim.population >= 0,
  `gold=${sim.gold} pop=${sim.population}`);

console.log(`\n${pass} passed, ${fail} failed`);
if (fail) process.exit(1);
