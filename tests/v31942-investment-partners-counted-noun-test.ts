// V3.1942 — the rich-musharaka contract card printed its partner
// count bare («الشركاء 6:»), while the sibling contract-age line
// names its months via the countedNounAr family (V3.1689). The
// partner count now names its partners via partnersCountAr.
// Display only; no contract, share, or frozen-economy number changed.
import { readFileSync } from 'node:fs';
import { citizenInvestmentFinancingProjectContractView } from '../src/game/citizenInvestmentView';
import { partnersCountAr } from '../src/game/countNounAr';
import { createFreshGameState, gameReducer } from '../src/game/gameState';
import { createSeededRng } from '../src/game/rng';
import { GAME_VERSION } from '../src/game/updateGuard';
import type { GameState } from '../src/game/types';

let pass = 0, fail = 0;
const ok = (n: string, c: boolean, d = '') => {
  c ? pass++ : fail++;
  console.log(`${c ? 'PASS' : 'FAIL'} ${n}${c ? '' : ' ' + d}`);
};
const words = (s: string) =>
  s.split(/\s+/).filter((w) => /[\p{L}\p{N}]/u.test(w)).length;

ok('version bumped', Number(GAME_VERSION.split('.')[1]) >= 1942, GAME_VERSION);
const runTests = readFileSync('scripts/run-tests.mjs', 'utf8');
ok('guard in curated list',
  runTests.includes("'tests/v31942-investment-partners-counted-noun-test.ts'"));

const s: any = createFreshGameState(3);
const names = [
  'سامي المغربي', 'نور الخباز', 'فارس الخطيب',
  'بدر الملاح', 'ليلى السيناوي', 'عمر النوبي',
];
const citizens = s.citizens.map((c: any, i: number) =>
  i >= 1 && i <= 6 ? { ...c, name: names[i - 1] } : c);
const contractWith = (count: number) => ({
  id: 'contract-v31942',
  kind: 'rich_musharaka',
  founderId: citizens[0].id,
  partnerCitizenId: citizens[1].id,
  partners: citizens.slice(1, 1 + count).map((c: any) => ({
    citizenId: c.id, amountGold: 10,
  })),
  cubeId: 0,
  amountGold: 60,
  marginGold: 0,
  sharePct: 20,
  startMonth: s.totalMonths,
  paidGold: 0,
  outstandingGold: 60,
  deferredMonths: 0,
  status: 'active',
});
const rowFor = (count: number) =>
  citizenInvestmentFinancingProjectContractView({
    ...s, citizens, landRequests: [],
    investmentContracts: [contractWith(count)],
  } as GameState).contracts[0];

const six = rowFor(6);
ok('six partners named few-form',
  six.linesAr.includes('عدد الشركاء: 6 شركاء'), six.linesAr.join(' | '));
ok('no bare partner count left',
  !six.linesAr.some((l) => /^الشركاء \d+:$/.test(l)), six.linesAr.join(' | '));
ok('all six partner names preserved',
  JSON.stringify(six.partnerNamesAr) === JSON.stringify(names),
  JSON.stringify(six.partnerNamesAr));

const two = rowFor(2);
ok('two partners named dual',
  two.linesAr.includes('عدد الشركاء: 2 شريكان'), two.linesAr.join(' | '));

ok('partner forms 1/2/3/11',
  partnersCountAr(1) === '1 شريك' && partnersCountAr(2) === '2 شريكان' &&
  partnersCountAr(3) === '3 شركاء' && partnersCountAr(11) === '11 شريكًا');

const src = readFileSync('src/game/citizenInvestmentView.ts', 'utf8');
ok('no bare partner-count template left',
  !src.includes('الشركاء ${partnerNamesAr.length}:'));
ok('face uses partnersCountAr',
  src.includes('partnersCountAr(partnerNamesAr.length)'));

for (const line of [...six.linesAr, ...two.linesAr]) {
  ok(`line under 12 words: ${line}`, words(line) < 12, line);
}

// 60 ticks stay sound.
let t = createFreshGameState(Date.UTC(2026, 11, 21, 12), 11, createSeededRng(11));
for (let i = 0; i < 60; i++) t = gameReducer(t, { type: 'TICK' } as never);
ok('60 ticks sound', Number.isFinite(t.gold) && t.population >= 0,
  `gold=${t.gold} pop=${t.population}`);

console.log(fail === 0 ? `v31942 OK ${pass}/${pass}` : `v31942 ${fail} FAILS`);
process.exit(fail === 0 ? 0 : 1);
