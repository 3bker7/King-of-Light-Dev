// V3.1984 — the sea inspector adjacency line printed a fixed
// singular after every neighbor count («(2 مجاور)», «(3 مجاور)»),
// while counted faces follow countedNounAr (V3.1689). Now the
// adjacent seas are named with their counted form («2 بحران
// مجاوران», «3 بحار مجاورة»). Display only; no bonus step, cap
// or frozen-economy number moves.
import { readFileSync } from 'node:fs';
import { createFreshGameState, gameReducer } from '../src/game/gameState';
import { adjacentSeasCountAr } from '../src/game/countNounAr';
import { STRINGS } from '../src/game/strings';
import { GAME_VERSION } from '../src/game/updateGuard';

let pass = 0, fail = 0;
const ok = (n: string, c: boolean, d = '') => {
  c ? pass++ : fail++;
  console.log(`${c ? 'PASS' : 'FAIL'} ${n}${c ? '' : ' ' + d}`);
};

ok('version bumped', Number(GAME_VERSION.split('.')[1]) >= 1984, GAME_VERSION);
const runTests = readFileSync('scripts/run-tests.mjs', 'utf8');
ok('guard in curated list',
  runTests.includes("'tests/v31984-sea-adjacency-count-test.ts'"));

ok('one adjacent sea', adjacentSeasCountAr(1) === '1 بحر مجاور',
  adjacentSeasCountAr(1));
ok('two adjacent seas dual', adjacentSeasCountAr(2) === '2 بحران مجاوران',
  adjacentSeasCountAr(2));
ok('three adjacent seas plural',
  adjacentSeasCountAr(3) === '3 بحار مجاورة', adjacentSeasCountAr(3));
ok('four adjacent seas plural',
  adjacentSeasCountAr(4) === '4 بحار مجاورة', adjacentSeasCountAr(4));
ok('eleven adjacent seas accusative',
  adjacentSeasCountAr(11) === '11 بحرًا مجاورًا', adjacentSeasCountAr(11));

const line = STRINGS.inspector.seaAdjacencyBonus(50, 2);
ok('inspector line names dual seas', line.includes('(2 بحران مجاوران)'), line);
ok('inspector line no fixed singular', !line.includes('(2 مجاور)'), line);
ok('zero neighbors keeps guidance',
  STRINGS.inspector.seaAdjacencyBonus(0, 0).includes('ضع بحراً مجاوراً'),
  STRINGS.inspector.seaAdjacencyBonus(0, 0));
ok('line under 12 words',
  line.split(/\s+/).filter(Boolean).length < 12, line);

const src = readFileSync('src/game/strings.ts', 'utf8');
ok('source uses counted helper', src.includes('adjacentSeasCountAr(neighbors)'));
ok('no fixed singular in source', !src.includes('(${neighbors} مجاور)'));

let sim: any = createFreshGameState(1_700_000_000_000, 4242);
for (let i = 0; i < 60; i++) sim = gameReducer(sim, { type: 'TICK' });
ok('60 ticks sound', Number.isFinite(sim.gold) && sim.population >= 0,
  `gold=${sim.gold} pop=${sim.population}`);

console.log(fail === 0 ? `v31984 OK ${pass}/${pass}` : `v31984 ${fail} FAILS`);
process.exit(fail === 0 ? 0 : 1);
