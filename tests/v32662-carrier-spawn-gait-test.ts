// V3.2662 — a carrier first seen mid-leg already walks.
// Owner law 2026-12-23: realistic movement/animation.
// V3.2656 made the carrier's legs/bob settle through
// gaitBlend, and V3.2658 initialised carryBlend from the
// spawn phase so a loaded spawn cradles from frame one —
// but gaitBlend still spawned at 0 whatever the phase, so
// a carrier first seen mid-leg (reload / camera arrival)
// glided at full travel speed with still legs while the
// blend ramped in (~0.5s). Fix smallest: spawn gaitBlend
// = 1 only when the phase is a walking phase AND the leg
// is already underway (raw progress > 0); a leg spawning
// exactly at its start still ramps up like a person
// setting off, and loading/unloading/return_blocked
// spawn still. Route, speed, phases, economy untouched.
import { readFileSync } from 'node:fs';
import { createFreshGameState, gameReducer }
  from '../src/game/gameState';
import { TransportVisualsManager }
  from '../src/world3d/transportVisuals';
import { GAME_VERSION } from '../src/game/updateGuard';

let pass = 0, fail = 0;
const ok = (n: string, c: boolean, d = '') => {
  c ? pass++ : fail++;
  console.log(`${c ? 'PASS' : 'FAIL'} ${n}${c ? '' : ' ' + d}`);
};
const num = (v: string) => Number(v.replace('V3.', ''));

ok('version at least V3.2662', num(GAME_VERSION) >= 2662,
  GAME_VERSION);
ok('guard listed', readFileSync('scripts/run-tests.mjs', 'utf8')
  .includes("'tests/v32662-carrier-spawn-gait-test.ts'"));

const fresh = createFreshGameState(7);
const idAt = (r: number, c: number) =>
  fresh.cubes.find((x) => x.row === r && x.col === c)!.id;
const carrier = { ...fresh.citizens[0], gender: 'm' as const,
  birthMonth: -30, illness: null };

function cubesWithShops(spots: Array<[number, number]>) {
  const keys = new Set(spots.map(([r, c]) => `${r},${c}`));
  return fresh.cubes.map((c) => ({
    ...c, owner: 'player' as const,
    themeId: keys.has(`${c.row},${c.col}`) ? 'shop' as const : null,
    secondThemeId: null, naturalFeature: null,
  }));
}

/** Spawn one carrier and read gaitBlend BEFORE any
 * update() — the first presented frame. */
function spawnGait(phase: string, tick: number): number {
  const tm = new TransportVisualsManager();
  const job = {
    id: 82, resource: 'wheat', amount: 2,
    fromCubeId: idAt(5, 2), toCubeId: idAt(5, 10),
    departTick: 0, arriveTick: 60, phase,
    carrierCitizenId: carrier.id,
  };
  tm.sync([job as never],
    cubesWithShops([[5, 2], [5, 10]]) as never,
    tick, [], [carrier] as never, 0, false, []);
  const v = (tm as unknown as {
    visuals: Map<number, { gaitBlend: number }>;
  }).visuals.get(82);
  return v ? v.gaitBlend : -99;
}

// Mid-leg spawns in every walking phase: already at full
// travel speed, so the legs must already be walking.
for (const phase of ['to_source', 'to_dest', 'returning']) {
  const g = spawnGait(phase, 30);
  ok(`mid-leg ${phase} spawn gait full`, g === 1, `gait=${g}`);
}
// A leg spawning exactly at its start ramps up from rest.
for (const phase of ['to_source', 'to_dest']) {
  const g = spawnGait(phase, 0);
  ok(`leg-start ${phase} spawn gait rest`, g === 0, `gait=${g}`);
}
// Legacy phase-less loaded legs walk in update(), so a
// mid-leg first sight spawns walking too.
{
  const g = spawnGait(undefined as never, 30);
  ok('mid-leg phase-less spawn gait full', g === 1, `gait=${g}`);
}
// At/past the target tick he stands: spawn still.
{
  const g = spawnGait('to_dest', 60);
  ok('at-target spawn gait rest', g === 0, `gait=${g}`);
}
// Stationary phases spawn still whatever the tick.
for (const phase of ['loading', 'unloading', 'return_blocked']) {
  const g = spawnGait(phase, 30);
  ok(`${phase} spawn gait rest`, g === 0, `gait=${g}`);
}

let sim: any = createFreshGameState(1700000000000, 4242);
for (let i = 0; i < 60; i++)
  sim = gameReducer(sim, { type: 'TICK' } as any);
ok('60 tick simulation sound',
  Number.isFinite(sim.gold) && sim.population >= 0,
  `gold=${sim.gold} pop=${sim.population}`);

console.log(`v32662: ${pass}/${pass + fail}`);
if (fail) process.exit(1);
