// V3.1278 — v3939 failed 1: 'AwayReport preserves absence line
// breaks'. Root: stale test pin, not a misleading face. Since
// V3.1107 AwayReport renders awaySummaryView (what happened only),
// whose lines carry no explicit breaks and each render in their
// own div; the old pin demanded the pre-V3.1107 settlement-view
// markup ('text-[11px] whitespace-pre-line'). Fix: re-pin v3939
// to the current summary rendering with a stronger declaration
// (no breaks to swallow, every line under 12 words, each line
// its own block), no face/logic/economy change.
import { readFileSync } from 'node:fs';
import { awaySummaryView } from '../src/game/absenceView';
import { createFreshGameState, gameReducer } from '../src/game/gameState';
import { GAME_VERSION } from '../src/game/updateGuard';

let pass = 0, fail = 0;
const ok = (n: string, c: boolean, d = '') => {
  c ? pass++ : fail++;
  console.log(`${c ? 'PASS' : 'FAIL'} ${n}${c ? '' : ' ' + d}`);
};
const words = (s: string) => s.split(/\s+/).filter(Boolean).length;

ok('version bumped', Number(GAME_VERSION.split('.')[1]) >= 1278, GAME_VERSION);

const runTests = readFileSync('scripts/run-tests.mjs', 'utf8');
ok('this guard is in the curated run-tests list',
  runTests.includes("'tests/v31278-away-summary-face-pin-test.ts'"));

const v3939 = readFileSync(
  'tests/v3939-absence-ledger-limits-declared-test.ts', 'utf8');
ok('v3939 pins the current summary rendering, not the old markup',
  v3939.includes('awaySummaryView') &&
  !v3939.includes('text-[11px] whitespace-pre-line'));

// Face by execution: summary lines carry no breaks to swallow.
const summary = awaySummaryView({
  elapsedSeconds: 7200,
  resourcesProduced: { wheat: 12 },
  payrollPaid: 3,
  absence: {
    goldDelta: -5, silverDelta: 40, arrearsDeltaSilver: 0,
    reputationDelta: 2, shieldedDefections: 1,
    dailyWagePaidSilver: 150,
  },
} as any);
ok('summary lines carry no explicit breaks',
  summary.linesAr.every((l) => !l.includes('\n')),
  summary.linesAr.join(' | '));
ok('every summary line under 12 words',
  summary.linesAr.every((l) => words(l) < 12),
  summary.linesAr.join(' | '));
ok('summary names wages and production together',
  summary.linesAr.some((l) => l.includes('رواتب اتدفعت وانت غايب')) &&
  summary.linesAr.some((l) => l.includes('إنتاج مملكتك وانت غايب')),
  summary.linesAr.join(' | '));

const away = readFileSync('src/components/AwayReport.tsx', 'utf8');
ok('AwayReport renders each summary line in its own block',
  away.includes('{summary.linesAr.map((line) => (') &&
  away.includes('<div key={line} className="text-xs tabular-nums-latin">{line}</div>'));

// 60 game ticks: no crash, clock advances.
function lcg(seed: number): () => number {
  let s = seed >>> 0;
  return () => {
    s = (s * 1664525 + 1013904223) >>> 0;
    return s / 4294967296;
  };
}
let sim: any = createFreshGameState(1_700_000_000_000, 4242, lcg(777));
for (let i = 0; i < 60; i++) sim = gameReducer(sim, { type: 'TICK' });
ok('60 game ticks run without crash', sim.clock.totalGameSeconds > 0,
  `total=${sim.clock.totalGameSeconds}`);

console.log(`\n==== V31278 RESULT: ${pass} passed, ${fail} failed ====`);
if (fail > 0) process.exit(1);
