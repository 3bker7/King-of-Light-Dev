// V3.2170 — stale-expectation repair. On head V3.2169
// (868072f5e99f3d949a2f6969b373885264aade43)
// tests/v3931-trade-receipt-login-limits-declared-test.ts
// fails exactly 3: it pinned the old goal-counter literals
// «مستلم {dailyDone} هدفًا من {dailyCards.length} هدفًا»,
// «مكتمل {completedCount} / {currentObjectives.length}» and
// «مستلم {tabDone} هدفًا من {tabCards.length} هدفًا». The
// player face itself is honest today: counted-noun helpers
// render e.g. «مستلم 3 أهداف من 20 هدفًا»; «مستلم» counts
// claimed only (dailyDone/tabDone filter c.claimed), the
// header «مكتمل» counts o.completed level objectives, and
// each scope is declared by its context (chip «أهداف اليوم»
// = daily cards, tab line = this tab's cards, header =
// this level's objectives). Filter «مكتمل» = ready||claimed
// (V3.1264) and the collect button still reads «استلم كل
// الجاهز في كل الأهداف». Every counter line is under 12
// words. Choice recorded (take-the-most-suitable, احمد
// absent): correct the v3931 expectations only to the
// current literal phrasings — no game code, player text,
// economy or Firebase change; public V0.08 untouched.
import { readFileSync } from 'node:fs';
import {
  goalsCountAr, goalsObjectCountAr,
} from '../src/game/countNounAr';
import { goalCardMatchesFilter } from '../src/game/openGoals';
import { GAME_VERSION } from '../src/game/updateGuard';
let pass = 0, fail = 0;
const ok = (n: string, c: boolean, d = '') => {
  c ? pass++ : fail++;
  console.log(`${c ? 'PASS' : 'FAIL'} ${n}${c ? '' : ' ' + d}`);
};
ok('version at least V3.2170', Number(GAME_VERSION.replace('V3.', '')) >= 2170, GAME_VERSION);
const runTests = readFileSync('scripts/run-tests.mjs', 'utf8');
ok('guard in curated list',
  runTests.includes(
    "'tests/v32170-goals-counter-labels-test.ts'"));
const obj = readFileSync('src/components/Objectives.tsx', 'utf8');
// Current literal phrasings on the player face.
ok('chip counter literal current',
  obj.includes('مستلم {goalsCountAr(dailyDone)} من {goalsObjectCountAr(dailyCards.length)}'));
ok('main counter literal current',
  obj.includes('مكتمل {goalsCountAr(completedCount)} من {goalsObjectCountAr(currentObjectives.length)}'));
ok('tab counter literal current',
  obj.includes('مستلم {goalsCountAr(tabDone)} من {goalsObjectCountAr(tabCards.length)}'));
ok('tab button counter literal current',
  obj.includes('مستلم {goalsCountAr(done)} من {goalsObjectCountAr(cards.length)}'));
ok('claim-all scope literal current',
  obj.includes('استلم كل الجاهز في كل الأهداف ({goalsCountAr(readyCount)})'));
// Semantics behind the labels: claimed-only / completed-only,
// scopes declared by context.
ok('dailyDone counts claimed daily cards only',
  obj.includes("c.period === 'daily'") &&
  obj.includes('const dailyDone = dailyCards.filter((c) => c.claimed).length;'));
ok('tabDone counts claimed cards of this tab only',
  obj.includes('const tabCards = goalCards.filter((c) => c.period === tab);') &&
  obj.includes('const tabDone = tabCards.filter((c) => c.claimed).length;'));
ok('completedCount counts completed objectives of this level only',
  obj.includes('obj.level === mainObjectiveLevel') &&
  obj.includes('const completedCount = currentObjectives.filter((o) => o.completed).length;'));
// Filter semantics executed, not just read (V3.1264).
ok('filter مكتمل = ready||claimed',
  goalCardMatchesFilter({ ready: true, claimed: false }, 'done') &&
  goalCardMatchesFilter({ ready: false, claimed: true }, 'done') &&
  !goalCardMatchesFilter({ ready: false, claimed: false }, 'done'));
ok('filter محتاج استلام = ready&&!claimed',
  goalCardMatchesFilter({ ready: true, claimed: false }, 'ready') &&
  !goalCardMatchesFilter({ ready: true, claimed: true }, 'ready'));
ok('filter اللي لسه = !ready&&!claimed',
  goalCardMatchesFilter({ ready: false, claimed: false }, 'pending') &&
  !goalCardMatchesFilter({ ready: true, claimed: false }, 'pending'));
// Rendered counters: counted noun correct, lines under 12 words.
const words = (s: string) =>
  s.split(/\s+/).filter((w) => /[\p{L}\p{N}]/u.test(w)).length;
const chipLine =
  `أهداف اليوم مستلم ${goalsCountAr(3)} من ${goalsObjectCountAr(20)}`;
const mainLine =
  `مكتمل ${goalsCountAr(3)} من ${goalsObjectCountAr(4)}`;
const tabLine =
  `الجوائز منحة، تستلمها بضغطك بس. · مستلم ${goalsCountAr(3)} من ${goalsObjectCountAr(20)}`;
ok('rendered chip counter honest Arabic',
  chipLine === 'أهداف اليوم مستلم 3 أهداف من 20 هدفًا', chipLine);
ok('rendered main counter honest Arabic',
  mainLine === 'مكتمل 3 أهداف من 4 أهداف', mainLine);
ok('counter lines under 12 words',
  words(chipLine) < 12 && words(mainLine) < 12 &&
  words(tabLine) < 12,
  `${words(chipLine)}/${words(mainLine)}/${words(tabLine)}`);
// 390x844 geometry from proven classes: panel w-[340px]
// max-w-[calc(100vw-24px)] fits 390; chip min-h-11 = 44px.
ok('390x844 panel fits width, chip touch 44px',
  Math.min(340, 390 - 24) === 340 &&
  obj.includes('w-[340px] max-w-[calc(100vw-24px)]') &&
  obj.includes('min-h-11 items-center gap-1.5'));
// The stale test now pins the current literals, documented.
const v3931 = readFileSync(
  'tests/v3931-trade-receipt-login-limits-declared-test.ts', 'utf8');
ok('v3931 expectation corrected, documented V3.2170',
  v3931.includes('V3.2170') &&
  v3931.includes('مستلم {goalsCountAr(dailyDone)} من {goalsObjectCountAr(dailyCards.length)}') &&
  v3931.includes('مكتمل {goalsCountAr(completedCount)} من {goalsObjectCountAr(currentObjectives.length)}') &&
  v3931.includes('مستلم {goalsCountAr(tabDone)} من {goalsObjectCountAr(tabCards.length)}'));
ok('v3931 no longer expects old counter literals',
  !v3931.includes('مستلم {dailyDone} هدفًا') &&
  !v3931.includes('مكتمل {completedCount} /') &&
  !v3931.includes('مستلم {tabDone} هدفًا'));
const { createFreshGameState, gameReducer } =
  await import('../src/game/gameState');
let s: any = createFreshGameState(1_700_000_000_000, 4242);
for (let i = 0; i < 60; i++)
  s = gameReducer(s, { type: 'TICK', now: 1_700_000_000_000 + i * 1000 });
ok('60 ticks sound', !!s && typeof s.gold === 'number' &&
  s.satisfaction >= 0 && s.satisfaction <= 100);
console.log(`\n${pass}/${pass + fail}`);
if (fail) process.exit(1);
