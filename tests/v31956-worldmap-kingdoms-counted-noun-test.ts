// V3.1956 — the world-map header printed a fixed singular for
// every nearest-kingdom count and a bare cap: «أقرب 2 مملكة أخرى
// (بحد أقصى 200)». Both counts now name their counted noun
// through the countedNounAr family (V3.1689), dual included
// («2 مملكتان أخريان», «200 مملكة أخرى»). Display only; the
// 200 selection cap and no frozen-economy number moves.
import { readFileSync } from 'node:fs';
import { createFreshGameState, gameReducer } from '../src/game/gameState';
import { otherKingdomsCountAr } from '../src/game/countNounAr';
import { createSeededRng } from '../src/game/rng';
import { GAME_VERSION } from '../src/game/updateGuard';

let pass = 0, fail = 0;
const ok = (n: string, c: boolean, d = '') => {
  c ? pass++ : fail++;
  console.log(`${c ? 'PASS' : 'FAIL'} ${n}${c ? '' : ' ' + d}`);
};

ok('version bumped', Number(GAME_VERSION.split('.')[1]) >= 1956, GAME_VERSION);
const runTests = readFileSync('scripts/run-tests.mjs', 'utf8');
ok('guard in curated list',
  runTests.includes("'tests/v31956-worldmap-kingdoms-counted-noun-test.ts'"));

ok('zero other kingdoms', otherKingdomsCountAr(0) === '0 مملكة أخرى',
  otherKingdomsCountAr(0));
ok('one other kingdom', otherKingdomsCountAr(1) === '1 مملكة أخرى',
  otherKingdomsCountAr(1));
ok('two other kingdoms dual', otherKingdomsCountAr(2) === '2 مملكتان أخريان',
  otherKingdomsCountAr(2));
ok('three other kingdoms plural', otherKingdomsCountAr(3) === '3 ممالك أخرى',
  otherKingdomsCountAr(3));
ok('eleven other kingdoms', otherKingdomsCountAr(11) === '11 مملكة أخرى',
  otherKingdomsCountAr(11));
ok('cap other kingdoms', otherKingdomsCountAr(200) === '200 مملكة أخرى',
  otherKingdomsCountAr(200));

const header = `أقرب ${otherKingdomsCountAr(2)} (بحد أقصى ${otherKingdomsCountAr(200)})`;
ok('header line under 12 words',
  header.split(/\s+/).filter(Boolean).length < 12, header);

const src = readFileSync('src/components/WorldMapOverlay.tsx', 'utf8');
ok('source names nearest count', src.includes('otherKingdomsCountAr(nearestOtherKingdoms.length)'));
ok('source names cap count', src.includes('otherKingdomsCountAr(200)'));
ok('no fixed singular header left',
  !src.includes('{nearestOtherKingdoms.length} مملكة أخرى') &&
  !src.includes('(بحد أقصى 200)'));

// 60 ticks stay sound.
let t = createFreshGameState(Date.UTC(2026, 11, 21, 12), 11, createSeededRng(11));
for (let i = 0; i < 60; i++) t = gameReducer(t, { type: 'TICK' } as never);
ok('60 ticks sound', Number.isFinite(t.gold) && t.population >= 0,
  `gold=${t.gold} pop=${t.population}`);

console.log(fail === 0 ? `v31956 OK ${pass}/${pass}` : `v31956 ${fail} FAILS`);
process.exit(fail === 0 ? 0 : 1);
