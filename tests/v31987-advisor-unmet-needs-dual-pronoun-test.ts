// V3.1987 — the advisor unmet-needs header printed a fixed singular
// pronoun after every family total («2 أسرتان بلا احتياجها الشهر
// الماضي»), so the dual disagreed with its counted noun, while the
// sibling counted faces agree through countedVerbAr (V3.1689 family).
// Now the pronoun agrees: «1 أسرة … احتياجها», «2 أسرتان …
// احتياجهما», «3 أسر … احتياجها», «11 أسرة … احتياجها». Display
// only; no needs count or frozen-economy number moves.
import { readFileSync } from 'node:fs';
import { createFreshGameState, gameReducer } from '../src/game/gameState';
import { advisorBriefing } from '../src/game/advisor';
import { GAME_VERSION } from '../src/game/updateGuard';

let pass = 0, fail = 0;
const ok = (n: string, c: boolean, d = '') => {
  c ? pass++ : fail++;
  console.log(`${c ? 'PASS' : 'FAIL'} ${n}${c ? '' : ' ' + d}`);
};

ok('version bumped', Number(GAME_VERSION.split('.')[1]) >= 1987, GAME_VERSION);
const runTests = readFileSync('scripts/run-tests.mjs', 'utf8');
ok('guard in curated list',
  runTests.includes("'tests/v31987-advisor-unmet-needs-dual-pronoun-test.ts'"));

const headerFor = (total: number): string => {
  const s = createFreshGameState(1_700_000_000_000, 4242);
  s.lastMonthStats = { ...s.lastMonthStats, humanNeedUnmet: { coal: total } };
  const line = advisorBriefing(s).lines
    .find((l) => l.textAr.includes('بلا احتياج'));
  return (line?.textAr ?? '').split('\n')[0];
};

ok('one family singular pronoun',
  headerFor(1) === '1 أسرة بلا احتياجها الشهر الماضي:', headerFor(1));
ok('two families dual pronoun',
  headerFor(2) === '2 أسرتان بلا احتياجهما الشهر الماضي:', headerFor(2));
ok('three families pronoun',
  headerFor(3) === '3 أسر بلا احتياجها الشهر الماضي:', headerFor(3));
ok('eleven families pronoun',
  headerFor(11) === '11 أسرة بلا احتياجها الشهر الماضي:', headerFor(11));
ok('no fixed pronoun after dual',
  !headerFor(2).includes('أسرتان بلا احتياجها'), headerFor(2));
ok('headers each under 12 words',
  [1, 2, 3, 11].every(
    (n) => headerFor(n).split(/\s+/).filter(Boolean).length < 12));

const src = readFileSync('src/game/advisor.ts', 'utf8');
ok('source agrees pronoun with total',
  src.includes("countedVerbAr(total, 'احتياجها', 'احتياجهما', 'احتياجها')"));
ok('no fixed pronoun in source',
  !src.includes('${familiesCountAr(total)} بلا احتياجها'));

let sim: any = createFreshGameState(1_700_000_000_000, 4242);
for (let i = 0; i < 60; i++) sim = gameReducer(sim, { type: 'TICK' });
ok('60 ticks sound', Number.isFinite(sim.gold) && sim.population >= 0,
  `gold=${sim.gold} pop=${sim.population}`);

console.log(fail === 0 ? `v31987 OK ${pass}/${pass}` : `v31987 ${fail} FAILS`);
process.exit(fail === 0 ? 0 : 1);
