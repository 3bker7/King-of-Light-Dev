// V3.1906 — buyback faces printed a raw Arabic-Indic multiplier
// «بينزل من ١٫٢ ضعف لقيمتها» (bank card + land card) and a bare
// «خلال 12 شهر», while sibling percent faces name the percent
// plainly and counted months use monthsCountAr. The ask really
// starts at BUYBACK_START_MULT of value and decays to value over
// 12 held months (bank.ts). Name the percent derived from the
// constant. Display only; no buyback or frozen-economy number
// changed.
import { readFileSync } from 'node:fs';
import { createFreshGameState, gameReducer } from '../src/game/gameState';
import { bankRequestSourceRepaymentView } from '../src/game/bankView';
import { BUYBACK_START_MULT } from '../src/game/bank';
import { GAME_VERSION } from '../src/game/updateGuard';

let pass = 0, fail = 0;
const ok = (n: string, c: boolean, d = '') => {
  c ? pass++ : fail++;
  console.log(`${c ? 'PASS' : 'FAIL'} ${n}${c ? '' : ' ' + d}`);
};
const words = (s: string) => s.split(/\s+/).filter(Boolean).length;

ok('version bumped', Number(GAME_VERSION.split('.')[1]) >= 1906, GAME_VERSION);
const runTests = readFileSync('scripts/run-tests.mjs', 'utf8');
ok('guard in curated list',
  runTests.includes("'tests/v31906-buyback-percent-test.ts'"));

const pct = Math.round(BUYBACK_START_MULT * 100);
const state = createFreshGameState(Date.UTC(2026, 11, 20, 12), 4242);
const bankLines = bankRequestSourceRepaymentView(state).linesAr;
ok('bank card names buyback percent',
  bankLines.includes(`بينزل من ${pct}٪ من قيمتها لقيمتها`),
  bankLines.join(' | '));
ok('bank card months counted',
  bankLines.includes('خلال 12 شهر، من بطاقة الأرض'),
  bankLines.join(' | '));
ok('no arabic-indic multiplier on bank card',
  !bankLines.some((l) => l.includes('١٫٢') || l.includes('ضعف')),
  bankLines.join(' | '));

const land = readFileSync('src/game/landView.ts', 'utf8');
ok('land card names buyback percent',
  land.includes('بينزل من ${Math.round(BUYBACK_START_MULT * 100)}٪ من\\nقيمة الأرض والمبنى'));
ok('no arabic-indic multiplier on land card',
  !land.includes('١٫٢') && !land.includes('ضعف'));
const bankView = readFileSync('src/game/bankView.ts', 'utf8');
ok('bank percent derived from constant',
  bankView.includes('Math.round(BUYBACK_START_MULT * 100)'));

for (const line of [
  `بينزل من ${pct}٪ من قيمتها لقيمتها`,
  'خلال 12 شهر، من بطاقة الأرض',
  `بينزل من ${pct}٪ من`,
  'قيمة الأرض والمبنى',
]) ok('line under 12 words', words(line) < 12, `${words(line)} ${line}`);

// Numbers unchanged: ask still starts at 1.2x value.
ok('buyback start mult unchanged', BUYBACK_START_MULT === 1.2);

// 60 ticks stay sound.
let t = state;
for (let i = 0; i < 60; i++) t = gameReducer(t, { type: 'TICK' } as never);
ok('60 ticks sound', Number.isFinite(t.gold) && t.population >= 0,
  `gold=${t.gold} pop=${t.population}`);

console.log(fail === 0 ? `v31906 OK ${pass}/${pass}` : `v31906 ${fail} FAILS`);
process.exit(fail === 0 ? 0 : 1);
