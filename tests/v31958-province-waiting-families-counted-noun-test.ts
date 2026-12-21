// V3.1958 — the provinces panel waiting-households line printed
// both counts bare: «أسر منتظرة للسكن: 2، منها 2 في المخيم»,
// while sibling counters in the same panel name their counted
// noun through the countedNounAr family (V3.1689). The line now
// names the waiting families and the camp citizens, dual
// included. Display only; the housing queue, camp capacity and
// no frozen-economy number moves.
import { readFileSync } from 'node:fs';
import { createFreshGameState, gameReducer } from '../src/game/gameState';
import { citizensCountAr, familiesCountAr } from '../src/game/countNounAr';
import { createSeededRng } from '../src/game/rng';
import { GAME_VERSION } from '../src/game/updateGuard';

let pass = 0, fail = 0;
const ok = (n: string, c: boolean, d = '') => {
  c ? pass++ : fail++;
  console.log(`${c ? 'PASS' : 'FAIL'} ${n}${c ? '' : ' ' + d}`);
};

ok('version bumped', Number(GAME_VERSION.split('.')[1]) >= 1958, GAME_VERSION);
const runTests = readFileSync('scripts/run-tests.mjs', 'utf8');
ok('guard in curated list',
  runTests.includes("'tests/v31958-province-waiting-families-counted-noun-test.ts'"));

ok('one family', familiesCountAr(1) === '1 أسرة', familiesCountAr(1));
ok('two families dual', familiesCountAr(2) === '2 أسرتان', familiesCountAr(2));
ok('three families plural', familiesCountAr(3) === '3 أسر', familiesCountAr(3));
ok('eleven families', familiesCountAr(11) === '11 أسرة', familiesCountAr(11));
ok('two camp citizens dual', citizensCountAr(2) === '2 مواطنان', citizensCountAr(2));
ok('three camp citizens plural', citizensCountAr(3) === '3 مواطنين', citizensCountAr(3));

const line = `أسر منتظرة للسكن: ${familiesCountAr(2)}، منها ${citizensCountAr(2)} في المخيم`;
ok('waiting line under 12 words',
  line.split(/\s+/).filter(Boolean).length < 12, line);

const src = readFileSync('src/components/ProvincePanel.tsx', 'utf8');
ok('source names waiting families', src.includes('familiesCountAr(prov.waitingHouseholds)'));
ok('source names camp citizens',
  src.includes('citizensCountAr(state.camp?.residentIds.length ?? 0)'));
ok('no bare waiting count left',
  !src.includes('أسر منتظرة للسكن: {prov.waitingHouseholds}'));

// 60 ticks stay sound.
let t = createFreshGameState(Date.UTC(2026, 11, 21, 12), 11, createSeededRng(11));
for (let i = 0; i < 60; i++) t = gameReducer(t, { type: 'TICK' } as never);
ok('60 ticks sound', Number.isFinite(t.gold) && t.population >= 0,
  `gold=${t.gold} pop=${t.population}`);

console.log(fail === 0 ? `v31958 OK ${pass}/${pass}` : `v31958 ${fail} FAILS`);
process.exit(fail === 0 ? 0 : 1);
