// V3.1897 — component score faces printed a bare «/ 100» ratio
// (citizen personal/staff satisfaction, inspector reputation)
// while sibling faces in the same card name the scale
// («رضاه 72 من 100», V3.1886). Name the scale «من 100»
// everywhere; bare need/staff scores name it too.
// Display only; no frozen-economy number changed.
import { readFileSync } from 'node:fs';
import { createFreshGameState, gameReducer } from '../src/game/gameState';
import { createSeededRng } from '../src/game/rng';
import { GAME_VERSION } from '../src/game/updateGuard';

let pass = 0, fail = 0;
const ok = (n: string, c: boolean, d = '') => {
  c ? pass++ : fail++;
  console.log(`${c ? 'PASS' : 'FAIL'} ${n}${c ? '' : ' ' + d}`);
};

ok('version bumped', Number(GAME_VERSION.split('.')[1]) >= 1897, GAME_VERSION);
const runTests = readFileSync('scripts/run-tests.mjs', 'utf8');
ok('guard in curated list',
  runTests.includes("'tests/v31897-component-hundred-score-test.ts'"));

const card = readFileSync('src/components/CitizenCard.tsx', 'utf8');
const inspector = readFileSync('src/components/Inspector.tsx', 'utf8');

ok('card no bare /100', !card.includes('} / 100'), 'CitizenCard');
ok('inspector no bare /100', !inspector.includes('} / 100'), 'Inspector');
ok('personal score names scale',
  card.includes('{satisfactionView.personalScore} من 100'));
ok('staff satisfaction names scale',
  card.includes('{staffView.kingdomSatisfaction} من 100'));
ok('need tiles name scale',
  card.includes('>{value} من 100</span>'));
ok('staff water names scale',
  card.includes('{staffView.waterScore} من 100'));
ok('staff housing names scale',
  card.includes('{staffView.housingScore} من 100'));
ok('staff entertainment names scale',
  card.includes('{staffView.entertainmentScore} من 100'));
ok('inspector reputation names scale twice',
  inspector.split('{Math.round(state.reputation)} من 100').length - 1 === 2,
  String(inspector.split('{Math.round(state.reputation)} من 100').length - 1));

// 60 ticks stay sound.
let t = createFreshGameState(1767225600000, 11, createSeededRng(11));
for (let i = 0; i < 60; i++) t = gameReducer(t, { type: 'TICK' } as never);
ok('60 ticks sound', Number.isFinite(t.gold) && t.population >= 0,
  `gold=${t.gold} pop=${t.population}`);

console.log(fail === 0 ? `v31897 OK ${pass}/${pass}` : `v31897 ${fail} FAILS`);
process.exit(fail === 0 ? 0 : 1);
