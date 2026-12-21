// V3.1975 — the citizens-registry empty line printed the whole
// people bare («لا مواطن يطابق البحث/الفلتر — الشعب كله 73»)
// with no counted noun, while sibling counters in the same
// overlay name theirs through countedNounAr (V3.1689) and
// citizensCountAr is already imported there. Now the total
// names its citizens («73 مواطنًا»). Display only; no registry
// filter or frozen-economy number moves.
import { readFileSync } from 'node:fs';
import { createFreshGameState, gameReducer } from '../src/game/gameState';
import { peopleHouseView } from '../src/game/houses';
import { citizensCountAr } from '../src/game/countNounAr';
import { GAME_VERSION } from '../src/game/updateGuard';

let pass = 0, fail = 0;
const ok = (n: string, c: boolean, d = '') => {
  c ? pass++ : fail++;
  console.log(`${c ? 'PASS' : 'FAIL'} ${n}${c ? '' : ' ' + d}`);
};

ok('version bumped', Number(GAME_VERSION.split('.')[1]) >= 1975, GAME_VERSION);
const runTests = readFileSync('scripts/run-tests.mjs', 'utf8');
ok('guard in curated list',
  runTests.includes("'tests/v31975-people-house-total-citizens-count-test.ts'"));

const fresh: any = createFreshGameState(1_700_000_000_000, 4242);
const view = peopleHouseView(fresh.citizens, fresh.cubes, {
  query: 'اسم-لا-يوجد-أبدًا', filter: 'all', page: 0, pageSize: 20,
  totalMonths: fresh.totalMonths ?? 0,
});
ok('empty search keeps real total', view.rows.length === 0 && view.total === fresh.citizens.length && view.total > 0,
  `rows=${view.rows.length} total=${view.total} citizens=${fresh.citizens.length}`);
ok('helper forms 1/2/3/11/73',
  citizensCountAr(1) === '1 مواطن' && citizensCountAr(2) === '2 مواطنان'
  && citizensCountAr(3) === '3 مواطنين' && citizensCountAr(11) === '11 مواطنًا'
  && citizensCountAr(73) === '73 مواطنًا',
  [1, 2, 3, 11, 73].map(citizensCountAr).join(' | '));
const line = `لا مواطن يطابق البحث/الفلتر — الشعب كله ${citizensCountAr(view.total)}`;
ok('line under 12 words', line.split(/\s+/).filter(Boolean).length < 12, line);

const src = readFileSync('src/components/PalaceOfficesOverlay.tsx', 'utf8');
ok('source names total citizens',
  src.includes('الشعب كله {citizensCountAr(peopleHouse.total)}'));
ok('no bare total left',
  !src.includes('الشعب كله {peopleHouse.total}'));

let sim: any = fresh;
for (let i = 0; i < 60; i++) sim = gameReducer(sim, { type: 'TICK' });
ok('60 ticks sound', Number.isFinite(sim.gold) && sim.population >= 0,
  `gold=${sim.gold} pop=${sim.population}`);

console.log(fail === 0 ? `v31975 OK ${pass}/${pass}` : `v31975 ${fail} FAILS`);
process.exit(fail === 0 ? 0 : 1);
