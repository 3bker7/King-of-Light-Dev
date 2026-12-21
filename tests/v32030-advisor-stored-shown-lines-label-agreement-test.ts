// V3.2030 — advisor diagnosis monthly-lines line printed fixed
// singular labels «المحفوظ/الظاهر/المحذوف» before every count
// («المحفوظ 3 أسطر · الظاهر 2 سطران», «المحذوف لانتهاء سببه:
// 2 سطران»), while counted headers beside it agree through
// countedVerbAr (V3.2013–V3.2029). Now the labels agree
// («المحفوظة 3 أسطر», «الظاهران 2 سطران», «المحذوفان لانتهاء
// سببهما: 2 سطران», feminine kept at zero/three, singular at
// eleven). Display only; no briefing rule or frozen-economy
// number moves.
import { readFileSync } from 'node:fs';
import { advisorDiagnosisRouteFixView } from '../src/game/advisor';
import { createFreshGameState, gameReducer } from '../src/game/gameState';
import { createSeededRng } from '../src/game/rng';
import type { GameState } from '../src/game/types';
import { GAME_VERSION } from '../src/game/updateGuard';

let pass = 0, fail = 0;
const ok = (n: string, c: boolean, d = '') => {
  c ? pass++ : fail++;
  console.log(`${c ? 'PASS' : 'FAIL'} ${n}${c ? '' : ' ' + d}`);
};
const words = (s: string) =>
  s.split(/\s+/).filter((w) => /[\p{L}\p{N}]/u.test(w)).length;

ok('version bumped', Number(GAME_VERSION.split('.')[1]) >= 2030, GAME_VERSION);
const runTests = readFileSync('scripts/run-tests.mjs', 'utf8');
ok('guard in curated list',
  runTests.includes("'tests/v32030-advisor-stored-shown-lines-label-agreement-test.ts'"));

const base = createFreshGameState(Date.UTC(2026, 11, 21, 12), 11,
  createSeededRng(11));
const viewFor = (storedCount: number, staleCount: number) => {
  const fresh = Array.from({ length: storedCount - staleCount }, () => ({
    severity: 'high',
    textAr: 'ابنِ بيتًا للأسرة المنتظرة',
    action: { type: 'arm_theme', themeId: 'house' },
  }));
  const stale = Array.from({ length: staleCount }, () => ({
    severity: 'high',
    textAr: 'متأخرات رواتب مستحقة للعمال',
    action: { type: 'none' },
  }));
  const state = {
    ...base,
    arrears: 0,
    advisorBriefing: {
      month: base.totalMonths,
      topAction: { type: 'arm_theme', themeId: 'house' },
      lines: [...fresh, ...stale],
    },
  } as unknown as GameState;
  const view = advisorDiagnosisRouteFixView(state);
  return { view, lines: view.linesAr.flatMap((l) => l.split('\n')) };
};

const cases: Array<[number, string, string]> = [
  [0, 'المحفوظة 0 سطر · الظاهرة 0 سطر.', 'المحذوفة لانتهاء سببها: 0 سطر.'],
  [1, 'المحفوظ 1 سطر · الظاهر 1 سطر.', 'المحذوفة لانتهاء سببها: 0 سطر.'],
  [2, 'المحفوظان 2 سطران · الظاهران 2 سطران.', 'المحذوفة لانتهاء سببها: 0 سطر.'],
  [3, 'المحفوظة 3 أسطر · الظاهرة 3 أسطر.', 'المحذوفة لانتهاء سببها: 0 سطر.'],
  [11, 'المحفوظ 11 سطرًا · الظاهر 11 سطرًا.', 'المحذوفة لانتهاء سببها: 0 سطر.'],
];
for (const [n, line, droppedLine] of cases) {
  const { view, lines } = viewFor(n, 0);
  ok(`stored/shown really ${n}`,
    view.monthlyStoredLines === n && view.monthlyShownLines === n,
    `stored=${view.monthlyStoredLines} shown=${view.monthlyShownLines}`);
  ok(`stored/shown labels agree at ${n}`, lines.includes(line),
    lines.filter((l) => l.includes('المحفوظ')).join(' | '));
  ok(`dropped label agrees at 0 (stored ${n})`,
    lines.includes(droppedLine),
    lines.filter((l) => l.includes('المحذوف')).join(' | '));
  ok(`lines under 12 words at ${n}`,
    lines.every((l) => words(l) < 12),
    lines.filter((l) => words(l) >= 12).join(' | '));
}

const droppedCases: Array<[number, string]> = [
  [1, 'المحذوف لانتهاء سببه: 1 سطر.'],
  [2, 'المحذوفان لانتهاء سببهما: 2 سطران.'],
  [3, 'المحذوفة لانتهاء سببها: 3 أسطر.'],
  [11, 'المحذوف لانتهاء سببه: 11 سطرًا.'],
];
for (const [n, line] of droppedCases) {
  const { view, lines } = viewFor(n, n);
  ok(`dropped really ${n}`, view.monthlyStaleDropped === n,
    `dropped=${view.monthlyStaleDropped}`);
  ok(`dropped label agrees at ${n}`, lines.includes(line),
    lines.filter((l) => l.includes('المحذوف')).join(' | '));
}

const src = readFileSync('src/game/advisor.ts', 'utf8');
ok('source uses agreeing stored label',
  src.includes("countedVerbAr(stored.length, 'المحفوظ', 'المحفوظان', 'المحفوظة')"));
ok('source uses agreeing shown label',
  src.includes("countedVerbAr(shown.length, 'الظاهر', 'الظاهران', 'الظاهرة')"));
ok('no fixed stored/shown labels left',
  !src.includes('`المحفوظ ${linesCountAr(stored.length)} · الظاهر ${linesCountAr(shown.length)}.`'));
ok('no fixed dropped label left',
  !src.includes('`المحذوف لانتهاء سببه: ${linesCountAr(stored.length - shown.length)}.`'));

let state = createFreshGameState(Date.UTC(2026, 11, 21, 12), 7,
  createSeededRng(7));
for (let i = 0; i < 60; i++) {
  state = gameReducer(state, { type: 'TICK' } as never);
}
ok('60 ticks sound',
  Number.isFinite(state.gold) && state.population > 0,
  `gold=${state.gold} pop=${state.population}`);

console.log(fail === 0 ? `v32030 OK ${pass}/${pass}` : `v32030 ${fail} FAILS`);
process.exit(fail === 0 ? 0 : 1);
