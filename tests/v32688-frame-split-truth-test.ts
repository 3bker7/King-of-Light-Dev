// V3.2688 — smoothness split truth: render_ms vs
// sim_ms. Instinct live V3.2685: FPS 6.50/6.58/6.58,
// p95 ~166-170ms — NO-GO, but the split could not
// name the culprit: tick-top neighbour/people steps
// (peopleAgents.update, wall-clock chunked) ran
// BEFORE simStart, so their CPU fell into
// unattributed, and renderMs also carried
// publishDiagnostics (scene traverse every 500ms).
// Fix smallest, measurement only: accumulate
// people-step CPU (tick top + 250ms heartbeat) and
// consume it into the next recorded frame's simMs;
// renderMs spans renderer.render submission only
// (diagnostics after renderEnd). Developer pacing
// line shows sim/render/unattributed avg+p95 so a
// live round can read the split. No behaviour,
// quality, economy, save or player-face change.
// Also E4: entry-watchdog expected the pre-V3.2685
// getFirebaseServices() in EntryExperience; the
// auth-only split renamed it getFirebaseAuthServices.
import { readFileSync } from 'node:fs';
import { createFreshGameState, gameReducer }
  from '../src/game/gameState';
import { GAME_VERSION } from '../src/game/updateGuard';
import { FramePacingRecorder }
  from '../src/game/framePacing';

let pass = 0, fail = 0;
const ok = (n: string, c: boolean, d = '') => {
  c ? pass++ : fail++;
  console.log(`${c ? 'PASS' : 'FAIL'} ${n}${c ? '' : ' ' + d}`);
};
const num = (v: string) => Number(v.replace('V3.', ''));

ok('version at least V3.2688', num(GAME_VERSION) >= 2688,
  GAME_VERSION);
ok('guard listed', readFileSync('scripts/run-tests.mjs', 'utf8')
  .includes("'tests/v32688-frame-split-truth-test.ts'"));

const engine = readFileSync('src/world3d/WorldEngine.ts', 'utf8');
// V3.2690 attribution period superseded the accumulator
// name/shape: pending sim/render captured at RAF start.
ok('pending sim accumulator exists',
  engine.includes('pendingSimMs')
    && engine.includes('pendingRenderMs'));
ok('tick-top people steps are timed into sim',
  /pendingSimMs \+=/.test(engine)
    && engine.includes('stepNeighbourPeopleAt(now)')
    && engine.includes('stepPeopleAt(now)'));
ok('heartbeat people steps are timed into sim',
  (engine.match(/pendingSimMs \+=/g) || []).length >= 3);
ok('recorded simMs is captured previous-period work',
  engine.includes('const capturedSimMs = this.pendingSimMs;'));
ok('pending consumed once per rendered frame',
  engine.includes('this.clearPendingFrameWork();'));
const renderAt = engine.indexOf('this.renderer.render(this.scene, this.camera);');
const diagAt = engine.indexOf('this.publishDiagnostics(now);');
ok('diagnostics publish outside render span',
  renderAt > 0 && diagAt > renderAt,
  `render=${renderAt} diag=${diagAt}`);

const perf = readFileSync('src/components/perf.tsx', 'utf8');
ok('developer line shows sim/render/unattributed split',
  perf.includes('sim ${pacing.simAvgMs}/${pacing.simP95Ms}')
    && perf.includes('render ${pacing.renderAvgMs}/${pacing.renderP95Ms}')
    && perf.includes('unattr ${pacing.unattributedAvgMs}/${pacing.unattributedP95Ms}'));

const watchdog = readFileSync('tests/entry-watchdog-test.ts', 'utf8');
ok('E4 expects auth-only services after V3.2685 split',
  watchdog.includes("src.includes('getFirebaseAuthServices()')")
    && watchdog.includes("!src.includes('getFirebaseServices()')"));

// Recorder arithmetic: a frame whose sim carries
// people CPU reports it as sim, not unattributed.
const rec = new FramePacingRecorder();
for (let i = 0; i < 130; i++)
  rec.record(160, 90, 40, 300, 1000 + i * 160);
const s = rec.stats(1000 + 130 * 160);
ok('split sums to frame avg',
  Math.abs(s.simAvgMs + s.renderAvgMs
    + s.unattributedAvgMs - s.avgMs) < 0.2,
  JSON.stringify(s));
ok('people-heavy sim is visible as sim p95',
  s.simP95Ms >= 89 && s.renderP95Ms <= 41
    && s.unattributedP95Ms <= 31,
  `sim=${s.simP95Ms} render=${s.renderP95Ms} unattr=${s.unattributedP95Ms}`);

let sim: any = createFreshGameState(1_700_000_000_000, 4242);
for (let i = 0; i < 60; i++)
  sim = gameReducer(sim, { type: 'TICK' } as any);
ok('60 tick simulation sound',
  Number.isFinite(sim.gold) && sim.population >= 0,
  `gold=${sim.gold} pop=${sim.population}`);

console.log(`\nv32688: ${pass}/${pass + fail}`);
if (fail) process.exit(1);
