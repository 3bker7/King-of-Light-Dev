// V3.2551 — Instinct V3.2550: entry could sit at a real
// 64% (9/14 units) and then lose the percent entirely
// while the cloud gate / account classification still
// blocked entry; the settings panel also covered the
// in-game version stamp. Waiting branches now keep the
// same honest percent, and settings carries its own
// pinned version footer.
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
const modals = read('src/components/Modals.tsx');

ok('version at least V3.2574',
  Number(GAME_VERSION.replace('V3.', '')) >= 2574, GAME_VERSION);
ok('guard listed', read('scripts/run-tests.mjs').includes(
  "'tests/v32551-entry-wait-progress-settings-stamp-test.ts'"));

const nine = Object.fromEntries(
  BOOT_UNITS.slice(0, 9).map((u) => [u.id, true]));
ok('64 percent is nine real units',
  entryProgressDetail(nine).percent === 64
  && entryProgressDetail(nine).doneUnits === 9);

ok('wait progress element defined',
  entry.includes('const entryWaitProgressEl = (')
  && entry.includes('className="entry-wait-progress mt-3"'));
ok('wait progress shows real percent',
  entry.includes('{progress}%')
  && entry.includes('aria-valuenow={progress}'));
ok('wait progress shows real unit count',
  entry.includes('أنجزنا {detail.doneUnits} من {detail.totalUnits}'));
ok('classifying branch keeps percent',
  /entry-state-classifying[\s\S]{0,500}entryWaitProgressEl/
    .test(entry));
ok('naming cloud wait keeps percent',
  /entry-state-naming[\s\S]*?\(cloudGateBlocksEntry \|\| progress < 100\) && entryWaitProgressEl/
    .test(entry));
ok('returning cloud wait keeps percent',
  /entry-state-returning[\s\S]*?\(cloudGateBlocksEntry \|\| progress < 100\) && entryWaitProgressEl/
    .test(entry));

ok('settings imports game version',
  modals.includes("import { GAME_VERSION } from '../game/updateGuard';"));
ok('settings pinned version footer',
  modals.includes('className="settings-build-stamp')
  && modals.includes('إصدار {GAME_VERSION}'));
ok('settings footer after scroll content',
  modals.indexOf('settings-build-stamp')
    > modals.indexOf('STRINGS.modals.newGameTitle'));

let sim: any = createFreshGameState(1_700_000_000_000, 4242);
for (let i = 0; i < 60; i++)
  sim = gameReducer(sim, { type: 'TICK' } as any);
ok('60 tick simulation sound',
  Number.isFinite(sim.gold) && sim.population >= 0);

console.log(`\n${pass} passed, ${fail} failed`);
if (fail) process.exit(1);
