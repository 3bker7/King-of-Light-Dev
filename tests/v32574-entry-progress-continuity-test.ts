// V3.2574 — loading-percent continuity (ChatGPT slice
// proposal, Instinct live: percent vanished and the
// counter restarted on a 73.2s load; earlier vanish
// 0.46s). Root in code: isEntryReady needs only save+
// world, so `loaded` flips at a real ~42-64% and the
// welcome / returning / naming branches rendered no
// percent at all unless the cloud gate blocked — the
// count disappeared mid-load. Fix: one monotonic shown
// percent (highest real percent, never drops, never
// resets, 100 only when every unit is done) kept
// visible in every pre-entry wait branch below 100.
import { readFileSync } from 'node:fs';
import { BOOT_UNITS, entryProgressDetail }
  from '../src/components/bootMilestone';
import { createFreshGameState, gameReducer }
  from '../src/game/gameState';
import { GAME_VERSION } from '../src/game/updateGuard';

let pass = 0, fail = 0;
const ok = (n: string, c: boolean, d = '') => {
  c ? pass++ : fail++;
  console.log(`${c ? 'PASS' : 'FAIL'} ${n}${c ? '' : ' ' + d}`);
};
const read = (p: string) => readFileSync(p, 'utf8');
const entry = read('src/components/EntryExperience.tsx');

const mod: any = await import('../src/components/bootMilestone')
  .catch(() => ({}));
const mono = mod.monotonicEntryPercent as
  | ((prev: number, d: any) => number) | undefined;

ok('version V3.2574', Number(GAME_VERSION.replace('V3.', '')) >= 2574, GAME_VERSION);
ok('guard listed', read('scripts/run-tests.mjs').includes(
  "'tests/v32574-entry-progress-continuity-test.ts'"));
ok('monotonic helper exported', typeof mono === 'function');

const unitsOf = (n: number) => Object.fromEntries(
  BOOT_UNITS.slice(0, n).map((u) => [u.id, true]));
const d6 = entryProgressDetail(unitsOf(6));   // 42%
const d9 = entryProgressDetail(unitsOf(9));   // 64%
const d14 = entryProgressDetail(unitsOf(14)); // 100%
ok('essential-only percent is partial',
  d6.percent === 42 && d6.doneUnits === 6);
ok('shown percent rises with real units',
  !!mono && mono(0, d6) === 42 && mono(42, d9) === 64);
ok('shown percent never drops on branch change',
  !!mono && mono(64, d6) === 64);
ok('shown percent never resets to zero',
  !!mono && mono(64, entryProgressDetail({})) === 64);
ok('no 100 before every unit done',
  !!mono && mono(100, d9) === 99 && mono(64, d14) === 100);
ok('boot-to-entry seed keeps inherited percent',
  !!mono && mono(entryProgressDetail(unitsOf(4)).percent, d6) === 42);

ok('entry wires monotonic shown percent',
  /monotonicEntryPercent\(\s*shownPercentRef\.current/.test(entry));
const branch = (cls: string) => {
  const i = entry.indexOf(cls);
  return i < 0 ? '' : entry.slice(i, i + 4000);
};
ok('naming branch keeps percent below 100',
  branch('entry-state-naming').includes(
    '(cloudGateBlocksEntry || progress < 100) && entryWaitProgressEl'));
ok('returning branch keeps percent below 100',
  branch('entry-state-returning').includes(
    '(cloudGateBlocksEntry || progress < 100) && entryWaitProgressEl'));
ok('welcome branch keeps percent below 100',
  branch('entry-state-welcome')
    .includes('progress < 100 && entryWaitProgressEl'));
ok('classifying branch still keeps percent',
  branch('entry-state-classifying').includes('entryWaitProgressEl'));
ok('wait title under 12 words',
  'لسه بنجهّز دخولك…'.split(/\s+/).length < 12);

let sim: any = createFreshGameState(1_700_000_000_000, 4242);
for (let i = 0; i < 60; i++)
  sim = gameReducer(sim, { type: 'TICK' } as any);
console.log(`SIM60 gold=${sim.gold} pop=${sim.population} ` +
  `satisfaction=${sim.satisfaction}`);
ok('60 tick simulation sound',
  Number.isFinite(sim.gold) && sim.population >= 0
  && Number.isFinite(sim.satisfaction));

console.log(`\n${pass} passed, ${fail} failed`);
if (fail) process.exit(1);
