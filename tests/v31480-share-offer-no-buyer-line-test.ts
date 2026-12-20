// V3.1480 — a share offer with no eligible buyer showed only
// «لا مشترٍ مؤهل الآن» in the buyer select and a disabled
// «قبول العرض», with no reason: the player could not tell whether
// no adult partner exists in the shuf'a window, or every purse is
// simply below the declared price. Name the real blocker on the
// offer card, with the richest relevant purse against the price.
import { readFileSync } from 'node:fs';
import { createFreshGameState, gameReducer } from '../src/game/gameState';
import * as assetShares from '../src/game/assetShares';
import { GAME_VERSION } from '../src/game/updateGuard';

let pass = 0, fail = 0;
const ok = (n: string, c: boolean, d = '') => {
  c ? pass++ : fail++;
  console.log(`${c ? 'PASS' : 'FAIL'} ${n}${c ? '' : ' ' + d}`);
};
const words = (s: unknown) =>
  typeof s === 'string'
    ? s.trim().split(/\s+/).filter(Boolean).length
    : 99;

ok('version bumped', Number(GAME_VERSION.split('.')[1]) >= 1480, GAME_VERSION);
const runTests = readFileSync('scripts/run-tests.mjs', 'utf8');
ok('guard in curated list',
  runTests.includes("'tests/v31480-share-offer-no-buyer-line-test.ts'"));

const line = (assetShares as any).shareOfferNoBuyerLineAr as
  | ((input: {
      inShufa: boolean;
      priceSilver: number;
      adultCount: number;
      richestPurseSilver: number;
    }) => string | null)
  | undefined;
ok('no-buyer line helper exists', typeof line === 'function');

if (line) {
  const shufaNoPartner = line({
    inShufa: true, priceSilver: 500, adultCount: 0, richestPurseSilver: 0,
  });
  console.log('LINES', JSON.stringify({ shufaNoPartner }));
  ok('shufa with no adult partner named',
    shufaNoPartner === 'مفيش شريك بالغ غير البائع دلوقتي', String(shufaNoPartner));

  const shufaPoor = line({
    inShufa: true, priceSilver: 500, adultCount: 2, richestPurseSilver: 320,
  });
  ok('shufa purses below price named with numbers',
    shufaPoor === 'أغنى شريك 3 ذهب و20 فضة، الثمن 5 ذهب', String(shufaPoor));

  const openNoAdult = line({
    inShufa: false, priceSilver: 500, adultCount: 0, richestPurseSilver: 0,
  });
  ok('open offer with no adult named',
    openNoAdult === 'مفيش بالغ غير البائع يشتري دلوقتي', String(openNoAdult));

  const openPoor = line({
    inShufa: false, priceSilver: 500, adultCount: 3, richestPurseSilver: 499,
  });
  ok('open purses below price named with numbers',
    openPoor === 'أغنى بالغ 4 ذهب و99 فضة، الثمن 5 ذهب', String(openPoor));

  ok('eligible buyer stays silent',
    line({ inShufa: true, priceSilver: 500, adultCount: 1, richestPurseSilver: 500 }) === null &&
    line({ inShufa: false, priceSilver: 500, adultCount: 1, richestPurseSilver: 900 }) === null);

  ok('every line under 12 words',
    [shufaNoPartner, shufaPoor, openNoAdult, openPoor]
      .every((s) => words(s) < 12));
}

const panel = readFileSync('src/components/SharesPanel.tsx', 'utf8');
ok('shares panel renders no-buyer line',
  panel.includes('shareOfferNoBuyerLineAr(') &&
  panel.includes('eligibleBuyers.length === 0'));

function lcg(seed: number): () => number {
  let s = seed >>> 0;
  return () => { s = (s * 1664525 + 1013904223) >>> 0; return s / 4294967296; };
}
let sim: any = createFreshGameState(1_700_000_000_000, 4242, lcg(777));
for (let i = 0; i < 60; i++) sim = gameReducer(sim, { type: 'TICK' });
ok('60-tick simulation sound',
  sim && Number.isFinite(sim.gold) && sim.population >= 0,
  `gold=${sim?.gold} pop=${sim?.population}`);

console.log(`\n${pass} pass, ${fail} fail`);
if (fail > 0) process.exit(1);
