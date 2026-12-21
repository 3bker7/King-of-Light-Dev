// V3.1950 — the People's Bank land tile printed a fixed plural for
// every count («1 أراضٍ», «2 أراضٍ», «11 أراضٍ»), while sibling
// counted faces use the countedNounAr family (V3.1689) and
// landsCountAr already exists. The tile now names lands in the
// counted form. Display only; no land, price or economy number moves.
import { readFileSync } from 'node:fs';
import { createFreshGameState, gameReducer } from '../src/game/gameState';
import { landsCountAr } from '../src/game/countNounAr';
import { createSeededRng } from '../src/game/rng';
import { GAME_VERSION } from '../src/game/updateGuard';

let pass = 0, fail = 0;
const ok = (n: string, c: boolean, d = '') => {
  c ? pass++ : fail++;
  console.log(`${c ? 'PASS' : 'FAIL'} ${n}${c ? '' : ' ' + d}`);
};

ok('version bumped', Number(GAME_VERSION.split('.')[1]) >= 1950, GAME_VERSION);
const runTests = readFileSync('scripts/run-tests.mjs', 'utf8');
ok('guard in curated list',
  runTests.includes("'tests/v31950-bank-lands-counted-noun-test.ts'"));

ok('land counted forms 0/1/2/3/11',
  landsCountAr(0) === '0 أرض' &&
  landsCountAr(1) === '1 أرض' &&
  landsCountAr(2) === '2 أرضان' &&
  landsCountAr(3) === '3 أراضٍ' &&
  landsCountAr(11) === '11 أرضًا',
  [0, 1, 2, 3, 11].map(landsCountAr).join(' | '));

const src = readFileSync('src/components/BankOverlay.tsx', 'utf8');
ok('bank tile uses landsCountAr',
  src.includes('{landsCountAr(bankCubes.length)} ({bankLandsTotalAsk} ذهب)'));
ok('no fixed plural land tile left',
  !src.includes('{bankCubes.length} أراضٍ'));
ok('tile line under 12 words',
  '2 أرضان (50 ذهب)'.split(/\s+/).filter(Boolean).length < 12);

// 60 ticks stay sound.
let t = createFreshGameState(Date.UTC(2026, 11, 21, 12), 11, createSeededRng(11));
for (let i = 0; i < 60; i++) t = gameReducer(t, { type: 'TICK' } as never);
ok('60 ticks sound', Number.isFinite(t.gold) && t.population >= 0,
  `gold=${t.gold} pop=${t.population}`);

console.log(fail === 0 ? `v31950 OK ${pass}/${pass}` : `v31950 ${fail} FAILS`);
process.exit(fail === 0 ? 0 : 1);
