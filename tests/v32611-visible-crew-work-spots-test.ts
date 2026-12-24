// V3.2611 — visible multi-worker crews on one doorstep
// point. Full audit of THEMES workers>=2 against
// getBuildingAnchors workSpots: after V3.2610 six themes
// still fell through to the single default doorstep spot.
// Three are indoor service (restaurant/hotel/theater):
// staff enter and stay hidden inside the workplace all
// shift (INDOOR_SERVICE_THEMES), so one arrival point is
// not a standing defect. The other three work VISIBLE at
// the frontage — blacksmith (2, half), workshop (3,
// full), grand_market (3, full) — and chooseWorkSpotIdx
// cannot separate a one-spot claim: every worker claims
// idx 0 all shift, standing only on a personal offset
// (0.55u at a deterministic per-id angle, so two ids can
// land on the same point) with station mill capped at
// 0.45u (hammer/serve) around that shared anchor — the
// owner workers-inside/right-beside + real-movement law,
// same defect class as V3.2610. Fix: distinct front spots
// flanking the door line (half spread 1.2u inside the
// 1.75u half-frontage, full spread 1.6u like the mines;
// three-crew themes also keep the doorstep centre), all
// outside the footprint, 0.9u from its edge, so station
// mill (0.55 personal + 0.45 cap = 1.0u from own spot)
// stays inside the 1.8 far-from-work cut.
import { readFileSync } from 'node:fs';
import { THEMES } from '../src/game/constants';
import {
  getBuildingAnchors,
  getSlotWorldCenterFromCell,
} from '../src/world3d/anchors';
import { millAnchorCap } from '../src/world3d/peopleAgents';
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
ok('version at least V3.2611', num(GAME_VERSION) >= 2611,
  GAME_VERSION);
ok('guard listed', readFileSync('scripts/run-tests.mjs', 'utf8')
  .includes("'tests/v32611-visible-crew-work-spots-test.ts'"));

const rectDist = (p: any, r: any) => Math.hypot(
  Math.max(r.minX - p.x, 0, p.x - r.maxX),
  Math.max(r.minZ - p.z, 0, p.z - r.maxZ));
const minSep = (pts: any[]) => Math.min(...pts.flatMap(
  (a, i) => pts.slice(i + 1).map((b) =>
    Math.hypot(a.x - b.x, a.z - b.z))));

const CREW = ['blacksmith', 'workshop', 'grand_market'] as const;
for (const theme of CREW) {
  const def = (THEMES as any)[theme];
  for (const slot of [0, 1] as const) {
    const a = getBuildingAnchors(theme, def.footprint, slot,
      { x: 0, z: 0 });
    ok(`${theme} slot${slot} one spot per worker`,
      a.workSpots.length === def.workers,
      `${a.workSpots.length} spots ${def.workers} workers`);
    ok(`${theme} slot${slot} spots distinct beside workplace`,
      a.workSpots.length === def.workers &&
      minSep(a.workSpots) >= 1.3 &&
      a.workSpots.every((s) =>
        rectDist(s, a.footprintRect) > 0.5 &&
        rectDist(s, a.footprintRect) <= 0.95),
      JSON.stringify(a.workSpots));
  }
  // East approach (sea blocking the south door): spots
  // follow the door line, never stay on the wet side.
  const east = getBuildingAnchors(theme, def.footprint, 0,
    { x: 0, z: 0 }, { seaCoords: [{ x: 0, z: 11 }] });
  ok(`${theme} east door keeps crew spots`,
    east.approachOffset.dCol === 1 &&
    east.workSpots.length === def.workers &&
    east.workSpots.every((s) =>
      Math.abs(s.x - east.doorstep.x) < 0.01 &&
      rectDist(s, east.footprintRect) <= 0.95),
    JSON.stringify(east.workSpots));
  // Station mill stays inside the 1.8 far-from-work cut:
  // personal offset 0.55 + station cap 0.45 = 1.0.
  const action = actionForRole('worker', theme);
  ok(`${theme} station cap keeps worker at spot`,
    millAnchorCap('WORKING', false, action, theme) === 0.45 &&
    0.55 + 0.45 < 1.8, action);
}

// Full audit: no multi-worker theme is left on one spot
// except the indoor-service three, whose staff are
// inside the building (hidden) during the shift.
const people = readFileSync('src/world3d/peopleAgents.ts', 'utf8');
const indoorBlock = people.slice(
  people.indexOf('INDOOR_SERVICE_THEMES'),
  people.indexOf(']);', people.indexOf('INDOOR_SERVICE_THEMES')));
const INDOOR = ['restaurant', 'hotel', 'theater'];
for (const [theme, def] of Object.entries(THEMES as any)) {
  if ((def.workers ?? 0) < 2) continue;
  const a = getBuildingAnchors(theme as any, def.footprint, 0,
    { x: 0, z: 0 });
  if (INDOOR.includes(theme)) {
    ok(`${theme} crew works inside (indoor service)`,
      indoorBlock.includes(`'${theme}'`) &&
      a.workSpots.length >= 1,
      `${a.workSpots.length} spots`);
  } else {
    ok(`${theme} visible crew has distinct spots`,
      a.workSpots.length >= 2,
      `${a.workSpots.length} spots ${def.workers} workers`);
  }
}

// Honest neighbours unchanged.
const shop = getBuildingAnchors('shop',
  (THEMES as any).shop.footprint, 0, { x: 0, z: 0 });
ok('one-worker shop keeps single doorstep',
  shop.workSpots.length === 1);
const kiln = getBuildingAnchors('brick_kiln', 'full', 0,
  { x: 0, z: 0 });
ok('V3.2610 kiln keeps two front spots',
  kiln.workSpots.length === 2);
const center = getSlotWorldCenterFromCell({ x: 0, z: 0 },
  'half', 0);
const smith = getBuildingAnchors('blacksmith', 'half', 0,
  { x: 0, z: 0 });
ok('blacksmith flanks symmetric on frontage',
  smith.workSpots.length === 2 &&
  Math.abs((smith.workSpots[0].x + smith.workSpots[1].x) / 2
    - center.x) < 0.01,
  JSON.stringify(smith.workSpots));

let sim: any = createFreshGameState(1_700_000_000_000, 4242);
for (let i = 0; i < 60; i++)
  sim = gameReducer(sim, { type: 'TICK' } as any);
ok('60 tick simulation sound',
  Number.isFinite(sim.gold) && sim.population >= 0,
  `gold=${sim.gold} pop=${sim.population}`);

console.log(`\n${pass} passed, ${fail} failed`);
if (fail) process.exit(1);
