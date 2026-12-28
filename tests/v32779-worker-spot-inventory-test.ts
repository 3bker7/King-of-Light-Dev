// V3.2779 — every job inside or immediately beside its
// workplace (dev only): full inventory of worker themes —
// each crew member owns a distinct work spot inside the
// plot or on the door line beside the building (sea crew
// on the shoreline), never one shared point for a whole
// crew and never an empty-cube gap. Public untouched.
import { readFileSync } from 'node:fs';
import { GAME_VERSION } from '../src/game/updateGuard';
import { THEMES } from '../src/game/constants';
import {
  getBuildingAnchors, isPointInRect,
} from '../src/world3d/anchors';
import { clipForCitizen } from '../src/world3d/citizenModel';

let pass = 0, fail = 0;
const ok = (n: string, c: boolean, d = '') => {
  c ? pass++ : fail++;
  console.log(`${c ? 'PASS' : 'FAIL'} ${n}${c ? '' : ' ' + d}`);
};

ok('version at least V3.2779',
  Number(GAME_VERSION.replace('V3.', '')) >= 2779, GAME_VERSION);
ok('guard in curated list',
  readFileSync('scripts/run-tests.mjs', 'utf8')
    .includes("'tests/v32779-worker-spot-inventory-test.ts'"));

let themes = 0;
for (const [id, t] of Object.entries(THEMES)) {
  if (!t.workers) continue;
  themes++;
  for (const slot of [0, 1] as const) {
    const a = getBuildingAnchors(id as never, t.footprint,
      slot, { x: 0, z: 0 });
    const r = a.footprintRect;
    ok(`${id} slot${slot} spots>=workers`,
      a.workSpots.length >= t.workers,
      `${a.workSpots.length}<${t.workers}`);
    const distinct = new Set(a.workSpots.map(
      (p) => `${p.x.toFixed(2)},${p.z.toFixed(2)}`));
    ok(`${id} slot${slot} spots distinct`,
      distinct.size === a.workSpots.length);
    for (const p of a.workSpots) {
      const dx = Math.max(r.minX - p.x, 0, p.x - r.maxX);
      const dz = Math.max(r.minZ - p.z, 0, p.z - r.maxZ);
      const edge = Math.hypot(dx, dz);
      // Inside the plot, on the door line (0.9), or sea
      // shoreline (2.1) — immediately beside, no gap cube.
      ok(`${id} slot${slot} spot beside workplace`,
        isPointInRect(p.x, p.z, r) || edge <= 2.15,
        `edge=${edge.toFixed(2)}`);
    }
  }
}
ok('inventory covers worker themes', themes >= 40, String(themes));

// 60 ticks: work clip only at the workplace, every role.
let away = 0;
for (let i = 0; i < 60; i++) {
  for (const role of ['miner', 'farmer', 'fisher',
    'shopkeeper', 'baker', 'woodcutter']) {
    const clip = clipForCitizen({ speed: 0, state: 'WORKING',
      role, atWorkplace: false } as never);
    if (clip !== 'idle') away++;
  }
}
ok('60 ticks no work clip away from workplace', away === 0,
  String(away));

console.log(`\n${pass} pass, ${fail} FAIL`);
if (fail > 0) process.exit(1);
