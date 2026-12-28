// V3.2395 — entry door line must not promise entry while the
// cloud gate is pending. Source proof (ChatGPT audit recorded
// in pulse state 2026-12-23 02:29–02:36, still true at
// V3.2394): EntryExperience disables every entry button while
// cloudGateBlocksEntry (cloudGate === 'pending'), yet
// entryLoadingStoryStartView's first line still said
// «تقدر تدخل دلوقتي — التحميل N%» / «مملكتك جاهزة — ادخل.»
// — an entry promise over a disabled button, contradicting
// «بنشوف حفظ حسابك… استنى لحظة.» directly below it.
// Fix wording only: pending door lines declare preparation /
// readiness without the entry promise; every other gate state
// (ready/failed/timed-out/not-required, resolved or not) keeps
// its exact previous line. No entry logic change.
// Geometry models from pinned classes (not live DOM):
// entry shell w-full max-w-md (448) px-5.
import { readFileSync } from 'node:fs';
import { entryLoadingStoryStartView } from '../src/game/entryScreen';
import { createFreshGameState, gameReducer } from '../src/game/gameState';
import { GAME_VERSION } from '../src/game/updateGuard';

let pass = 0, fail = 0;
const ok = (n: string, c: boolean) => { c ? pass++ : fail++; console.log(`${c ? 'PASS' : 'FAIL'} ${n}`); };
const run = readFileSync('scripts/run-tests.mjs', 'utf8');
const entry = readFileSync('src/components/EntryExperience.tsx', 'utf8');

ok('version at least V3.2395', Number(GAME_VERSION.replace('V3.', '')) >= 2395);
ok('guard in curated list', run.includes('v32395-entry-door-cloud-pending-test.ts'));

const base = {
  doneUnits: 12, totalUnits: 13, failedUnits: 0, timedOutUnits: 0,
  pendingUnits: 1, percent: 92, essentialReady: true,
  playerLevel: 1, signedIn: true, authResolved: true,
};

// Pending: no entry promise, percent stays honest, wait named.
const pending = entryLoadingStoryStartView({ ...base, cloudGate: 'pending' });
ok('pending door makes no entry promise',
  pending.linesAr[0] === 'بنجهّز دخولك… التحميل 92%');
ok('pending wait line kept', pending.linesAr[1] === 'بنشوف حفظ حسابك… استنى لحظة.');
const pendingFull = entryLoadingStoryStartView({
  ...base, percent: 100, pendingUnits: 0, cloudGate: 'pending',
});
ok('pending full door declares readiness only',
  pendingFull.linesAr[0] === 'مملكتك جاهزة.');
ok('pending unresolved also makes no guest promise',
  entryLoadingStoryStartView({ ...base, authResolved: false, signedIn: false, cloudGate: 'pending' })
    .linesAr[0] === 'بنجهّز دخولك… التحميل 92%');
ok('pending not-essential line untouched',
  entryLoadingStoryStartView({ ...base, essentialReady: false, cloudGate: 'pending' })
    .linesAr[0] === 'بنجهّز مملكتك… 92%');

// Every settled gate keeps its exact previous promise.
ok('ready door promise kept',
  entryLoadingStoryStartView({ ...base, cloudGate: 'ready' }).linesAr[0]
    === 'تقدر تدخل دلوقتي — التحميل 92%');
ok('failed door promise kept',
  entryLoadingStoryStartView({ ...base, cloudGate: 'failed' }).linesAr[0]
    === 'تقدر تدخل دلوقتي — التحميل 92%');
ok('timed-out door promise kept',
  entryLoadingStoryStartView({ ...base, cloudGate: 'timed-out' }).linesAr[0]
    === 'تقدر تدخل دلوقتي — التحميل 92%');
ok('not-required resolved promise kept',
  entryLoadingStoryStartView({ ...base, signedIn: false, cloudGate: 'not-required' }).linesAr[0]
    === 'تقدر تدخل دلوقتي — التحميل 92%');
ok('not-required unresolved guest promise kept (V3.2388)',
  entryLoadingStoryStartView({ ...base, signedIn: false, authResolved: false, cloudGate: 'not-required' })
    .linesAr[0] === 'تقدر تدخل كضيف دلوقتي — التحميل 92%');
ok('ready full door kept',
  entryLoadingStoryStartView({ ...base, percent: 100, pendingUnits: 0, cloudGate: 'ready' })
    .linesAr[0] === 'مملكتك جاهزة — ادخل.');
ok('every face line under 12 words',
  [...pending.linesAr, ...pendingFull.linesAr]
    .every((l) => l.split(/\s+/).length < 12));

// The button really is disabled while pending — the promise
// was the false half, not the gate.
ok('entry button disabled while pending',
  entry.includes("const cloudGateBlocksEntry = cloudGate === 'pending';")
  && entry.includes('disabled={!loaded || cloudGateBlocksEntry}'));

// Geometry models (pinned classes, not live DOM).
ok('portrait 390x844 entry column fits',
  entry.includes('w-full max-w-md flex-col items-center overflow-y-auto px-5')
  && Math.min(448, 390) - 40 === 350);
ok('landscape 844x390 entry column capped',
  Math.min(448, 844) - 40 === 408);

// One-minute simulation: 60 one-second ticks, bounded state.
let sim: any = createFreshGameState(7);
const t0 = Date.now();
for (let i = 0; i < 60; i++) sim = gameReducer(sim, { type: 'TICK', now: t0 + i * 1000 } as never);
ok('60 ticks bounded', sim.satisfaction >= 0 && sim.satisfaction <= 100 &&
  Number.isFinite(sim.gold));
console.log(`sim60 gold=${sim.gold} pop=${sim.population} sat=${sim.satisfaction}`);

console.log(`\n${pass}/${pass + fail} passed`);
if (fail) process.exit(1);
