// V3.1663 — material-card counts printed bare with no unit:
// have/needed/missing on the picked chip (both levels), storage
// headroom, open-request quantity, ally count, central capacity,
// open-request count, and the build-refusal toast all ended in a
// naked number, while the folded details beside them name
// «وحدة» / «نوع». Name units/allies/requests everywhere.
// Display only, no economy number changed.
import { readFileSync } from 'node:fs';
import { materialRequirementsView } from '../src/game/materialRequirements';
import { createFreshGameState, gameReducer } from '../src/game/gameState';
import { createSeededRng } from '../src/game/rng';
import { GAME_VERSION } from '../src/game/updateGuard';

let pass = 0, fail = 0;
const ok = (n: string, c: boolean, d = '') => {
  c ? pass++ : fail++;
  console.log(`${c ? 'PASS' : 'FAIL'} ${n}${c ? '' : ' ' + d}`);
};
const words = (s: string) =>
  s.split(/\s+/).filter((w) => /[\p{L}\p{N}]/u.test(w)).length;

ok('version bumped', Number(GAME_VERSION.split('.')[1]) >= 1663, GAME_VERSION);
const runTests = readFileSync('scripts/run-tests.mjs', 'utf8');
ok('guard in curated list',
  runTests.includes("'tests/v31663-material-count-units-test.ts'"));

const fresh = createFreshGameState(Date.UTC(2026, 11, 20, 12), 4242);
const view2 = materialRequirementsView({
  themeId: 'bakery', level: 2,
  warehouse: { ...fresh.warehouse, wood: 0, stone: 0 },
  gold: 10, prices: fresh.prices, cubes: fresh.cubes,
  alliedCount: 2,
  materialRequests: [{
    id: 'r1', resource: 'wood', channel: 'market', quantity: 2,
    escrowSilver: 50, status: 'open',
  } as never],
});
const view1 = materialRequirementsView({
  themeId: 'bakery', level: 1,
  warehouse: { ...fresh.warehouse, wood: 0, stone: 0 },
  gold: 10, prices: fresh.prices, cubes: fresh.cubes,
});

ok('central capacity names unit (level 2)',
  view2.linesAr.includes('سعة المركزي 3000 وحدة لكل خامة.'),
  view2.linesAr.join(' | '));
ok('central capacity names unit (level 1)',
  view1.linesAr.includes('سعة المركزي 3000 وحدة لكل خامة.'),
  view1.linesAr.join(' | '));
ok('ally count named',
  view2.linesAr.some((l) => l.includes('مستني الحليف (2 حليفان)')),
  view2.linesAr.join(' | '));
ok('open request count named',
  view2.linesAr.some((l) => l.startsWith('طلبات مفتوحة 1 طلب ·')),
  view2.linesAr.join(' | '));
ok('every details line under 12 words',
  [...view1.linesAr, ...view2.linesAr].every((l) => words(l) < 12),
  [...view1.linesAr, ...view2.linesAr]
    .filter((l) => words(l) >= 12).join(' | '));

const card = readFileSync('src/components/MaterialRequirementsCard.tsx', 'utf8');
ok('level1 picked have names unit',
  card.includes('عندك {unitsCountAr(pickedEntry.have)}'));
ok('level1 picked needed/missing name unit',
  card.includes('المطلوب من المستوى 2 {unitsCountAr(pickedEntry.needed)}')
  && card.includes('الناقص ${unitsCountAr(pickedEntry.missing)}'));
ok('level2 covered have/needed name unit',
  card.includes('عندك {unitsCountAr(have)} والمطلوب {unitsCountAr(needed)}'));
ok('level2 missing names unit',
  card.includes('الناقص {unitsCountAr(missingQty)}'));
ok('storage headroom names unit',
  card.includes('مساحة {unitsCountAr(entry?.storageHeadroom ?? 0)}'));
ok('open request quantity names unit',
  card.includes('{unitsCountAr(r.quantity)} · ضمان'));
ok('ally button count named',
  card.includes('التنفيذ على الحليف (${alliesCountAr(alliedCount)})'));
ok('chip aria names unit',
  (card.match(/unitsCountAr\(needed\)\} — اختر طريقة الحصول/g) ?? []).length === 2);

ok('central capacity named on every face',
  ['src/components/BuildingInfoCard.tsx', 'src/components/HousePanels.tsx',
   'src/game/warehouseShopView.ts', 'src/game/strings.ts'].every((f) =>
    readFileSync(f, 'utf8').includes('سعة المركزي 3000 وحدة لكل خامة')));

const gs = readFileSync('src/game/gameState.ts', 'utf8');
ok('refusal toast names unit',
  gs.includes('عندك ${unitsCountAr(m.have)} والمطلوب ${unitsCountAr(m.needed)}'));

// 60-tick simulation stays sound.
let state = createFreshGameState(Date.UTC(2026, 11, 20, 12), 7,
  createSeededRng(7));
for (let i = 0; i < 60; i++) {
  state = gameReducer(state, { type: 'TICK' } as never);
}
ok('60 ticks sound',
  Number.isFinite(state.gold) && state.population > 0,
  `gold=${state.gold} pop=${state.population}`);

console.log(`\n${pass} pass, ${fail} fail`);
process.exit(fail ? 1 : 0);
