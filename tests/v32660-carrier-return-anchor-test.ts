// V3.2660 — a cancelled carrier returns from where he stands
// (owner law 2026-12-23: realistic movement, no ghost claims).
// Cancel-after-loading (chains.ts cancelReplenishmentJob) can
// strike in 'loading' (at the source) or mid-'to_dest', and
// 'return_blocked' means the carrier HOLDS the load waiting
// for return room. But the visual target for 'returning' was
// 1-raw — as if he always stood at the destination — so a
// carrier cancelled at the source or mid-road first walked
// TO the shop and only then home, vanishing mid-road when
// the economy leg landed; and 'return_blocked' targeted 0,
// walking him home, after which 'returning' sent him out to
// the shop and back a second time. Fix smallest: anchor the
// return/hold target at the display fraction where the phase
// actually caught him (fresh spawn keeps the old anchors:
// returning from the destination, blocked at the source).
// Route, speed law, phases, economy untouched.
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

ok('version at least V3.2660', num(GAME_VERSION) >= 2660,
  GAME_VERSION);
ok('guard listed', readFileSync('scripts/run-tests.mjs', 'utf8')
  .includes("'tests/v32660-carrier-return-anchor-test.ts'"));

const src = readFileSync('src/world3d/transportVisuals.ts', 'utf8');
ok('return target anchored where the phase caught him',
  src.includes('phaseAnchorFraction') &&
  src.includes("phase === 'returning' ? returningTargetFraction(") &&
  src.includes("phase === 'return_blocked' ? anchor"));

const fresh = createFreshGameState(7);
const idAt = (r: number, c: number) =>
  fresh.cubes.find((x) => x.row === r && x.col === c)!.id;
const carrier = { ...fresh.citizens[0], gender: 'm' as const,
  birthMonth: -30, illness: null };
const cubes = fresh.cubes.map((c) => ({
  ...c, owner: 'player' as const,
  themeId: (c.row === 5 && c.col === 2) || (c.row === 5 && c.col === 10)
    ? 'shop' as const : null,
  secondThemeId: null, naturalFeature: null,
}));

type Visual = {
  group: { position: { x: number; y: number; z: number } };
  displayFraction: number;
};

let fakeMs = 0;
const realNow = performance.now.bind(performance);
performance.now = () => fakeMs;

function makeJob(phase: string, departTick: number, arriveTick: number) {
  return {
    id: 81, resource: 'wheat', amount: 2,
    fromCubeId: idAt(5, 2), toCubeId: idAt(5, 10),
    departTick, arriveTick, phase,
    carrierCitizenId: carrier.id,
  };
}

/** Drive one manager tick by tick: sync at the chain tick,
 * then one visual update, recording the display fraction. */
function drive(
  tm: TransportVisualsManager,
  job: ReturnType<typeof makeJob>,
  fromTick: number, toTick: number,
): number[] {
  const seen: number[] = [];
  for (let tick = fromTick; tick <= toTick; tick++) {
    fakeMs += 1000;
    tm.sync([job as never], cubes as never, tick, [],
      [carrier] as never, 0, false, []);
    tm.update();
    const v = (tm as unknown as {
      visuals: Map<number, Visual>;
    }).visuals.get(81)!;
    seen.push(v.displayFraction);
  }
  return seen;
}

// A: cancelled mid-'to_dest' — he turns home from mid-road,
// never continuing to the shop first (60-tick return leg).
{
  const tm = new TransportVisualsManager();
  const out = drive(tm, makeJob('to_dest', 0, 60), 30, 30);
  ok('mid-road carrier near half the route',
    Math.abs(out[0] - 0.5) < 0.02, `f=${out[0].toFixed(3)}`);
  const back = drive(tm, makeJob('returning', 30, 90), 31, 90);
  ok('cancelled mid-road: never heads to the shop',
    Math.max(...back) <= out[0] + 0.001,
    `max=${Math.max(...back).toFixed(3)} from=${out[0].toFixed(3)}`);
  ok('cancelled mid-road: home when the leg lands',
    back[back.length - 1] < 0.001,
    `end=${back[back.length - 1].toFixed(3)}`);
}

// B: cancelled while 'loading' at the source — he is already
// home; the return leg must not send him to the shop.
{
  const tm = new TransportVisualsManager();
  drive(tm, makeJob('loading', 0, 10), 5, 5);
  const back = drive(tm, makeJob('returning', 5, 65), 6, 65);
  ok('cancelled at the source: stays home, no shop trip',
    Math.max(...back) < 0.02,
    `max=${Math.max(...back).toFixed(3)}`);
}

// C: 'return_blocked' holds the load where he stands, then
// 'returning' walks him home from there — one journey only.
{
  const tm = new TransportVisualsManager();
  const out = drive(tm, makeJob('to_dest', 0, 60), 30, 30);
  const held = drive(tm, makeJob('return_blocked', 30, 31), 31, 45);
  ok('return_blocked: holds position with the load',
    Math.max(...held) - Math.min(...held) < 0.02 &&
    Math.abs(held[held.length - 1] - out[0]) < 0.02,
    `held=${held[0].toFixed(3)}..${held[held.length - 1].toFixed(3)}`);
  const back = drive(tm, makeJob('returning', 45, 105), 46, 105);
  ok('blocked then returning: home, never out to the shop',
    Math.max(...back) <= out[0] + 0.001 &&
    back[back.length - 1] < 0.001,
    `max=${Math.max(...back).toFixed(3)} ` +
    `end=${back[back.length - 1].toFixed(3)}`);
}

// D: fresh spawn already 'returning' (reload) still starts
// from the destination side and walks home, as before.
{
  const tm = new TransportVisualsManager();
  const back = drive(tm, makeJob('returning', 0, 60), 10, 60);
  ok('fresh returning spawn walks home from the shop side',
    back[0] > 0.7 && back[back.length - 1] < 0.001,
    `start=${back[0].toFixed(3)} end=${back[back.length - 1].toFixed(3)}`);
}
performance.now = realNow;

let sim: any = createFreshGameState(1700000000000, 4242);
for (let i = 0; i < 60; i++)
  sim = gameReducer(sim, { type: 'TICK' } as any);
ok('60 tick simulation sound',
  Number.isFinite(sim.gold) && sim.population >= 0,
  `gold=${sim.gold} pop=${sim.population}`);

console.log(`v32660: ${pass}/${pass + fail}`);
if (fail) process.exit(1);
