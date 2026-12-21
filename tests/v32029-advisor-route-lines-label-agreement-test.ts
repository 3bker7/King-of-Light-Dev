// V3.2029 — advisor diagnosis route-lines line printed fixed
// plural header «أسطر بزر طريق» before every count («أسطر بزر
// طريق: 1 سطر» / «2 سطران»), while counted headers beside it
// agree through countedVerbAr (V3.2013–V3.2027). Now the header
// agrees («سطر بزر طريق: 1 سطر», «سطران بزر طريق: 2 سطران»,
// plural kept at zero/three, singular at eleven). Display only;
// no route rule or frozen-economy number moves.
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

ok('version bumped', Number(GAME_VERSION.split('.')[1]) >= 2029, GAME_VERSION);
const runTests = readFileSync('scripts/run-tests.mjs', 'utf8');
ok('guard in curated list',
  runTests.includes("'tests/v32029-advisor-route-lines-label-agreement-test.ts'"));

const base = createFreshGameState(Date.UTC(2026, 11, 21, 12), 11,
  createSeededRng(11));
const linesFor = (n: number) => {
  const state = {
    ...base,
    arrears: 0,
    advisorBriefing: {
      month: base.totalMonths,
      topAction: { type: 'arm_theme', themeId: 'house' },
      lines: Array.from({ length: n }, () => ({
        severity: 'high',
        textAr: 'ابنِ بيتًا للأسرة المنتظرة',
        action: { type: 'arm_theme', themeId: 'house' },
      })),
    },
  } as unknown as GameState;
  const view = advisorDiagnosisRouteFixView(state);
  return { view, lines: view.linesAr.flatMap((l) => l.split('\n')) };
};

const cases: Array<[number, string]> = [
  [0, 'أسطر بزر طريق: 0 سطر.'],
  [1, 'سطر بزر طريق: 1 سطر.'],
  [2, 'سطران بزر طريق: 2 سطران.'],
  [3, 'أسطر بزر طريق: 3 أسطر.'],
  [11, 'سطر بزر طريق: 11 سطرًا.'],
];
for (const [n, line] of cases) {
  const { view, lines } = linesFor(n);
  ok(`route buttons really ${n}`, view.monthlyRouteButtons === n,
    `routeButtons=${view.monthlyRouteButtons}`);
  ok(`route-lines header agrees at ${n}`, lines.includes(line),
    lines.filter((l) => l.includes('بزر طريق')).join(' | '));
  ok(`lines under 12 words at ${n}`,
    lines.every((l) => words(l) < 12),
    lines.filter((l) => words(l) >= 12).join(' | '));
}

// Adjacent locked-routes line: pronoun must dualize at two
// («طريقهما مقفول بمستواك: 2 طريقان»), singular/plural «طريقها»
// kept elsewhere (non-human plural pronoun, cf. fax line V3.2027).
const lockedState = {
  ...base,
  arrears: 0,
  advisorBriefing: {
    month: base.totalMonths,
    topAction: { type: 'open_bourse' },
    lines: Array.from({ length: 2 }, () => ({
      severity: 'medium',
      textAr: 'راجع البورصة لبيع الفائض',
      action: { type: 'open_bourse' },
    })),
  },
} as unknown as GameState;
const lockedView = advisorDiagnosisRouteFixView(lockedState);
const lockedLines = lockedView.linesAr.flatMap((l) => l.split('\n'));
ok('locked routes really 2', lockedView.monthlyLockedRoutes === 2,
  `lockedRoutes=${lockedView.monthlyLockedRoutes}`);
ok('locked pronoun dualizes at 2',
  lockedLines.includes('طريقهما مقفول بمستواك: 2 طريقان.'),
  lockedLines.filter((l) => l.includes('مقفول بمستواك')).join(' | '));

const src = readFileSync('src/game/advisor.ts', 'utf8');
ok('source uses agreeing route-lines header',
  src.includes("countedVerbAr(routeButtons, 'سطر', 'سطران', 'أسطر')"));
ok('no fixed route-lines header left',
  !src.includes('`أسطر بزر طريق: ${linesCountAr(routeButtons)}.`'));

let state = createFreshGameState(Date.UTC(2026, 11, 21, 12), 7,
  createSeededRng(7));
for (let i = 0; i < 60; i++) {
  state = gameReducer(state, { type: 'TICK' } as never);
}
ok('60 ticks sound',
  Number.isFinite(state.gold) && state.population > 0,
  `gold=${state.gold} pop=${state.population}`);

console.log(fail === 0 ? `v32029 OK ${pass}/${pass}` : `v32029 ${fail} FAILS`);
process.exit(fail === 0 ? 0 : 1);
