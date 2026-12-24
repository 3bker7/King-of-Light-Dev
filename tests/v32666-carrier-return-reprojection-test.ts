// V3.2666 — carrier return anchor survives a route rebuild
// (owner law 2026-12-23: realistic movement). When bridges /
// layout change under a 'returning' or 'return_blocked'
// carrier, sync() rebuilt the route and reprojected him to
// displayFraction=bestF on the NEW line, but phaseAnchorFraction
// stayed in OLD-line fractions: a blocked carrier's hold
// target was the stale anchor (he walked off his spot), and a
// returning carrier's target anchor*(1-raw) could sit above
// bestF (he reversed toward the shop) or far below it (he
// skipped home). ChatGPT team audit corrected the naive fix:
// anchor=bestF alone still leaves returning target
// bestF*(1-raw) < bestF, an unjustified extra retreat; the
// return clock must be re-founded at the reprojection —
// anchor bestF, target bestF at that tick decaying to 0 at
// the original arriveTick — and cleared on leaving the phase,
// because sync() recopies depart/arrive from the job.
// Blocked simply re-anchors the hold at bestF.
import { readFileSync } from 'node:fs';
import { createFreshGameState, gameReducer }
  from '../src/game/gameState';
import {
  returnReprojection, returningTargetFraction,
} from '../src/world3d/transportVisuals';
import { GAME_VERSION } from '../src/game/updateGuard';

let pass = 0, fail = 0;
const ok = (n: string, c: boolean, d = '') => {
  c ? pass++ : fail++;
  console.log(`${c ? 'PASS' : 'FAIL'} ${n}${c ? '' : ' ' + d}`);
};
const num = (v: string) => Number(v.replace('V3.', ''));

ok('version at least V3.2666', num(GAME_VERSION) >= 2666,
  GAME_VERSION);
ok('guard listed', readFileSync('scripts/run-tests.mjs', 'utf8')
  .includes("'tests/v32666-carrier-return-reprojection-test.ts'"));

const src = readFileSync('src/world3d/transportVisuals.ts', 'utf8');
ok('rebuild branch re-anchors return/hold at bestF',
  src.includes('returnReprojection(job.phase, bestF, chainTick)'));
ok('update target reads the local return clock',
  src.includes('returningTargetFraction(')
  && src.includes('visual.returnClockDepartTick'));
ok('local clock cleared when leaving returning',
  src.includes('returnClockDepartTick = null'));
ok('arriveTick drift shifts or re-founds the clock',
  src.includes('existing.returnClockDepartTick += dArrive'));

// Blocked: hold re-anchors exactly where he stands, no clock.
{
  const r = returnReprojection('return_blocked', 0.42, 50);
  ok('blocked hold re-anchors at bestF',
    r !== null && r.anchor === 0.42
    && r.clockDepartTick === null, JSON.stringify(r));
}

// Returning at raw small / medium / near 1: target starts at
// bestF (no reversal, no extra retreat) and lands home at the
// original arriveTick, monotonic throughout.
for (const [depart, arrive, now, bestF] of [
  [0, 100, 5, 0.8], [0, 100, 50, 0.4], [0, 100, 95, 0.1],
  [0, 100, 99, 0.05],
] as const) {
  const r = returnReprojection('returning', bestF, now)!;
  const at = (t: number) => returningTargetFraction(
    r.anchor, depart, arrive, t, r.clockDepartTick);
  let mono = true, prev = Infinity;
  for (let t = now; t <= arrive; t += 1) {
    const f = at(t);
    if (!(f <= prev + 1e-9) || !Number.isFinite(f)) mono = false;
    prev = f;
  }
  ok(`returning raw=${(now / arrive).toFixed(2)}: starts at bestF, monotonic home`,
    Math.abs(at(now) - bestF) < 1e-9 && mono
    && Math.abs(at(arrive)) < 1e-9,
    `start=${at(now).toFixed(3)} end=${at(arrive).toFixed(3)}`);
}

// The naive anchor=bestF without a clock is exactly the bug
// the team audit rejected: at raw 0.5 it targets half of
// bestF in one step. The clock target must differ.
{
  const r = returnReprojection('returning', 0.4, 50)!;
  const clocked = returningTargetFraction(
    r.anchor, 0, 100, 50, r.clockDepartTick);
  const naive = returningTargetFraction(r.anchor, 0, 100, 50, null);
  ok('clock target is bestF, naive anchor target is half',
    Math.abs(clocked - 0.4) < 1e-9 && Math.abs(naive - 0.2) < 1e-9,
    `clocked=${clocked} naive=${naive}`);
}

// Repeated rebuilds: each re-founds from the new bestF, still
// monotonic and home by the same arriveTick.
{
  let r = returnReprojection('returning', 0.6, 40)!;
  let prev = returningTargetFraction(r.anchor, 0, 100, 40,
    r.clockDepartTick);
  let mono = Math.abs(prev - 0.6) < 1e-9;
  for (const [now, bestF] of [[60, 0.35], [80, 0.18]] as const) {
    r = returnReprojection('returning', bestF, now)!;
    const f = returningTargetFraction(r.anchor, 0, 100, now,
      r.clockDepartTick);
    if (Math.abs(f - bestF) > 1e-9 || f > prev) mono = false;
    prev = f;
  }
  const end = returningTargetFraction(r.anchor, 0, 100, 100,
    r.clockDepartTick);
  ok('repeated rebuilds stay monotonic and land home',
    mono && Math.abs(end) < 1e-9, `end=${end}`);
}

// Near/past the end and degenerate inputs: finite, in range.
{
  const r = returnReprojection('returning', 0.3, 100)!;
  const f = returningTargetFraction(r.anchor, 0, 100, 100,
    r.clockDepartTick);
  const past = returningTargetFraction(r.anchor, 0, 100, 140,
    r.clockDepartTick);
  ok('rebuild at/past arriveTick: finite, no NaN',
    Number.isFinite(f) && Number.isFinite(past)
    && f >= 0 && f <= 0.3 && past >= 0,
    `f=${f} past=${past}`);
}

// Other phases are not re-anchored by a rebuild.
ok('non-return phases untouched',
  returnReprojection('to_dest', 0.5, 10) === null
  && returnReprojection('to_source', 0.5, 10) === null
  && returnReprojection('loading', 0.5, 10) === null);

let sim: any = createFreshGameState(1700000000000, 4242);
for (let i = 0; i < 60; i++)
  sim = gameReducer(sim, { type: 'TICK' } as any);
ok('60 tick simulation sound',
  Number.isFinite(sim.gold) && sim.population >= 0,
  `gold=${sim.gold} pop=${sim.population}`);

console.log(`v32666: ${pass}/${pass + fail}`);
if (fail) process.exit(1);
