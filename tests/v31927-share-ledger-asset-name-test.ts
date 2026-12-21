// V3.1927 — The share-sale gold-ledger line printed the raw cube id
// («بيع نصيب 1/2 من أصل #70 …»), a technical identifier on the
// player's face, while the Shares panel names the same asset by its
// building and place («بيت — أرض (صف 3، عمود 4)»). Name the asset
// the same way in the ledger; unknown cube stays «أرض غير معروفة»,
// never an invented place. Display only; no price or frozen-economy
// number changed.
import { readFileSync } from 'node:fs';
import { acceptShareOffer, type ShareTradingSlice } from '../src/game/assetShares';
import { createFreshGameState, gameReducer } from '../src/game/gameState';
import { GAME_VERSION } from '../src/game/updateGuard';

let pass = 0, fail = 0;
const ok = (n: string, c: boolean, d = '') => {
  c ? pass++ : fail++;
  console.log(`${c ? 'PASS' : 'FAIL'} ${n}${c ? '' : ' ' + d}`);
};
const words = (s: string) =>
  s.split(/\s+/).filter((w) => /[\p{L}\p{N}]/u.test(w)).length;

ok('version bumped', Number(GAME_VERSION.split('.')[1]) >= 1927, GAME_VERSION);
const runTests = readFileSync('scripts/run-tests.mjs', 'utf8');
ok('guard in curated list',
  runTests.includes("'tests/v31927-share-ledger-asset-name-test.ts'"));

const mkState = (withCube: boolean): ShareTradingSlice => ({
  citizens: [
    { id: 1, birthMonth: 0, wealth: 10, wageSilver: 0 },
    { id: 2, birthMonth: 0, wealth: 0, wageSilver: 0 },
  ] as never,
  cubes: (withCube
    ? [{ id: 70, row: 2, col: 3, themeId: 'house', secondThemeId: null, privateOwnerId: null }]
    : []) as never,
  assetShares: [{
    cubeId: 70,
    managerId: null,
    shares: [
      { citizenId: 1, num: 1, den: 2 },
      { citizenId: 2, num: 1, den: 2 },
    ],
  }] as never,
  shareOffers: [{
    id: 1, cubeId: 70, sellerId: 2, num: 1, den: 2,
    priceSilver: 500, createdMonth: 0,
  }] as never,
});

const bought = acceptShareOffer(mkState(true), { offerId: 1, buyerId: 1, month: 300 });
ok('trade accepted', bought.ok === true, JSON.stringify(bought));
const label = bought.ok ? (bought.ledgerItem?.labelAr ?? '') : '';
ok('ledger names building and place',
  label.includes('بيع نصيب 1/2 من بيت — أرض (صف 3، عمود 4)'), label);
ok('no raw cube id on face', !label.includes('#') && !label.includes('70'), label);
ok('price still named', label.includes('مقابل') && label.includes('(عقد فوري)'), label);
ok('each line under 12 words',
  label.split('\n').every((l) => words(l) < 12), label);

const orphan = acceptShareOffer(mkState(false), { offerId: 1, buyerId: 1, month: 300 });
const orphanLabel = orphan.ok ? (orphan.ledgerItem?.labelAr ?? '') : '';
ok('missing cube declared unknown, not invented',
  orphanLabel.includes('أرض غير معروفة') && !orphanLabel.includes('#'), orphanLabel);

const src = readFileSync('src/game/assetShares.ts', 'utf8');
ok('no raw-id label left in source', !src.includes('من أصل #'));

let g = createFreshGameState(Date.UTC(2026, 11, 21, 12), 4242);
for (let i = 0; i < 60; i++) g = gameReducer(g, { type: 'TICK' } as never);
ok('60 ticks sound', Number.isFinite(g.gold) && g.population >= 0,
  `${g.gold}/${g.population}`);

console.log(fail === 0 ? `v31927 OK ${pass}/${pass}` : `v31927 ${fail} FAILS`);
process.exit(fail === 0 ? 0 : 1);
