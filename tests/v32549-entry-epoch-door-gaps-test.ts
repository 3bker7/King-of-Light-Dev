// V3.2549 — entry epoch door gaps (team audit HOLD on
// V3.2549): door wait-cap was uid-only (old timeout
// reopened returning A's door instantly), inherited
// story/start intent minted at current epoch while gate
// pending, and a refused mint still set entered=true.
import { readFileSync } from 'node:fs';
import { GAME_VERSION } from '../src/game/updateGuard';
import { createFreshGameState, gameReducer }
  from '../src/game/gameState';

let pass = 0, fail = 0;
const ok = (n: string, c: boolean, d = '') => {
  c ? pass++ : fail++;
  console.log(`${c ? 'PASS' : 'FAIL'} ${n}${c ? '' : ' ' + d}`);
};
const read = (p: string) => readFileSync(p, 'utf8');

ok('version V3.2549', GAME_VERSION === 'V3.2549', GAME_VERSION);
ok('guard listed', read('scripts/run-tests.mjs').includes(
  "'tests/v32549-entry-epoch-door-gaps-test.ts'"));

const entry = read('src/components/EntryExperience.tsx');
const app = read('src/App.tsx');

ok('door timeout proof carries epoch',
  entry.includes('useState<TutorialEntryProof | null>(null)') &&
  entry.includes('cloudWaitTimedOutFor?.epoch === entryEpoch'));
ok('door timeout mints through epoch',
  entry.includes('setCloudWaitTimedOutFor(\n        mintTutorialEntryProof(uid, epoch, epoch))') ||
  entry.includes('mintTutorialEntryProof(uid, entryEpoch, entryEpoch)'));
ok('door timeout effect rearms per epoch',
  entry.includes('[user, rawCloudGate, cloudWaitTimedOutFor, entryEpoch]'));
ok('epoch change clears inherited entry intent',
  entry.includes('setStoryQueue(null); setAwaitStartPlay(false); setEntering(false);'));
ok('doEnter rechecks cloud gate',
  /const doEnter = \(\) => \{\s*if \(cloudGateBlocksEntry\) return;/.test(entry));
ok('refused mint has no entered effect',
  app.includes('if (uid && !proof) return;'));
ok('timeout mint never erases valid proof',
  app.includes('prev ?? mintTutorialEntryProof(uid, epoch,'));

let sim: any = createFreshGameState(1_700_000_000_000, 4242);
for (let i = 0; i < 60; i++)
  sim = gameReducer(sim, { type: 'TICK' } as any);
ok('60 tick simulation sound',
  Number.isFinite(sim.gold) && sim.population >= 0);

console.log(`\n${pass} passed, ${fail} failed`);
if (fail) process.exit(1);
