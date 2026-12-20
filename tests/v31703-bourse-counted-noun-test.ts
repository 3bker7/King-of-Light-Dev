// V3.1703 — bourse face printed one fixed counted form for
// every count («يكفيان 3 وحدة», «الإيصالات: 3 صفقة»,
// «مجموعها 5 وحدة») and today's bought/sold counts bare,
// while Arabic 3-10 takes the plural, 2 the dual, 1 the
// singular and 11-99 the accusative singular via the
// V3.1689 countedNounAr helper. Display only.
import { readFileSync } from 'node:fs';
import { createFreshGameState, gameReducer } from '../src/game/gameState';
import { createSeededRng } from '../src/game/rng';
import { GAME_VERSION } from '../src/game/updateGuard';
import {
  bourseBuyBatchLimitLineAr,
  boursePriceDealSourceView,
  bourseSellBatchLimitLineAr,
} from '../src/game/bourseView';
import { dealsCountAr, goodsCountAr } from '../src/game/countNounAr';

let pass = 0, fail = 0;
const ok = (n: string, c: boolean, d = '') => {
  c ? pass++ : fail++;
  console.log(`${c ? 'PASS' : 'FAIL'} ${n}${c ? '' : ' ' + d}`);
};

ok('version bumped', Number(GAME_VERSION.split('.')[1]) >= 1703, GAME_VERSION);
const runTests = readFileSync('scripts/run-tests.mjs', 'utf8');
ok('guard in curated list',
  runTests.includes("'tests/v31703-bourse-counted-noun-test.ts'"));

// New helper forms the bourse face now prints.
ok('deals forms', dealsCountAr(1) === '1 صفقة' && dealsCountAr(2) === '2 صفقتان' &&
  dealsCountAr(3) === '3 صفقات' && dealsCountAr(11) === '11 صفقة', dealsCountAr(3));
ok('goods forms', goodsCountAr(1) === '1 سلعة' && goodsCountAr(2) === '2 سلعتان' &&
  goodsCountAr(3) === '3 سلع' && goodsCountAr(11) === '11 سلعة', goodsCountAr(3));

// Behavioural: the limit lines name the real count form.
ok('buy limit 3 units plural',
  bourseBuyBatchLimitLineAr(3, 3, 9) === 'ذهبك وفضتك يكفيان 3 وحدات بس دلوقتي',
  String(bourseBuyBatchLimitLineAr(3, 3, 9)));
ok('buy limit 1 unit singular',
  bourseBuyBatchLimitLineAr(1, 1, 9) === 'ذهبك وفضتك يكفيان 1 وحدة بس دلوقتي',
  String(bourseBuyBatchLimitLineAr(1, 1, 9)));
ok('sell limit 2 units dual',
  bourseSellBatchLimitLineAr(2, 5) === 'مخزونك من السلعة دي 2 وحدتان بس دلوقتي',
  String(bourseSellBatchLimitLineAr(2, 5)));
ok('sell limit 5 units plural',
  bourseSellBatchLimitLineAr(5, 9) === 'مخزونك من السلعة دي 5 وحدات بس دلوقتي',
  String(bourseSellBatchLimitLineAr(5, 9)));

// Behavioural: the price/deal/source face with real counts.
const s = createFreshGameState(1767225600000, 11, createSeededRng(11));
const faced = {
  ...s,
  inflationIndex: 5,
  dailyBought: { ...s.dailyBought, wheat: 3 },
  dailySold: { ...s.dailySold, wheat: 2 },
  bourseReceipts: { totalDeals: 3, totalQty: 5, totalSilver: 250 },
} as typeof s;
const lines = boursePriceDealSourceView(faced).linesAr;
ok('inflation points plural', lines.includes('الغلاء دلوقتي 5 نقاط.'), lines.join(' | '));
ok('today counts named units',
  lines.includes('اليوم: اشتريت 3 وحدات · بعت 2 وحدتان.'), lines.join(' | '));
ok('receipt deals plural', lines.includes('الإيصالات: 3 صفقات.'), lines.join(' | '));
ok('receipt qty plural', lines.includes('مجموعها 5 وحدات.'), lines.join(' | '));
ok('goods line uses helper',
  lines.some((l) => /^\d+ سلعة بأسعار فضة حية\.$/.test(l)), lines[0]);

// Every touched line stays under 12 words.
for (const line of lines) {
  ok(`under 12 words: ${line.slice(0, 24)}`, line.split(/\s+/).length < 12, line);
}

// 60 ticks stay sound.
let t = s;
for (let i = 0; i < 60; i++) t = gameReducer(t, { type: 'TICK' } as never);
ok('60 ticks sound', Number.isFinite(t.gold) && t.population >= 0,
  `gold=${t.gold} pop=${t.population}`);

console.log(`\n${pass} pass, ${fail} fail`);
if (fail > 0) process.exit(1);
