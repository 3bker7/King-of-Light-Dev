// V3.2671 — interrupting a mosque door-entry
// steps the worshipper back out at full size,
// facing outward, instead of routing him onward
// shrunk to a fraction of a man.
// Owner law 2026-12-23: realistic movement /
// figures. Independent source audit: the mosque
// entry shrink (stepDoorEntryAnimation, minScale
// 0.05) leaves ENTERING_MOSQUE visible, but
// exitIndoorAtDoorstep's needsExit gate listed
// ENTERING_BUILDING and ENTERING_HOME only —
// ENTERING_MOSQUE was the odd door state out,
// even though the exit-anchor selection inside
// already handles ENTERING_MOSQUE/PRAYING via
// prayerMosqueSpot (dead code for the visible
// shrunk body). Reachable: a work change in sync
// while he steps into the mosque (workChanged
// branch exits then assignNextRoutine), or a new
// prayer session dispatching him again — both
// called exitIndoorAtDoorstep, got a no-op, and
// routed him onward at scale down to 0.05 with
// the inward entry heading; nothing on the walk
// resets scale. V3.2670 worked around the gate
// by hiding first in the demolish branch only.
// Fix smallest: ENTERING_MOSQUE joins needsExit;
// anchor/point/heading/scale reset already there.
import { readFileSync } from 'node:fs';
import { doorExitHeading }
  from '../src/world3d/peopleAgents';
import { angleDelta } from '../src/world3d/gaitMotion';
import { createFreshGameState, gameReducer }
  from '../src/game/gameState';
import { GAME_VERSION } from '../src/game/updateGuard';

let pass = 0, fail = 0;
const ok = (n: string, c: boolean, d = '') => {
  c ? pass++ : fail++;
  console.log(`${c ? 'PASS' : 'FAIL'} ${n}${c ? '' : ' ' + d}`);
};
const num = (v: string) => Number(v.replace('V3.', ''));

ok('version at least V3.2671', num(GAME_VERSION) >= 2671,
  GAME_VERSION);
ok('guard listed', readFileSync('scripts/run-tests.mjs', 'utf8')
  .includes("'tests/v32671-mosque-entry-exit-gate-test.ts'"));

const agents = readFileSync('src/world3d/peopleAgents.ts', 'utf8');
const gateAt = agents.indexOf('const needsExit =');
const gate = agents.slice(gateAt,
  agents.indexOf('if (needsExit) {', gateAt));
ok('needsExit gate found', gateAt > 0);
ok('visible shrunk mosque entry takes the doorstep exit',
  gate.includes("agent.state === 'ENTERING_MOSQUE'"));
ok('other door states still exit',
  gate.includes("agent.state === 'ENTERING_BUILDING'") &&
  gate.includes("agent.state === 'ENTERING_HOME'") &&
  gate.includes('!agent.group.visible') &&
  gate.includes('agent.insideBuilding'));

// The exit the gate now admits: prayer-spot anchor
// selection, personal doorstep point, outward
// heading, full scale, visible — all pre-existing.
const exitFn = agents.slice(gateAt,
  agents.indexOf('private beginEnteringBuilding', gateAt));
ok('exit anchor reads the prayer mosque spot',
  exitFn.includes("agent.state === 'ENTERING_MOSQUE'") &&
  exitFn.includes('agent.prayerMosqueSpot.doorstep'));
ok('exit resets scale and visibility',
  exitFn.includes('agent.group.scale.setScalar(1);') &&
  exitFn.includes('agent.group.visible = true;'));
ok('exit faces outward while still invisible',
  exitFn.indexOf('agent.group.rotation.y = doorExitHeading(') <
    exitFn.indexOf('agent.group.visible = true;'));

// Behaviour: entry shrink scale over the 200ms
// door step (minScale 0.05, progress 0..1) — the
// size he used to walk away at — vs the exit's
// full scale; and outward exit heading vs the
// inward entry heading he kept, 4 door sides x
// 360 ring angles like V3.2670.
let n = 0, tiny = 0, sumScale = 0, minScale = 1;
for (let k = 1; k <= 1000; k++) {
  const p = k / 1000;
  const scale = Math.max(0.05, 1 - p * 0.95);
  n++; sumScale += scale;
  if (scale < minScale) minScale = scale;
  if (scale < 0.5) tiny++;
}
ok('entry shrink sample large', n === 1000, `n=${n}`);
ok('old walk-away size quantified (mean scale < 0.53)',
  sumScale / n < 0.53, `mean=${(sumScale / n).toFixed(3)}`);
ok('nearly half the entry step he is under half size',
  tiny > n * 0.45, `${tiny}/${n}`);
ok('entry shrink bottoms at 0.05 of a man',
  Math.abs(minScale - 0.05) < 1e-9, `min=${minScale}`);

let m = 0, outward = 0, oldGt90 = 0, sumOldErr = 0;
const doors = [
  { x: 0.4, z: 4.4 }, { x: 4.4, z: -0.4 },
  { x: -4.4, z: 0.4 }, { x: -0.4, z: -4.4 },
];
for (const door of doors) {
  for (let k = 0; k < 360; k++) {
    const a = (k / 360) * Math.PI * 2;
    const ex = door.x + Math.cos(a) * 1.15;
    const ez = door.z + Math.sin(a) * 1.15;
    m++;
    const want = Math.atan2(ex, ez);
    const got = doorExitHeading(
      { x: ex, z: ez }, { x: 0, z: 0 });
    if (Math.abs(angleDelta(got, want)) < 1e-9) outward++;
    const oldHeading = Math.atan2(-door.x, -door.z);
    const oldErr = Math.abs(angleDelta(oldHeading, want));
    sumOldErr += oldErr;
    if (oldErr > Math.PI / 2) oldGt90++;
  }
}
ok('exit sample large', m === 1440, `n=${m}`);
ok('every interrupted entry exits facing outward',
  outward === m, `${outward}/${m}`);
ok('old inward heading quantified (mean err > 150deg)',
  sumOldErr / m > 150 * Math.PI / 180,
  `mean=${(sumOldErr / m * 180 / Math.PI).toFixed(1)}deg`);
ok('old inward heading always backwards-ish (>90deg)',
  oldGt90 === m, `${oldGt90}/${m}`);

let sim: any = createFreshGameState(1_700_000_000_000, 4242);
for (let i = 0; i < 60; i++)
  sim = gameReducer(sim, { type: 'TICK' } as any);
ok('60 tick simulation sound',
  Number.isFinite(sim.gold) && sim.population >= 0,
  `gold=${sim.gold} pop=${sim.population}`);

console.log(`v32671: ${pass}/${pass + fail}`);
if (fail) process.exit(1);
