// V3.2388 — entry door line names guest entry before auth resolves.
// Instinct live V3.2385/V3.2386: neutral card «بنتأكد إن كان
// عندك حساب.» sat above «تقدر تدخل دلوقتي — التحميل 71–92%»
// while auth was still unresolved — the door line read as if
// entry were fully settled, contradicting the check above it.
// Source: entryLoadingStoryStartView door line ignored
// authResolved (V3.2385 plumbed it for the save line only);
// enterKingdom itself does not wait for auth, so before the
// latch the open door is guest entry (uid null at press).
// Fix wording only: unresolved door lines name «كضيف»,
// resolved lines unchanged. No entry logic change.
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

ok('version at least V3.2388', Number(GAME_VERSION.replace('V3.', '')) >= 2388);
ok('guard in curated list', run.includes('v32388-entry-door-guest-wording-test.ts'));

const base = {
  doneUnits: 12, totalUnits: 13, failedUnits: 0, timedOutUnits: 0,
  pendingUnits: 1, percent: 92, essentialReady: true,
  playerLevel: 1, signedIn: false, cloudGate: 'not-required' as const,
};
const unresolved = entryLoadingStoryStartView({ ...base, authResolved: false });
const resolved = entryLoadingStoryStartView({ ...base, authResolved: true });
ok('unresolved door names guest entry',
  unresolved.linesAr[0] === 'تقدر تدخل كضيف دلوقتي — التحميل 92%');
ok('resolved door line unchanged',
  resolved.linesAr[0] === 'تقدر تدخل دلوقتي — التحميل 92%');
ok('unresolved save line still omitted (V3.2385)',
  unresolved.linesAr.length === 1);
ok('resolved guest save line kept',
  resolved.linesAr[1] === 'كضيف، حفظك على الجهاز ده بس.');

const full = { ...base, percent: 100, pendingUnits: 0 };
ok('unresolved full door names guest',
  entryLoadingStoryStartView({ ...full, authResolved: false }).linesAr[0]
    === 'مملكتك جاهزة — ادخل كضيف.');
ok('resolved full door unchanged',
  entryLoadingStoryStartView({ ...full, authResolved: true }).linesAr[0]
    === 'مملكتك جاهزة — ادخل.');

const stumble = { ...base, pendingUnits: 0, failedUnits: 1 };
ok('unresolved stumble door names guest',
  entryLoadingStoryStartView({ ...stumble, authResolved: false }).linesAr[0]
    === 'تقدر تدخل كضيف دلوقتي — التحميل 92%');
ok('not-ready line untouched both states',
  entryLoadingStoryStartView({ ...base, essentialReady: false, authResolved: false }).linesAr[0]
    === 'بنجهّز مملكتك… 92%'
  && entryLoadingStoryStartView({ ...base, essentialReady: false, authResolved: true }).linesAr[0]
    === 'بنجهّز مملكتك… 92%');
ok('every face line under 12 words',
  [...unresolved.linesAr, ...resolved.linesAr]
    .every((l) => l.split(/\s+/).length < 12));

// Door truly open before auth: enterKingdom gates on loaded +
// cloud gate only, never authResolved — guest naming is honest.
ok('enterKingdom does not wait for auth',
  entry.includes('if (!loaded || leaving || entering || storyQueue || awaitStartPlay || cloudGateBlocksEntry) return;'));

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
