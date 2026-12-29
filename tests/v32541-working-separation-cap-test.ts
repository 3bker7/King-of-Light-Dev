// V3.2541 — WORKING separation cap (owner defect 2026-12-23:
// workers stood far from their workplaces, an empty cube between
// them and the mine; Stronghold law: inside the workplace or
// right beside it). Team audit proved the rendered body could
// sit ~4.0u from its work spot: logical mill wander is capped
// at 1.0u (V3.2527) but the visual crowding-separation offset
// had NO WORKING exception — a standing body with 2+ neighbours
// earned a 2.3u fan-out, and stale offsets above any cap were
// held forever by the deadband/candidate list. Fix:
// separationCap gives WORKING <= 0.55u in every crowd/motion
// case, and every candidate offset is clamped to the cap so a
// pre-existing large offset decays (rate-capped) instead of
// parking the worker away from his work.
import { readFileSync } from 'node:fs';
import { GAME_VERSION } from '../src/game/updateGuard';
import { createFreshGameState, gameReducer }
  from '../src/game/gameState';
import {
  clampSeparationOffset,
  millAnchorCap,
  separationCap,
} from '../src/world3d/peopleAgents';

let pass = 0, fail = 0;
const ok = (n: string, c: boolean, d = '') => {
  c ? pass++ : fail++;
  console.log(`${c ? 'PASS' : 'FAIL'} ${n}${c ? '' : ' ' + d}`);
};
const read = (p: string) => readFileSync(p, 'utf8');

ok('version at least V3.2550',
  Number(GAME_VERSION.replace('V3.', '')) >= 2550, GAME_VERSION);
ok('guard listed', read('scripts/run-tests.mjs').includes(
  "'tests/v32541-working-separation-cap-test.ts'"));

// The defect: WORKING in a standing crowd earned 2.3u.
ok('working standing crowd capped 0.55',
  separationCap('WORKING', false, 2) === 0.55 &&
  separationCap('WORKING', false, 9) === 0.55);
ok('working moving crowd capped 0.55',
  separationCap('WORKING', true, 4) === 0.55 &&
  separationCap('WORKING', true, 0) === 0.55);
ok('working sparse capped 0.55',
  separationCap('WORKING', false, 0) === 0.55 &&
  separationCap('WORKING', false, 1) === 0.55);

// Non-workers keep the proven fan-out law untouched.
ok('standing crowd fan-out preserved 2.3',
  separationCap('AT_HOME', false, 2) === 2.3 &&
  separationCap('WAITING', false, 5) === 2.3);
ok('moving crowd preserved 1.45',
  separationCap('TO_WORK', true, 4) === 1.45);
ok('sparse preserved 1.0',
  separationCap('AT_HOME', false, 1) === 1.0 &&
  separationCap('TO_HOME', true, 3) === 1.0 &&
  separationCap(null, false, 2) === 2.3);
// Cap is for the WORKING state only, not the job holder:
// walking to work keeps the general fan-out law.
ok('to-work keeps general law',
  separationCap('TO_WORK', true, 4) === 1.45 &&
  separationCap('TO_WORK', false, 2) === 2.3);

// Stale offsets above the cap must decay, not park: every
// candidate (incl. the held current offset) is clamped.
const [cx, cz] = clampSeparationOffset(2.3, 0, 0.55);
ok('stale 2.3 offset clamps to 0.55',
  Math.abs(Math.hypot(cx, cz) - 0.55) < 1e-9, `${cx},${cz}`);
const [dx, dz] = clampSeparationOffset(0.3, 0.4, 0.55);
ok('offset inside cap unchanged', dx === 0.3 && dz === 0.4);
const [zx, zz] = clampSeparationOffset(0, 0, 0.55);
ok('zero offset stays zero', zx === 0 && zz === 0);
const [ex, ez] = clampSeparationOffset(-1.65, 2.2, 0.55);
ok('diagonal clamps preserving direction',
  Math.abs(Math.hypot(ex, ez) - 0.55) < 1e-9 &&
  Math.abs(ex / ez - -1.65 / 2.2) < 1e-9, `${ex},${ez}`);

// Worst rendered distance from the work-spot anchor:
// logical mill cap + separation cap, inside/beside the work.
ok('worst visible worker within 1.55u of work anchor',
  millAnchorCap('WORKING', true) +
    separationCap('WORKING', false, 9) <= 1.55);
ok('worst visible inside 1.8 shift limit',
  millAnchorCap('WORKING', true) +
    separationCap('WORKING', false, 9) < 1.8);

const pa = read('src/world3d/peopleAgents.ts');
ok('cap wired in applySeparation',
  pa.includes('separationCap(a?.state ?? null, me.moving, neighbours)'));
ok('candidates clamped to cap',
  pa.includes('clampSeparationOffset(cx, cz, capLen)'));
// V3.2542: the old check was a tautology (export exists
// OR no ternary) and passed even if applySeparation
// regained its own bare 2.3 fan-out. The ternary may
// live exactly once, inside separationCap itself.
const capFn = pa.slice(pa.indexOf('export function separationCap'),
  pa.indexOf('export function clampSeparationOffset'));
ok('standing 2.3 ternary lives only inside separationCap',
  (pa.match(/neighbours >= 2 \? 2\.3/g) ?? []).length === 1 &&
  capFn.includes('neighbours >= 2 ? 2.3')); 

let sim: any = createFreshGameState(1_700_000_000_000, 4242);
for (let i = 0; i < 60; i++)
  sim = gameReducer(sim, { type: 'TICK' } as any);
ok('60 tick simulation sound',
  Number.isFinite(sim.gold) && sim.population >= 0);

console.log(`\n${pass} passed, ${fail} failed`);
if (fail) process.exit(1);
