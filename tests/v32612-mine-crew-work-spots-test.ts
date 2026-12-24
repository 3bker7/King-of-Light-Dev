// V3.2612 — three-worker mines on two work spots.
// Audited residual from V3.2611: coal/iron/copper/gold
// mines staff 3 workers but the mine frontage case in
// anchors.ts offers only the two flank spots, so the
// third miner shares a claimed spot all shift (personal
// offset 0.55u only, two ids can coincide) — owner
// workers-inside/right-beside + real-movement law, same
// defect class as V3.2610/V3.2611. Fix: a three-crew
// mine also keeps the doorstep centre (like workshop /
// grand_market in V3.2611): flank(-1.6), doorstep,
// flank(+1.6), outside the footprint, 0.9u from its
// edge, water/footprint/playable filtered. Two-worker
// neighbours (quarry/gem/oil/industry) keep two spots.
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
ok('version at least V3.2612', num(GAME_VERSION) >= 2612,
  GAME_VERSION);
ok('guard listed', readFileSync('scripts/run-tests.mjs', 'utf8')
  .includes("'tests/v32612-mine-crew-work-spots-test.ts'"));

const rectDist = (p: any, r: any) => Math.hypot(
  Math.max(r.minX - p.x, 0, p.x - r.maxX),
  Math.max(r.minZ - p.z, 0, p.z - r.maxZ));
const minSep = (pts: any[]) => Math.min(...pts.flatMap(
  (a, i) => pts.slice(i + 1).map((b) =>
    Math.hypot(a.x - b.x, a.z - b.z))));

const MINES = ['coal_mine', 'iron_mine', 'copper_mine',
  'gold_mine'] as const;
for (const theme of MINES) {
  const def = (THEMES as any)[theme];
  ok(`${theme} staffs three`, def.workers === 3,
    `${def.workers}`);
  for (const slot of [0, 1] as const) {
    const a = getBuildingAnchors(theme, def.footprint, slot,
      { x: 0, z: 0 });
    ok(`${theme} slot${slot} one spot per miner`,
      a.workSpots.length === def.workers,
      `${a.workSpots.length} spots ${def.workers} workers`);
    ok(`${theme} slot${slot} spots distinct beside mine`,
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
  ok(`${theme} east door keeps three spots`,
    east.approachOffset.dCol === 1 &&
    east.workSpots.length === def.workers &&
    east.workSpots.every((s) =>
      Math.abs(s.x - east.doorstep.x) < 0.01 &&
      rectDist(s, east.footprintRect) <= 0.95),
    JSON.stringify(east.workSpots));
}

// Full audit: every visible multi-worker crew now has
// one spot per worker; indoor service stays excepted.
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
    ok(`${theme} visible crew one spot per worker`,
      a.workSpots.length >= def.workers,
      `${a.workSpots.length} spots ${def.workers} workers`);
  }
}

// Honest neighbours unchanged.
for (const theme of ['quarry', 'gem_mine', 'oil_well',
  'brick_kiln'] as const) {
  const def = (THEMES as any)[theme];
  const a = getBuildingAnchors(theme, def.footprint, 0,
    { x: 0, z: 0 });
  ok(`${theme} two-worker keeps two spots`,
    def.workers === 2 && a.workSpots.length === 2,
    `${a.workSpots.length} spots`);
}

let sim: any = createFreshGameState(1_700_000_000_000, 4242);
for (let i = 0; i < 60; i++)
  sim = gameReducer(sim, { type: 'TICK' } as any);
ok('60 tick simulation sound',
  Number.isFinite(sim.gold) && sim.population >= 0,
  `gold=${sim.gold} pop=${sim.population}`);

console.log(`\n${pass} passed, ${fail} failed`);
if (fail) process.exit(1);
