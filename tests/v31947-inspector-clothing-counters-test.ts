// V3.1947 — Inspector clothing-shop panel printed six bare
// counters («ملابس في المحل: 2», «أحذية في المحل: 3»,
// «اتباع في المملكة كلها: 11») with no counted noun, while
// counted faces beside it follow countedNounAr (V3.1689).
// Clothes counters now name لبس/ملابس and shoe counters name
// حذاء/أحذية in the counted form. Display only.
import { readFileSync } from 'node:fs';
import { createFreshGameState, gameReducer } from '../src/game/gameState';
import { clothesCountAr, shoesCountAr } from '../src/game/countNounAr';
import { createSeededRng } from '../src/game/rng';
import { GAME_VERSION } from '../src/game/updateGuard';

let pass = 0, fail = 0;
const ok = (n: string, c: boolean, d = '') => {
  c ? pass++ : fail++;
  console.log(`${c ? 'PASS' : 'FAIL'} ${n}${c ? '' : ' ' + d}`);
};

ok('version bumped', Number(GAME_VERSION.split('.')[1]) >= 1947, GAME_VERSION);
const runTests = readFileSync('scripts/run-tests.mjs', 'utf8');
ok('guard in curated list',
  runTests.includes("'tests/v31947-inspector-clothing-counters-test.ts'"));

const src = readFileSync('src/components/Inspector.tsx', 'utf8');
ok('clothes shelf counted',
  src.includes('ملابس في المحل: {clothesCountAr(clothingShopStatus.store.clothes)}'));
ok('clothes inbound counted',
  src.includes('ملابس في الطريق: {clothesCountAr(clothingShopStatus.inbound.clothes)}'));
ok('clothes sold counted',
  src.includes('اتباع في المملكة كلها: {clothesCountAr(clothingShopStatus.soldToCitizens)}'));
ok('shoes shelf counted',
  src.includes('أحذية في المحل: {shoesCountAr(clothingShopStatus.store.shoes)}'));
ok('shoes inbound counted',
  src.includes('أحذية في الطريق: {shoesCountAr(clothingShopStatus.inbound.shoes)}'));
ok('shoes sold counted',
  src.includes('اتباع في المملكة كلها: {shoesCountAr(clothingShopStatus.shoesSoldToCitizens)}'));
ok('no bare clothing counter left',
  !src.includes('في المحل: {clothingShopStatus.store.') &&
  !src.includes('في الطريق: {clothingShopStatus.inbound.') &&
  !src.includes('كلها: {clothingShopStatus.soldToCitizens}') &&
  !src.includes('كلها: {clothingShopStatus.shoesSoldToCitizens}'));

ok('clothes forms 0/1/2/3/11',
  clothesCountAr(0) === '0 لبس' &&
  clothesCountAr(1) === '1 لبس' &&
  clothesCountAr(2) === '2 لبسان' &&
  clothesCountAr(3) === '3 ملابس' &&
  clothesCountAr(11) === '11 لبسًا',
  [0, 1, 2, 3, 11].map(clothesCountAr).join(' / '));
ok('shoe forms 0/1/2/3/11',
  shoesCountAr(0) === '0 حذاء' &&
  shoesCountAr(1) === '1 حذاء' &&
  shoesCountAr(2) === '2 حذاءان' &&
  shoesCountAr(3) === '3 أحذية' &&
  shoesCountAr(11) === '11 حذاءً',
  [0, 1, 2, 3, 11].map(shoesCountAr).join(' / '));

// 60 ticks stay sound.
let t = createFreshGameState(Date.UTC(2026, 11, 21, 12), 11, createSeededRng(11));
for (let i = 0; i < 60; i++) t = gameReducer(t, { type: 'TICK' } as never);
ok('60 ticks sound', Number.isFinite(t.gold) && t.population >= 0,
  `gold=${t.gold} pop=${t.population}`);

console.log(fail === 0 ? `v31947 OK ${pass}/${pass}` : `v31947 ${fail} FAILS`);
process.exit(fail === 0 ? 0 : 1);
