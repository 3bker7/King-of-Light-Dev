// V3.2582 — field worker cut mid-field.
// Owner law: worker inside his workplace or right beside
// it. Farm rotation spots sit at (±1.8,±1.2) and pasture
// at (-1.7,+1.0)/(+1.6,-1.1) (anchors.ts), so the
// midpoint of the rotation walk is 2.163u / 1.956u from
// the nearest spot — past the 1.8 far-from-work cut in
// peopleAgents. The cut ran before the rotation branch,
// so a farmer inside his own field was re-routed
// TO_WORK mid-field and never completed the swap.
// Fix: the cut exempts a multi-spot walkable-field
// worker standing inside his own footprint rect.
import { readFileSync } from 'node:fs';
import { fieldRotationInsideWorkplace }
  from '../src/world3d/peopleAgents';
import { getBuildingAnchors, WALKABLE_FIELD_THEMES }
  from '../src/world3d/anchors';
import { createFreshGameState, gameReducer }
  from '../src/game/gameState';
import { GAME_VERSION } from '../src/game/updateGuard';

let pass = 0, fail = 0;
const ok = (n: string, c: boolean, d = '') => {
  c ? pass++ : fail++;
  console.log(`${c ? 'PASS' : 'FAIL'} ${n}${c ? '' : ' ' + d}`);
};
const num = (v: string) => Number(v.replace('V3.', ''));
ok('version at least V3.2582', num(GAME_VERSION) >= 2582, GAME_VERSION);
ok('guard listed', readFileSync('scripts/run-tests.mjs', 'utf8').includes(
  "'tests/v32582-field-rotation-inside-workplace-test.ts'"));

for (const theme of ['wheat_farm', 'pasture'] as const) {
  const a = getBuildingAnchors(theme, 'full', 0, { x: 0, z: 0 });
  ok(`${theme} has two rotation spots`, a.workSpots.length === 2);
  const mid = {
    x: (a.workSpots[0].x + a.workSpots[1].x) / 2,
    z: (a.workSpots[0].z + a.workSpots[1].z) / 2,
  };
  const nearest = Math.min(
    ...a.workSpots.map((s) => Math.hypot(s.x - mid.x, s.z - mid.z)));
  ok(`${theme} midpoint past old 1.8 cut`, nearest > 1.8,
    nearest.toFixed(3));
  ok(`${theme} midpoint inside own field exempt`,
    fieldRotationInsideWorkplace(theme, a.workSpots.length,
      mid.x, mid.z, a.footprintRect));
  ok(`${theme} outside field not exempt`,
    !fieldRotationInsideWorkplace(theme, a.workSpots.length,
      a.footprintRect.maxX + 3, mid.z, a.footprintRect));
  ok(`${theme} single spot not exempt`,
    !fieldRotationInsideWorkplace(theme, 1,
      mid.x, mid.z, a.footprintRect));
}

const farm = getBuildingAnchors('wheat_farm', 'full', 0, { x: 0, z: 0 });
ok('non-field theme not exempt',
  !fieldRotationInsideWorkplace('shop', 2, 0, 0, farm.footprintRect));
ok('missing rect not exempt',
  !fieldRotationInsideWorkplace('wheat_farm', 2, 0, 0, null));
ok('farm and pasture are walkable fields',
  WALKABLE_FIELD_THEMES.has('wheat_farm') &&
  WALKABLE_FIELD_THEMES.has('pasture'));

const pa = readFileSync('src/world3d/peopleAgents.ts', 'utf8');
ok('cut keeps 1.8 limit', pa.includes('nearestWorkDist > 1.8'));
ok('cut exempts inside-field rotation',
  pa.includes('!fieldRotationInsideWorkplace('));
ok('work spot carries footprint rect',
  pa.includes('footprintRect: anchors.footprintRect'));

let sim: any = createFreshGameState(1_700_000_000_000, 4242);
for (let i = 0; i < 60; i++)
  sim = gameReducer(sim, { type: 'TICK' } as any);
ok('60 tick simulation sound',
  Number.isFinite(sim.gold) && sim.population >= 0,
  `gold=${sim.gold} pop=${sim.population}`);

console.log(`\n${pass} passed, ${fail} failed`);
if (fail) process.exit(1);
