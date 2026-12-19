// V3.816 — shop/grand-market building cards tell the shelf truth.
// posGoods has sold bread from the shop shelf since V3.76, but the
// card omitted bread and still called the seven shelf foods «الخمسة».
// Adding bread to the old joined line would reach 12 words, breaking
// احمد's 2026-12-17 under-12-words law, so each good gets its own line.
import { readFileSync } from 'node:fs';
import {
  buildingSellsLinesAr,
  getBuildingInfo,
} from '../src/game/buildingInfo';
import { SHELF_FOOD_KEYS, posGoods } from '../src/game/foodChannel';
import { GAME_VERSION } from '../src/game/updateGuard';

let pass = 0, fail = 0;
const check = (name: string, cond: boolean, detail = '') => {
  cond ? (pass++, console.log(`PASS  ${name}`)) : (fail++, console.log(`FAIL  ${name} ${detail}`));
};
const words = (s: string) =>
  s.split(/\s+/).filter((w) => /[\p{L}\p{N}]/u.test(w)).length;

for (const id of ['shop', 'grand_market'] as const) {
  const info = getBuildingInfo(id)!;
  const actual = posGoods({
    cubeId: 1, slot: 0, themeId: id, ownerId: null, storeKey: '1:0',
  });
  check(`${id}: card sells exactly the real shelf goods`,
    JSON.stringify(info.sells) === JSON.stringify(actual),
    `card=${JSON.stringify(info.sells)} shelf=${JSON.stringify(actual)}`);
  check(`${id}: card includes bread`, (info.sells ?? []).includes('bread'));
  check(`${id}: difference no longer says five foods`,
    !(info.difference ?? '').includes('الخمسة'), info.difference ?? '');
}

const shop = getBuildingInfo('shop')!;
const lines = buildingSellsLinesAr(shop.sells ?? []);
check('sells heading is its own short line',
  lines[0] === 'يبيع للمواطنين ببائع شغال بس:' && words(lines[0]) < 12, lines.join(' | '));
check('every sold good is its own line',
  lines.length === (shop.sells?.length ?? 0) + 1, lines.join(' | '));
check('bread is named on its own line', lines.includes('الخبز'), lines.join(' | '));
check('every sells line under 12 words',
  lines.every((l) => words(l) < 12), lines.join(' | '));
check('all seven shelf foods still named',
  SHELF_FOOD_KEYS.length === 7 && lines.length === 9, lines.join(' | '));

const bakeryLines = buildingSellsLinesAr(getBuildingInfo('bakery')!.sells ?? []);
check('bakery sells bread only, short lines',
  bakeryLines.join('|') === 'يبيع للمواطنين ببائع شغال بس:|الخبز', bakeryLines.join(' | '));
const clothingLines = buildingSellsLinesAr(
  getBuildingInfo('clothing_shop')!.sells ?? []);
check('clothing shop goods each own line',
  clothingLines.length === 3 &&
    clothingLines.every((l) => words(l) < 12),
  clothingLines.join(' | '));
check('empty sells invents nothing',
  buildingSellsLinesAr([]).length === 0);

const card = readFileSync(
  new URL('../src/components/BuildingInfoCard.tsx', import.meta.url), 'utf8');
check('card no longer joins sold goods into one line',
  !card.includes("info.sells.map((r) => resourceName(r)).join('، ')"));
check('card renders sells lines separately',
  card.includes('buildingSellsLinesAr'));

check('version is V3.816', GAME_VERSION === 'V3.816', GAME_VERSION);

console.log(`\n==== V3.816 BUILDING CARD SHOP SELLS BREAD LINES: ${pass} passed, ${fail} failed ====`);
if (fail) process.exit(1);
