// V3.2027 — advisor diagnosis fax lines printed fixed plural
// header «البرقيات» and fixed feminine singular «جديدة/مغلقة»
// before every count («البرقيات 1 برقية · جديدة 2 برقيتان»),
// while counted headers beside them agree through countedVerbAr
// (V3.2013–V3.2026). Now header and adjectives agree
// («البرقية 1 برقية», «البرقيتان 2 برقيتان · جديدتان 2 برقيتان»,
// plural header kept at zero/three, feminine singular adjective
// kept for non-human plural and at eleven). Display only; no
// fax rule or frozen-economy number moves.
import { readFileSync } from 'node:fs';
import { advisorDiagnosisRouteFixView } from '../src/game/advisor';
import { createFreshGameState, gameReducer } from '../src/game/gameState';
import { createSeededRng } from '../src/game/rng';
import type { GameState, OfficeFax, OfficeFaxStatus } from '../src/game/types';
import { GAME_VERSION } from '../src/game/updateGuard';

let pass = 0, fail = 0;
const ok = (n: string, c: boolean, d = '') => {
  c ? pass++ : fail++;
  console.log(`${c ? 'PASS' : 'FAIL'} ${n}${c ? '' : ' ' + d}`);
};
const words = (s: string) =>
  s.split(/\s+/).filter((w) => /[\p{L}\p{N}]/u.test(w)).length;

ok('version bumped', Number(GAME_VERSION.split('.')[1]) >= 2027, GAME_VERSION);
const runTests = readFileSync('scripts/run-tests.mjs', 'utf8');
ok('guard in curated list',
  runTests.includes("'tests/v32027-advisor-faxes-label-agreement-test.ts'"));

const base = createFreshGameState(Date.UTC(2026, 11, 21, 12), 11,
  createSeededRng(11));
const mkFaxes = (n: number, status: OfficeFaxStatus): OfficeFax[] =>
  Array.from({ length: n }, (_, i) => ({
    id: `fax-${status}-${i}`, month: 1, office: 'housing' as const,
    textAr: 'برقية اختبار', status,
  }));
const linesFor = (faxes: OfficeFax[]) => {
  const state: GameState = { ...base, officeFaxes: faxes };
  return advisorDiagnosisRouteFixView(state).linesAr
    .flatMap((l) => l.split('\n'));
};

const cases: Array<[number, string]> = [
  [0, 'البرقيات 0 برقية · جديدة 0 برقية.'],
  [1, 'البرقية 1 برقية · جديدة 1 برقية.'],
  [2, 'البرقيتان 2 برقيتان · جديدتان 2 برقيتان.'],
  [3, 'البرقيات 3 برقيات · جديدة 3 برقيات.'],
  [11, 'البرقية 11 برقية · جديدة 11 برقية.'],
];
for (const [n, line] of cases) {
  const lines = linesFor(mkFaxes(n, 'unread'));
  ok(`fax header/new agrees at ${n}`, lines.includes(line),
    lines.filter((l) => l.includes('برق')).join(' | '));
  ok(`lines under 12 words at ${n}`,
    lines.every((l) => words(l) < 12),
    lines.filter((l) => words(l) >= 12).join(' | '));
}
const closedLines = linesFor([...mkFaxes(2, 'acted'), ...mkFaxes(2, 'dismissed')]);
ok('fax closed adjective agrees at 2',
  closedLines.includes('فتحتا طريقهما 2 برقيتان · مغلقتان 2 برقيتان.'),
  closedLines.filter((l) => l.includes('برق')).join(' | '));

const src = readFileSync('src/game/advisor.ts', 'utf8');
ok('source uses agreeing fax header',
  src.includes("countedVerbAr(faxes.length, 'البرقية', 'البرقيتان', 'البرقيات')"));
ok('no fixed fax labels left',
  !src.includes('`البرقيات ${faxesCountAr(faxes.length)} · جديدة')
  && !src.includes('· مغلقة ${faxesCountAr(faxDismissed)}'));

let state = createFreshGameState(Date.UTC(2026, 11, 21, 12), 7,
  createSeededRng(7));
for (let i = 0; i < 60; i++) {
  state = gameReducer(state, { type: 'TICK' } as never);
}
ok('60 ticks sound',
  Number.isFinite(state.gold) && state.population > 0,
  `gold=${state.gold} pop=${state.population}`);

console.log(fail === 0 ? `v32027 OK ${pass}/${pass}` : `v32027 ${fail} FAILS`);
process.exit(fail === 0 ? 0 : 1);
