// V3.1718 — material card/details counts printed one fixed
// counted form for every type/unit/ally/request count
// («2 نوع», «4 وحدة», «3 حليف», «3 طلب»), while the counted
// noun 3-10 takes the plural, 2 the dual and 11-99 the
// accusative singular. Now via countedNounAr («2 نوعان»,
// «4 وحدات», «3 حلفاء», «3 طلبات»). Display only.
import { readFileSync } from 'node:fs';
import { typesCountAr, unitsCountAr } from '../src/game/countNounAr';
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

ok('version bumped', Number(GAME_VERSION.split('.')[1]) >= 1718, GAME_VERSION);
const runTests = readFileSync('scripts/run-tests.mjs', 'utf8');
ok('guard in curated list',
  runTests.includes("'tests/v31718-material-counted-noun-test.ts'"));

ok('types 1/2/3/11',
  typesCountAr(1) === '1 نوع' && typesCountAr(2) === '2 نوعان'
  && typesCountAr(3) === '3 أنواع' && typesCountAr(11) === '11 نوعًا');
ok('units 2/4/11',
  unitsCountAr(2) === '2 وحدتان' && unitsCountAr(4) === '4 وحدات'
  && unitsCountAr(11) === '11 وحدة');

const fresh = createFreshGameState(Date.UTC(2026, 11, 20, 12), 4242);
const req = (id: string) => ({
  id, resource: 'wood', channel: 'market', quantity: 2,
  escrowSilver: 50, status: 'open',
} as never);
const view2 = materialRequirementsView({
  themeId: 'bakery', level: 2,
  warehouse: { ...fresh.warehouse, wood: 0, stone: 0 },
  gold: 10, prices: fresh.prices, cubes: fresh.cubes,
  alliedCount: 3,
  materialRequests: [req('r1'), req('r2'), req('r3')],
});
const view1 = materialRequirementsView({
  themeId: 'bakery', level: 1,
  warehouse: { ...fresh.warehouse, wood: 0, stone: 0 },
  gold: 10, prices: fresh.prices, cubes: fresh.cubes,
});

ok('required types dual',
  view2.linesAr.some((l) => l.includes(': 2 نوعان خامة.')),
  view2.linesAr.join(' | '));
ok('missing types/units counted (level 2)',
  view2.linesAr.some((l) => l.includes('الناقص 2 نوعان · 4 وحدات.')),
  view2.linesAr.join(' | '));
ok('missing types/units counted (level 1)',
  view1.linesAr.some((l) => l.includes('الناقص 2 نوعان · 4 وحدات.'))
  && view1.linesAr.some((l) => l.includes('من 2 نوعان.')),
  view1.linesAr.join(' | '));
ok('ally count plural',
  view2.linesAr.some((l) => l.includes('مستني الحليف (3 حلفاء)')),
  view2.linesAr.join(' | '));
ok('open requests plural',
  view2.linesAr.some((l) => l.startsWith('طلبات مفتوحة 3 طلبات ·')),
  view2.linesAr.join(' | '));
ok('every details line under 12 words',
  [...view1.linesAr, ...view2.linesAr].every((l) => words(l) < 12));

const card = readFileSync('src/components/MaterialRequirementsCard.tsx', 'utf8');
ok('card uses counted helpers',
  card.includes('unitsCountAr(pickedEntry.have)')
  && card.includes('unitsCountAr(pickedEntry.needed)')
  && card.includes('unitsCountAr(pickedEntry.missing)')
  && card.includes('unitsCountAr(have)')
  && card.includes('unitsCountAr(needed)')
  && card.includes('unitsCountAr(missingQty)')
  && card.includes('unitsCountAr(entry?.storageHeadroom ?? 0)')
  && card.includes('unitsCountAr(r.quantity)')
  && card.includes('alliesCountAr(alliedCount)'));
ok('no raw unit/ally forms on card',
  !card.includes('{pickedEntry.have} وحدة')
  && !card.includes('{have} وحدة')
  && !card.includes('{missingQty} وحدة')
  && !card.includes('{r.quantity} وحدة')
  && !card.includes('(${alliedCount} حليف)'));
const logic = readFileSync('src/game/materialRequirements.ts', 'utf8');
ok('no raw type/unit/ally/request forms in details',
  !logic.includes('${missingUnits} وحدة')
  && !logic.includes('${missingEntries.length} نوع')
  && !logic.includes('(${alliedCount} حليف)')
  && !logic.includes('${openCount} طلب'));

const gs = readFileSync('src/game/gameState.ts', 'utf8');
ok('refusal toast counted units',
  gs.includes('عندك ${unitsCountAr(m.have)} والمطلوب ${unitsCountAr(m.needed)}')
  && !gs.includes('${m.have} وحدة من ${m.needed} وحدة'));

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
