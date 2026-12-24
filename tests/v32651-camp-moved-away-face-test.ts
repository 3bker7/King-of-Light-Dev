// V3.2651 — a camp that moves again refreshes an away
// resident's fire-facing to the NEW fire, never his town
// facing. Recorded candidate from the V3.2650 audit:
// syncCampAgents re-routes only !awayFromCamp residents
// when the camp cube moves (V3.2648 law: an away resident
// keeps his town destination and returns at dwell
// expiry). But an away resident whose faceTarget IS the
// old camp fire — settled far by a partial/unreachable
// return (V3.2650: away=true, faceTarget=fire), or still
// walking that partial route — kept turning toward the
// old fire ground in CAMPING until his dwell expired and
// startCampReturn finally refreshed it. Fix smallest, in
// syncCampAgents only: on a camp move, an away CAMPING /
// STROLLING resident whose faceTarget exactly matches
// the previous camp cube's fire gets the new firePos; a
// town dweller facing the palace / a street centre, and
// a house-bound resident facing his door, are untouched.
import { readFileSync } from 'node:fs';
import { cellToWorldCenter } from '../src/world3d/worldMath';
import { createFreshGameState, gameReducer }
  from '../src/game/gameState';
import { GAME_VERSION } from '../src/game/updateGuard';

let pass = 0, fail = 0;
const ok = (n: string, c: boolean, d = '') => {
  c ? pass++ : fail++;
  console.log(`${c ? 'PASS' : 'FAIL'} ${n}${c ? '' : ' ' + d}`);
};
const num = (v: string) => Number(v.replace('V3.', ''));
ok('version at least V3.2651', num(GAME_VERSION) >= 2651,
  GAME_VERSION);
ok('guard listed', readFileSync('scripts/run-tests.mjs', 'utf8')
  .includes("'tests/v32651-camp-moved-away-face-test.ts'"));

const agents = readFileSync('src/world3d/peopleAgents.ts', 'utf8');
const syncAt = agents.indexOf('private syncCampAgents');
const sync = agents.slice(syncAt, syncAt + 12000);
ok('camp sync found', syncAt > 0);
ok('camp-moved re-route law preserved (V3.2648)',
  sync.includes('if (campMoved && !existing.awayFromCamp &&'));
ok('away resident on camp move gets facing refresh branch',
  sync.includes('} else if (prevFire && existing.awayFromCamp &&'));
ok('refresh only for dwelling / strolling, never house-bound',
  sync.includes(
    "(existing.mode === 'CAMPING' || existing.mode === 'STROLLING') &&\n" +
    '              existing.faceTarget.x === prevFire.x &&'));
ok('previous fire derived once from previous camp cube',
  sync.includes(
    'const prevFire = campMoved && this.prevCampCubeId !== null\n' +
    '          ? this.campFireTarget(this.prevCampCubeId) : null;'));
ok('refresh only when facing exactly the old fire',
  sync.includes('existing.faceTarget.x === prevFire.x &&') &&
  sync.includes('existing.faceTarget.z === prevFire.z) {'));
ok('facing refreshed to the new fire position',
  sync.includes('existing.faceTarget = firePos;'));
ok('away town facing law preserved (return at dwell expiry)',
  agents.includes(
    'if (c.awayFromCamp) {\n            this.startCampReturn(c);'));
ok('partial return still settles away facing fire (V3.2650)',
  agents.includes('c.awayFromCamp = path ? !path.reachable : false;'));

// Geometry: old and new fires are genuinely different
// points (camp can move up to 11 cells), so a stale
// faceTarget turns him toward ground that is no longer
// his camp; a palace/street facing never equals a fire
// point by construction of the exact-match gate.
const oldC = cellToWorldCenter(0, 0);
const newC = cellToWorldCenter(0, 11);
const oldFire = { x: oldC.x, z: oldC.z + 1.15 };
const newFire = { x: newC.x, z: newC.z + 1.15 };
ok('old and new fire points differ by the camp move',
  Math.abs(Math.hypot(newFire.x - oldFire.x,
    newFire.z - oldFire.z) - 110) < 1e-9);

let sim: any = createFreshGameState(1_700_000_000_000, 4242);
for (let i = 0; i < 60; i++)
  sim = gameReducer(sim, { type: 'TICK' } as any);
ok('60 tick simulation sound',
  Number.isFinite(sim.gold) && sim.population >= 0,
  `gold=${sim.gold} pop=${sim.population}`);

console.log(`v32651: ${pass}/${pass + fail}`);
if (fail) process.exit(1);
