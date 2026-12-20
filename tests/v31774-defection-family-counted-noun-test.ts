// V3.1774 — defection family faces printed a fixed plural for
// every count («2 أسر», «11 أسر», «بحد أقصى 2 أسر»), while
// Arabic counted nouns take the dual/plural/singular by band
// («2 أسرتان», «3 أسر», «11 أسرة», «بحد أقصى 2 أسرتين»).
// Display only, no defection number changed.
import { readFileSync } from 'node:fs';
import { createFreshGameState, gameReducer } from '../src/game/gameState';
import { createSeededRng } from '../src/game/rng';
import {
  createDefectionBook, defectionAdvisorLines,
} from '../src/game/defection';
import { satisfactionMigrationView } from '../src/game/hudDetails';
import { GAME_VERSION } from '../src/game/updateGuard';

let pass = 0, fail = 0;
const ok = (n: string, c: boolean, d = '') => {
  c ? pass++ : fail++;
  console.log(`${c ? 'PASS' : 'FAIL'} ${n}${c ? '' : ' ' + d}`);
};
const words = (s: string) =>
  s.split(/\s+/).filter((w) => /[\p{L}\p{N}]/u.test(w)).length;
const linesUnder12 = (ls: string[]) =>
  ls.every((l) => l.split('\n').every((s) => words(s) < 12));

ok('version bumped', Number(GAME_VERSION.split('.')[1]) >= 1774, GAME_VERSION);
const runTests = readFileSync('scripts/run-tests.mjs', 'utf8');
ok('guard in curated list',
  runTests.includes("'tests/v31774-defection-family-counted-noun-test.ts'"));

const NOW = Date.UTC(2026, 11, 20, 12);
const bands = [
  [1, 'أسرة واحدة'], [2, '2 أسرتان'], [3, '3 أسر'],
  [11, '11 أسرة'], [103, '103 أسر'],
] as const;
const faces: string[] = [];
for (const [n, face] of bands) {
  const book = createDefectionBook();
  for (let i = 1; i <= n; i++) {
    book.households[i] = {
      stage: 2, score: 30, reasonsAr: ['سبب'], readySinceMonth: null,
      lastMonth: 1,
    };
  }
  const lines = defectionAdvisorLines(book, [], false);
  faces.push(...lines.map((l) => l.textAr));
  ok(`defection advisor ${n} families`,
    lines.length === 1 && lines[0].textAr.includes(`: ${face} (`),
    lines.map((l) => l.textAr).join(' | '));
}

const fresh = createFreshGameState(NOW, 11, createSeededRng(11));
const mig = satisfactionMigrationView(fresh).linesAr;
faces.push(...mig);
ok('monthly exit cap dual genitive',
  mig.some((l) => l.includes('بحد أقصى 2 أسرتين في الشهر')),
  mig.join(' | '));
ok('no fixed family plural on cap face',
  !mig.some((l) => l.includes('أقصى 2 أسر في')));

// Source scan: no fixed family plural left on the faces in scope.
const defection = readFileSync('src/game/defection.ts', 'utf8');
ok('defection uses familiesCountAr',
  defection.includes('familiesCountAr(entries.length)') &&
  !defection.includes('${entries.length} أسر'));
const hud = readFileSync('src/game/hudDetails.ts', 'utf8');
ok('hud cap uses familiesAtCountAr',
  hud.includes('familiesAtCountAr(DEFECTION_MAX_HOUSEHOLDS_EXIT_PER_MONTH)') &&
  !hud.includes('${DEFECTION_MAX_HOUSEHOLDS_EXIT_PER_MONTH} أسر'));

ok('faces under 12 words', linesUnder12(faces));

let t = fresh;
for (let i = 0; i < 60; i++) t = gameReducer(t, { type: 'TICK' } as never);
ok('60 ticks sound', Number.isFinite(t.gold) && t.population >= 0,
  `gold=${t.gold} pop=${t.population}`);

console.log(fail === 0 ? `v31774 OK ${pass}/${pass}` : `v31774 ${fail} FAILS`);
process.exit(fail === 0 ? 0 : 1);
