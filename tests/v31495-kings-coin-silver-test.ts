// V3.1495 — King's Coin amounts are exact silver (price/reserve
// 1125 silver = 11 gold and 25 silver), but the coin card printed
// bare decimal gold and even rounded the reserve to one decimal
// («11.3 ذهب»), and the build coin note printed «11.25 ذهب».
// Name gold and silver; no logic/number change.
import { readFileSync } from 'node:fs';
import { createFreshGameState, gameReducer } from '../src/game/gameState';
import {
  createKingsCoinState, kingsCoinLines, spendCoins,
} from '../src/game/kingsCoin';
import { formatSilverAr } from '../src/game/silver';
import { GAME_VERSION } from '../src/game/updateGuard';

let pass = 0, fail = 0;
const ok = (n: string, c: boolean, d = '') => {
  c ? pass++ : fail++;
  console.log(`${c ? 'PASS' : 'FAIL'} ${n}${c ? '' : ' ' + d}`);
};
const words = (s: string) => s.trim().split(/\s+/).filter(Boolean).length;

ok('version bumped', Number(GAME_VERSION.split('.')[1]) >= 1495, GAME_VERSION);
const runTests = readFileSync('scripts/run-tests.mjs', 'utf8');
ok('guard in curated list',
  runTests.includes("'tests/v31495-kings-coin-silver-test.ts'"));

const coin = {
  ...createKingsCoinState(),
  unlocked: true,
  coinCents: 100,
  priceSilver: 1125,
  reserveSilver: 1125,
  salaryFundSilver: 25,
  missionFundSilver: 1125,
  milestoneSilver: 25,
};
const lines = kingsCoinLines(coin, 1_700_000_000_000);
const byLabel = (part: string) =>
  lines.find((l) => l.labelAr.includes(part))?.valueAr ?? '';
ok('price names gold and silver',
  byLabel('سعر اليوم').includes('11 ذهب و25 فضة')
  && !byLabel('سعر اليوم').includes('11.25'), byLabel('سعر اليوم'));
ok('reserve names gold and silver, not rounded decimal',
  byLabel('احتياطي التغطية') === '11 ذهب و25 فضة',
  byLabel('احتياطي التغطية'));
ok('salary fund under one gold still shows',
  byLabel('صندوق الراتب') === '25 فضة', byLabel('صندوق الراتب'));
ok('mission fund and milestone name silver',
  byLabel('صندوق المهام').includes('11 ذهب و25 فضة')
  && byLabel('صندوق المهام').includes('25 فضة')
  && !byLabel('صندوق المهام').includes('11.3'),
  byLabel('صندوق المهام'));
ok('coin lines under 12 words',
  lines.every((l) => l.valueAr.split('\n').every((s) => words(s) < 12)),
  JSON.stringify(lines));

const spend = spendCoins(coin, 'construction', 10000);
ok('reserve really pays exact silver',
  spend.goldOutSilver === 1125, String(spend.goldOutSilver));
ok('paid amount names gold and silver',
  formatSilverAr(spend.goldOutSilver) === '11 ذهب و25 فضة');
ok('coin note line under 12 words',
  words(`دُفع 1.00 من عملات الملك (${formatSilverAr(1125)} من الاحتياطي)`) < 12);

const gameState = readFileSync('src/game/gameState.ts', 'utf8');
ok('both coin notes name silver, not decimal gold',
  (gameState.match(/formatSilverAr\(spend\.goldOutSilver\)/g) ?? []).length === 2
  && !gameState.includes('(spend.goldOutSilver / 100).toFixed(2)'));

function lcg(seed: number): () => number {
  let x = seed >>> 0;
  return () => { x = (x * 1664525 + 1013904223) >>> 0; return x / 4294967296; };
}
let sim: any = createFreshGameState(1_700_000_000_000, 4242, lcg(777));
for (let i = 0; i < 60; i++) sim = gameReducer(sim, { type: 'TICK' });
ok('60-tick simulation sound',
  sim && Number.isFinite(sim.gold) && sim.population >= 0,
  `gold=${sim?.gold} pop=${sim?.population}`);

console.log(`\n${pass} pass, ${fail} fail`);
if (fail > 0) process.exit(1);
