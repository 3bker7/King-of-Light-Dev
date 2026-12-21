// V3.1949 — shop stock lines printed each quantity bare
// («عيش: 10», «عسل: 2») with no counted noun, while the
// warehouse stock line beside it names units via unitsCountAr
// (countedNounAr family, V3.1689). Lines now name وحدة in the
// counted form. Display only; no stock or economy number moves.
import { readFileSync } from 'node:fs';
import { createFreshGameState, gameReducer } from '../src/game/gameState';
import { shopHouseView } from '../src/game/houses';
import { createSeededRng } from '../src/game/rng';
import type { Cube } from '../src/game/types';
import { GAME_VERSION } from '../src/game/updateGuard';

let pass = 0, fail = 0;
const ok = (n: string, c: boolean, d = '') => {
  c ? pass++ : fail++;
  console.log(`${c ? 'PASS' : 'FAIL'} ${n}${c ? '' : ' ' + d}`);
};

ok('version bumped', Number(GAME_VERSION.split('.')[1]) >= 1949, GAME_VERSION);
const runTests = readFileSync('scripts/run-tests.mjs', 'utf8');
ok('guard in curated list',
  runTests.includes("'tests/v31949-shop-stock-counted-noun-test.ts'"));

const cube = ({
  id: 5, owner: 'player', themeId: 'shop', secondThemeId: null,
  row: 0, col: 0, degraded: false, privateOwnerId: 7,
} as unknown) as Cube;
const view = shopHouseView({
  cube,
  stock: { bread: 1, honey: 2, dates: 3, fish: 11 },
  ownerNameAr: 'سارة',
});
ok('stock quantities name units 1/2/3/11',
  view.stockLinesAr.includes('عيش: 1 وحدة') &&
  view.stockLinesAr.includes('عسل: 2 وحدتان') &&
  view.stockLinesAr.includes('تمر: 3 وحدات') &&
  view.stockLinesAr.includes('سمك: 11 وحدة'),
  JSON.stringify(view.stockLinesAr));
ok('no bare stock quantity left',
  !view.stockLinesAr.some((line) => /: \d+$/.test(line)),
  JSON.stringify(view.stockLinesAr));
ok('every stock line under 12 words',
  view.stockLinesAr.every(
    (line) => line.split(/\s+/).filter(Boolean).length < 12),
  view.stockLinesAr.join(' | '));

const src = readFileSync('src/game/houses.ts', 'utf8');
ok('source uses unitsCountAr for shop stock',
  src.includes('nameAr ?? good}: ${unitsCountAr(qty ?? 0)}'));

// 60 ticks stay sound.
let t = createFreshGameState(Date.UTC(2026, 11, 21, 12), 11, createSeededRng(11));
for (let i = 0; i < 60; i++) t = gameReducer(t, { type: 'TICK' } as never);
ok('60 ticks sound', Number.isFinite(t.gold) && t.population >= 0,
  `gold=${t.gold} pop=${t.population}`);

console.log(fail === 0 ? `v31949 OK ${pass}/${pass}` : `v31949 ${fail} FAILS`);
process.exit(fail === 0 ? 0 : 1);
