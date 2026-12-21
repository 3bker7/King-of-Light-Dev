// V3.1952 — the police tab header printed both counters bare
// («حرس القصر: 2 · القيود: 3»), while sibling counters in the same
// overlay name their counted noun through the countedNounAr family
// (V3.1689) and recordsCountAr was already imported there. Both
// counters now name guards/records in the counted form. Display
// only; no guard, record, or frozen-economy number moves.
import { readFileSync } from 'node:fs';
import { createFreshGameState, gameReducer } from '../src/game/gameState';
import { guardsCountAr, recordsCountAr } from '../src/game/countNounAr';
import { createSeededRng } from '../src/game/rng';
import { GAME_VERSION } from '../src/game/updateGuard';

let pass = 0, fail = 0;
const ok = (n: string, c: boolean, d = '') => {
  c ? pass++ : fail++;
  console.log(`${c ? 'PASS' : 'FAIL'} ${n}${c ? '' : ' ' + d}`);
};

ok('version bumped', Number(GAME_VERSION.split('.')[1]) >= 1952, GAME_VERSION);
const runTests = readFileSync('scripts/run-tests.mjs', 'utf8');
ok('guard in curated list',
  runTests.includes("'tests/v31952-police-guards-records-counted-noun-test.ts'"));

ok('guards zero named', guardsCountAr(0) === '0 حارس', guardsCountAr(0));
ok('guards one singular', guardsCountAr(1) === '1 حارس', guardsCountAr(1));
ok('guards two dual', guardsCountAr(2) === '2 حارسان', guardsCountAr(2));
ok('guards three plural', guardsCountAr(3) === '3 حراس', guardsCountAr(3));
ok('guards eleven accusative', guardsCountAr(11) === '11 حارسًا', guardsCountAr(11));
ok('records two dual', recordsCountAr(2) === '2 قيدان', recordsCountAr(2));
ok('records three plural', recordsCountAr(3) === '3 قيود', recordsCountAr(3));

const src = readFileSync('src/components/PalaceOfficesOverlay.tsx', 'utf8');
ok('no bare guard count left',
  !src.includes('حرس القصر: {countWorkingPalaceGuards(state.cubes, citizens, totalMonths)}'));
ok('no bare record count left',
  !src.includes('القيود: {policeRecords.length}'));
ok('header names both counted',
  src.includes('guardsCountAr(countWorkingPalaceGuards(state.cubes, citizens, totalMonths))')
  && src.includes('recordsCountAr(policeRecords.length)'));
ok('header line under 12 words',
  `حرس القصر: ${guardsCountAr(2)} · القيود: ${recordsCountAr(3)}`
    .split(/\s+/).filter(Boolean).length < 12);

// 60 ticks stay sound.
let t = createFreshGameState(Date.UTC(2026, 11, 21, 12), 11, createSeededRng(11));
for (let i = 0; i < 60; i++) t = gameReducer(t, { type: 'TICK' } as never);
ok('60 ticks sound', Number.isFinite(t.gold) && t.population >= 0,
  `gold=${t.gold} pop=${t.population}`);

console.log(fail === 0 ? `v31952 OK ${pass}/${pass}` : `v31952 ${fail} FAILS`);
process.exit(fail === 0 ? 0 : 1);
