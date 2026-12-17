// V3.587: land search read only the first slot — a building, sea
// or forest in a cube's second slot was declared «أرضك الفاضية»,
// while the land panel (V3.586) already reads both slots.
import { GAME_VERSION } from '../src/game/updateGuard';
import { searchEverything } from '../src/game/globalSearch';
let fails = 0;
const ok = (n: string, c: boolean, d = '') => { if (!c) { fails++; console.log('FAIL', n, d); } };
ok('version >=V3.587', parseFloat(GAME_VERSION.slice(1)) >= 3.587, GAME_VERSION);

function hint(themeId: string | null, secondThemeId: string | null) {
  const r = searchEverything('أرض', 12, {
    cubes: [{ id: 7, row: 8, col: 8, owner: 'player', themeId, secondThemeId }],
  }).find((x) => x.kind === 'land');
  return r?.hintAr ?? '';
}

ok('second-slot building not empty', hint(null, 'bakery') === 'أرضك — عليها مبنى', hint(null, 'bakery'));
ok('second-slot sea not empty', hint(null, 'sea') !== 'أرضك الفاضية', hint(null, 'sea'));
ok('second-slot forest not empty', hint(null, 'forest') !== 'أرضك الفاضية', hint(null, 'forest'));
// Controls: first slot and truly empty unchanged.
ok('first-slot building still named', hint('bakery', null) === 'أرضك — عليها مبنى', hint('bakery', null));
ok('empty land still empty', hint(null, null) === 'أرضك الفاضية', hint(null, null));

console.log(fails ? `${fails} FAIL` : 'v3587 ok');
process.exit(fails ? 1 : 0);
