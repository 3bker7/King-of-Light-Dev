// V3.1787 — the hosted-without-plot embassy line printed a fixed
// «سفارة» for every count («عندك 2 سفارة بلا قطعة», «عندك 3
// سفارة بلا قطعة»), while 2 takes the dual and 3-10 the plural.
// Now via the existing embassiesCountAr from the countedNounAr
// family (V3.1689). Display only, no number changed.
import { readFileSync } from 'node:fs';
import { embassyRequestFeePrivilegeView } from '../src/net/worldEmbassies';
import type { EmbassyAgreement } from '../src/net/worldTypes';
import { createFreshGameState, gameReducer } from '../src/game/gameState';
import { GAME_VERSION } from '../src/game/updateGuard';

let pass = 0, fail = 0;
const ok = (n: string, c: boolean, d = '') => {
  c ? pass++ : fail++;
  console.log(`${c ? 'PASS' : 'FAIL'} ${n}${c ? '' : ' ' + d}`);
};
const words = (s: string) =>
  s.split(/\s+/).filter((w) => /[\p{L}\p{N}]/u.test(w)).length;

ok('version bumped', Number(GAME_VERSION.split('.')[1]) >= 1787, GAME_VERSION);
const runTests = readFileSync('scripts/run-tests.mjs', 'utf8');
ok('guard in curated list',
  runTests.includes("'tests/v31787-embassy-without-plot-counted-noun-test.ts'"));

const ag = (id: string, guestUid: string): EmbassyAgreement => ({
  id, hostUid: 'me', guestUid, status: 'active',
  priceAgreed: 300, feeArrearsMonths: 0, createdMonth: 1,
  priceSettled: true, dissolveEffectiveMonth: null, rejectedMonth: null,
  hostNameAr: 'المضيفة', guestNameAr: 'الضيفة',
});
const faceFor = (n: number) => embassyRequestFeePrivilegeView({
  agreements: Array.from({ length: n }, (_, i) => ag(`a${i}`, `ally${i}`)),
  myUid: 'me', worldInflationIndex: 120, pendingPaymentGold: 0,
  embassyPlotAgreementIds: [],
}).linesAr[4];

ok('one embassy singular', faceFor(1).replace(/\s+/g,' ').includes('عندك 1 سفارة بلا قطعة'), faceFor(1));
ok('two embassies dual', faceFor(2).replace(/\s+/g,' ').includes('عندك 2 سفارتان بلا قطعة'), faceFor(2));
ok('three embassies plural', faceFor(3).replace(/\s+/g,' ').includes('عندك 3 سفارات بلا قطعة'), faceFor(3));
ok('four embassies plural', faceFor(4).replace(/\s+/g,' ').includes('عندك 4 سفارات بلا قطعة'), faceFor(4));

const src = readFileSync('src/net/worldEmbassies.ts', 'utf8');
ok('no fixed embassy face remains',
  !/\$\{hostedWithoutPlotCount\} سفارة/.test(src), 'fixed سفارة face still present');
ok('face uses embassiesCountAr',
  src.includes('embassiesCountAr(hostedWithoutPlotCount)'));

for (const n of [1, 2, 3, 4]) {
  for (const line of faceFor(n).split('\n')) {
    ok(`line under 12 words: ${line}`, words(line) < 12, line);
  }
}

let s = createFreshGameState(Date.UTC(2026, 11, 21, 12), 4242);
for (let i = 0; i < 60; i++) s = gameReducer(s, { type: 'TICK' } as never);
ok('60 ticks sound', Number.isFinite(s.gold) && s.population >= 0,
  `${s.gold}/${s.population}`);

console.log(`\n${pass} pass, ${fail} fail`);
if (fail > 0) process.exit(1);
