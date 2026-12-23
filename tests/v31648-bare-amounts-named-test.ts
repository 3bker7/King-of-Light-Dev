// V3.1648 — bare amounts beside named twins: building-card wage
// per worker («3 عمال × 5 = 15 ذهب» — the 5 is gold too), King's
// Coin price bounds/anchor («بين 8 و12 ذهب حوالين 10»), bank loan
// minimum («من 100 لـ500 ذهب») and trust deltas under a «ثقة …٪»
// line. Name every amount's unit. Display only.
import { readFileSync } from 'node:fs';
import { bankRequestSourceRepaymentView } from '../src/game/bankView';
import { createFreshGameState, gameReducer } from '../src/game/gameState';
import { createKingsCoinState, kingsCoinFundingView } from '../src/game/kingsCoin';
import { GAME_VERSION } from '../src/game/updateGuard';

let pass = 0, fail = 0;
const ok = (n: string, c: boolean, d = '') => {
  c ? pass++ : fail++;
  console.log(`${c ? 'PASS' : 'FAIL'} ${n}${c ? '' : ' ' + d}`);
};
const words = (s: string) =>
  s.split(/\s+/).filter((w) => /[\p{L}\p{N}]/u.test(w)).length;

ok('version bumped', Number(GAME_VERSION.split('.')[1]) >= 1648, GAME_VERSION);
const runTests = readFileSync('scripts/run-tests.mjs', 'utf8');
ok('guard in curated list',
  runTests.includes("'tests/v31648-bare-amounts-named-test.ts'"));

const card = readFileSync('src/components/BuildingInfoCard.tsx', 'utf8');
ok('wage per worker names gold',
  // V3.2399: amounts render via formatGoldAmountAr (names ذهب
  // itself, half-silver exact) with the monthly premium named.
  card.includes('× ${formatGoldAmountAr(info.wagePerWorker)}') &&
  card.includes('= ${formatGoldAmountAr(info.monthlyWage)} شهريًا'));

const funding = kingsCoinFundingView(createKingsCoinState());
const priceLine = funding.linesAr.find((l) => l.startsWith('السعر بين')) ?? '';
ok('coin price bounds and anchor name gold',
  priceLine === 'السعر بين 8 ذهب و12 ذهب حوالين 10 ذهب.', priceLine);
ok('price line under 12 words', words(priceLine) < 12, priceLine);

let s = createFreshGameState(Date.UTC(2026, 11, 20, 12), 4242);
const bank = bankRequestSourceRepaymentView(s);
const loanLine = bank.linesAr.find((l) => l.startsWith('من ')) ?? '';
ok('loan minimum names gold', /^من \d+ ذهب لـ\d+ ذهب$/.test(loanLine), loanLine);
const trustLines = bank.linesAr.filter((l) =>
  /يرفع الثقة|تنقّص الثقة|الثقة تنقص/.test(l));
ok('trust deltas name percent',
  trustLines.length === 3 && trustLines.every((l) => /٪$/.test(l.trim()) || l.includes('٪ مرة')),
  trustLines.join(' | '));
ok('bank lines under 12 words',
  [loanLine, ...trustLines].every((l) => words(l) < 12),
  [loanLine, ...trustLines].join(' | '));

for (let i = 0; i < 60; i++) s = gameReducer(s, { type: 'TICK' } as never);
ok('60 ticks sound', Number.isFinite(s.gold) && s.population >= 0,
  `${s.gold}/${s.population}`);

console.log(`\n${pass} pass, ${fail} fail`);
if (fail > 0) process.exit(1);
