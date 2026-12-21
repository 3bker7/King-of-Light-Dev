// V3.1939 — the advisor inventory-authority line printed fixed
// singular counted forms («3 موضعًا», «3 دفعة», «0 حجز» on a fresh
// kingdom), while sibling counted faces use countedNounAr forms
// (V3.1689). Positions/batches/reservations now name their counted
// noun correctly. Display only; no stock or frozen-economy number
// changed.
import { readFileSync } from 'node:fs';
import { createFreshGameState, gameReducer } from '../src/game/gameState';
import {
  batchesCountAr, positionsCountAr, reservationsCountAr,
} from '../src/game/countNounAr';
import { inventoryAuthorityLineAr } from '../src/game/inventoryAuthority';
import { createSeededRng } from '../src/game/rng';
import { GAME_VERSION } from '../src/game/updateGuard';

let pass = 0, fail = 0;
const ok = (n: string, c: boolean, d = '') => {
  c ? pass++ : fail++;
  console.log(`${c ? 'PASS' : 'FAIL'} ${n}${c ? '' : ' ' + d}`);
};
const words = (line: string) => line.split(/\s+/).filter(Boolean).length;

ok('version bumped', Number(GAME_VERSION.split('.')[1]) >= 1939, GAME_VERSION);
const runTests = readFileSync('scripts/run-tests.mjs', 'utf8');
ok('guard in curated list',
  runTests.includes("'tests/v31939-inventory-authority-count-forms-test.ts'"));

const T = Date.UTC(2026, 11, 21, 12);
const fresh = createFreshGameState(T, 11, createSeededRng(11));
const line = inventoryAuthorityLineAr(fresh as never);
ok('fresh positions counted plural', line.includes('3 مواضع'), line);
ok('fresh batches counted plural', line.includes('3 دفعات'), line);
ok('fresh reservations counted singular', line.includes('0 حجز'), line);
ok('no fixed-singular leftovers',
  !line.includes('3 موضعًا') && !line.includes('3 دفعة'), line);

ok('positions forms 1/2/3/11',
  positionsCountAr(1) === '1 موضع' &&
  positionsCountAr(2) === '2 موضعان' &&
  positionsCountAr(3) === '3 مواضع' &&
  positionsCountAr(11) === '11 موضعًا');
ok('batches forms 1/2/3/11',
  batchesCountAr(1) === '1 دفعة' &&
  batchesCountAr(2) === '2 دفعتان' &&
  batchesCountAr(3) === '3 دفعات' &&
  batchesCountAr(11) === '11 دفعة');
ok('reservations forms 1/2/3/11',
  reservationsCountAr(1) === '1 حجز' &&
  reservationsCountAr(2) === '2 حجزان' &&
  reservationsCountAr(3) === '3 حجوزات' &&
  reservationsCountAr(11) === '11 حجزًا');

ok('every authority line under 12 words',
  line.split('\n').every((l) => words(l) < 12), line);

const src = readFileSync('src/game/inventoryAuthority.ts', 'utf8');
ok('no bare counted template left',
  !src.includes('${a.positions} موضعًا') &&
  !src.includes('${a.batches} دفعة') &&
  !src.includes('${a.reserved} حجز'));

// 60 ticks stay sound.
let t = fresh;
for (let i = 0; i < 60; i++) t = gameReducer(t, { type: 'TICK' } as never);
ok('60 ticks sound', Number.isFinite(t.gold) && t.population >= 0,
  `gold=${t.gold} pop=${t.population}`);

console.log(fail === 0 ? `v31939 OK ${pass}/${pass}` : `v31939 ${fail} FAILS`);
process.exit(fail === 0 ? 0 : 1);
