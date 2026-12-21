// V3.1991 — the visit banner printed a fixed plural pronoun
// after every published population («والظاهر منهم في الزيارة
// 1 مواطن» and «… منهم … 2 مواطنان»), so singular and dual
// disagreed, while sibling pronoun lines agree through
// fromThemAr (V3.1989/V3.1990). Now the pronoun agrees with
// the published population («منه» at one, «منهما» at two;
// plural kept at zero and plural counts). Display only; no
// visit rule or frozen-economy number moves.
import { readFileSync } from 'node:fs';
import { fromThemAr } from '../src/game/countNounAr';
import { createFreshGameState, gameReducer } from '../src/game/gameState';
import {
  shapeFromGenesisKingdom,
  visitKingdomPublishedSimulationView,
} from '../src/game/kingdomShape';
import { GAME_VERSION } from '../src/game/updateGuard';

let pass = 0, fail = 0;
const ok = (n: string, c: boolean, d = '') => {
  c ? pass++ : fail++;
  console.log(`${c ? 'PASS' : 'FAIL'} ${n}${c ? '' : ' ' + d}`);
};

ok('version bumped', Number(GAME_VERSION.split('.')[1]) >= 1991, GAME_VERSION);
const runTests = readFileSync('scripts/run-tests.mjs', 'utf8');
ok('guard in curated list',
  runTests.includes("'tests/v31991-visit-from-them-pronoun-test.ts'"));

const shownLine = (n: number): string =>
  visitKingdomPublishedSimulationView(shapeFromGenesisKingdom(n), {
    registryPopulation: n,
  }).linesAr.find((l) => l.includes('في الزيارة')) ?? '';

ok('zero keeps plural pronoun',
  shownLine(0) === 'والظاهر منهم في الزيارة 0 مواطن', shownLine(0));
ok('one published singular pronoun',
  shownLine(1) === 'والظاهر منه في الزيارة 1 مواطن', shownLine(1));
ok('two published dual pronoun',
  shownLine(2) === 'والظاهر منهما في الزيارة 2 مواطنان', shownLine(2));
ok('four published plural pronoun',
  shownLine(4) === 'والظاهر منهم في الزيارة 4 مواطنين', shownLine(4));
ok('eleven helper plural pronoun', fromThemAr(11) === 'منهم', fromThemAr(11));
ok('lines each under 12 words',
  [0, 1, 2, 4].every(
    (n) => shownLine(n).split(/\s+/).filter(Boolean).length < 12));

const src = readFileSync('src/game/kingdomShape.ts', 'utf8');
ok('source agrees pronoun with published population',
  src.includes("truth.population === 0 ? 'منهم' : fromThemAr(truth.population)"));
ok('no fixed pronoun in source',
  !src.includes('`والظاهر منهم في الزيارة'));

let sim: any = createFreshGameState(1_700_000_000_000, 4242);
for (let i = 0; i < 60; i++) sim = gameReducer(sim, { type: 'TICK' });
ok('60 ticks sound', Number.isFinite(sim.gold) && sim.population >= 0,
  `gold=${sim.gold} pop=${sim.population}`);

console.log(fail === 0 ? `v31991 OK ${pass}/${pass}` : `v31991 ${fail} FAILS`);
process.exit(fail === 0 ? 0 : 1);
