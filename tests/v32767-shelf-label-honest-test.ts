// V3.2767 — shelf food label honest (dev only).
// Food/water sim 2026-12-26: satisfaction panel «رف المحل
// 270 وحدة أكل» while the shop card said no food on its
// shelf — staffedShelfFood sums shop + grand market +
// bakery shelves, so bakery bread read as shop shelf.
// Face now «رفوف البيع» (all staffed selling shelves);
// the reachable-food law itself unchanged. Public V0.08
// untouched; Ahmed device proof owed.
import { readFileSync } from 'node:fs';
import { GAME_VERSION } from '../src/game/updateGuard';

let pass = 0, fail = 0;
const ok = (n: string, c: boolean, d = '') => {
  c ? pass++ : fail++;
  console.log(`${c ? 'PASS' : 'FAIL'} ${n}${c ? '' : ' ' + d}`);
};

ok('version at least V3.2767',
  Number(GAME_VERSION.replace('V3.', '')) >= 2767, GAME_VERSION);
ok('guard in curated list',
  readFileSync('scripts/run-tests.mjs', 'utf8')
    .includes("'tests/v32767-shelf-label-honest-test.ts'"));

const needs = readFileSync('src/game/needs.ts', 'utf8');
ok('shelf sum still covers shop market bakery',
  needs.includes("themeId !== 'shop' && themeId !== 'grand_market'"));
ok('no shop-shelf label for the summed shelves',
  !needs.includes('ورف المحل ${unitsOrFractionCountAr(shelfFood)}'));
ok('honest selling-shelves label present',
  (needs.match(/رفوف البيع/g) ?? []).length >= 3,
  String((needs.match(/رفوف البيع/g) ?? []).length));

console.log(`\n${pass} pass, ${fail} FAIL`);
if (fail > 0) process.exit(1);
