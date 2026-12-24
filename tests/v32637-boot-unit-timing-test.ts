// V3.2637 — a variable 92% entry stall (13/14 units)
// could not be attributed: no boot unit carried a start,
// end, duration, or outcome. Local attempt-memory timing
// only; no storage, network, order, cap, or face change.
import { readFileSync } from 'node:fs';
import * as boot from '../src/components/bootMilestone';
import { createFreshGameState, gameReducer }
  from '../src/game/gameState';
import { GAME_VERSION } from '../src/game/updateGuard';

let pass = 0, fail = 0;
const ok = (n: string, c: boolean, d = '') => {
  c ? pass++ : fail++;
  console.log(`${c ? 'PASS' : 'FAIL'} ${n}${c ? '' : ' ' + d}`);
};
const num = (v: string) => Number(v.replace('V3.', ''));
ok('version at least V3.2637', num(GAME_VERSION) >= 2637,
  GAME_VERSION);
ok('guard listed', readFileSync('scripts/run-tests.mjs', 'utf8')
  .includes("'tests/v32637-boot-unit-timing-test.ts'"));

const create = (boot as any).createBootTimingRecorder;
ok('timing recorder exists', typeof create === 'function');
if (typeof create === 'function') {
  let now = 100;
  const rec = create(() => now);
  const initial = rec.snapshot();
  ok('snapshot covers all 14 boot units in order',
    initial.length === 14
      && initial.map((x: any) => x.id).join(',')
        === boot.BOOT_UNITS.map((x) => x.id).join(','),
    JSON.stringify(initial.map((x: any) => x.id)));
  ok('unstarted units are pending with null times',
    initial.every((x: any) => x.outcome === 'pending'
      && x.startMs === null && x.endMs === null
      && x.durationMs === null));

  rec.start('screen');
  now = 145;
  rec.start('screen'); // first start wins
  rec.settle('screen', 'ready');
  let row = rec.snapshot().find((x: any) => x.id === 'screen');
  ok('ready unit carries exact start/end/duration',
    row.startMs === 100 && row.endMs === 145
      && row.durationMs === 45 && row.outcome === 'ready'
      && row.firstOutcome === 'ready',
    JSON.stringify(row));

  now = 200;
  rec.start('auth');
  now = 2700;
  rec.settle('auth', 'timeout');
  row = rec.snapshot().find((x: any) => x.id === 'auth');
  ok('timeout is recorded, never upgraded by itself',
    row.outcome === 'timeout' && row.durationMs === 2500,
    JSON.stringify(row));
  now = 3100;
  rec.settle('auth', 'ready');
  row = rec.snapshot().find((x: any) => x.id === 'auth');
  ok('late genuine ready upgrades timeout, keeps first outcome',
    row.outcome === 'ready' && row.firstOutcome === 'timeout'
      && row.endMs === 3100 && row.durationMs === 2900,
    JSON.stringify(row));
  now = 3200;
  rec.settle('auth', 'failed');
  row = rec.snapshot().find((x: any) => x.id === 'auth');
  ok('ready is terminal', row.outcome === 'ready'
    && row.endMs === 3100, JSON.stringify(row));

  now = 3300;
  rec.start('tex-water');
  now = 3400;
  rec.settle('tex-water', 'failed');
  now = 9000;
  rec.settle('tex-water', 'ready');
  row = rec.snapshot().find((x: any) => x.id === 'tex-water');
  ok('late texture load upgrades failed, keeps first outcome',
    row.outcome === 'ready' && row.firstOutcome === 'failed'
      && row.durationMs === 5700,
    JSON.stringify(row));

  now = 9100;
  rec.start('app-import');
  rec.start('init-import');
  now = 9600;
  rec.settle('init-import', 'ready');
  now = 12100;
  rec.settle('app-import', 'ready');
  const snap = rec.snapshot();
  ok('App and initializeGame imports timed separately',
    snap.find((x: any) => x.id === 'app-import')?.durationMs === 3000
      && snap.find((x: any) => x.id === 'init-import')?.durationMs === 500,
    JSON.stringify(snap.slice(14)));
  ok('diagnostics follow the 14 units, never replace one',
    snap.length === 16
      && snap[13].id === 'tex-water'
      && snap[14].id === 'app-import');

  now = 12200;
  rec.start('save-read');
  rec.failPending(['save-read', 'save', 'screen']);
  const afterFail = rec.snapshot();
  ok('boot failure fails only started pending units',
    afterFail.find((x: any) => x.id === 'save-read')?.outcome === 'failed'
      && afterFail.find((x: any) => x.id === 'save')?.outcome === 'pending'
      && afterFail.find((x: any) => x.id === 'screen')?.outcome === 'ready');

  const copy = rec.snapshot();
  copy[0].outcome = 'failed';
  ok('snapshot is a copy, not live state',
    rec.snapshot()[0].outcome === 'ready');
}

const milestone = readFileSync(
  'src/components/bootMilestone.ts', 'utf8');
const main = readFileSync('src/main.tsx', 'utf8');
const entry = readFileSync(
  'src/components/EntryExperience.tsx', 'utf8');
ok('attempt-memory snapshot exposed for live measurement',
  milestone.includes('__noorBootTimings')
    && milestone.includes('bootUnitTimingsSnapshot'));
ok('timing writes no storage or network',
  !/localStorage|sessionStorage|fetch\(|sendBeacon/.test(
    milestone.slice(milestone.indexOf('V3.2637'),
      milestone.indexOf('export function awaitMilestone'))));
ok('main times screen, both imports, app, save phases',
  main.includes("recordBootUnitStart('screen')")
    && main.includes("recordBootUnitStart('app-import')")
    && main.includes("recordBootUnitStart('init-import')")
    && main.includes("recordBootUnitStart('save-read')")
    && main.includes("recordBootUnitSettle(phase, 'ready')"));
ok('imports stay parallel in one Promise.all',
  main.includes('Promise.all([appImport, initImport])'));
ok('entry times settings, textures, generic steps, auth',
  entry.includes('recordBootUnitStart(id)')
    && entry.includes("recordBootUnitSettle(id, result)")
    && entry.includes("recordBootUnitSettle('auth', 'timeout')")
    && entry.includes("recordBootUnitSettle('auth', 'failed')")
    && entry.includes("recordBootUnitSettle('auth', 'ready')"));
ok('caps and percent law untouched by timing',
  milestone.includes('fonts: 1200')
    && milestone.includes('auth: 2500')
    && milestone.includes('Math.floor((doneUnits / totalUnits) * 100)'));

let sim: any = createFreshGameState(1_700_000_000_000, 4242);
for (let i = 0; i < 60; i++)
  sim = gameReducer(sim, { type: 'TICK' } as any);
ok('60 tick simulation sound',
  Number.isFinite(sim.gold) && sim.population >= 0,
  `gold=${sim.gold} pop=${sim.population}`);

console.log(`\n${pass} passed, ${fail} failed`);
if (fail) process.exit(1);
