// V3.1968 — the population advice line printed a fixed plural
// pronoun after every bachelor count («1 أعزب لهم شريك ممكن»,
// «2 أعزبان لهم…»): the pronoun never agreed with the singular
// or the dual. Now countedVerbAr (V3.1812) carries it («له» /
// «لهما» / «لهم», eleven keeps the plural pronoun). Display only; no marriage count or
// frozen-economy number moves.
import { readFileSync } from 'node:fs';
import { bachelorsCountAr } from '../src/game/countNounAr';
import { createFreshGameState, gameReducer } from '../src/game/gameState';
import { createSeededRng } from '../src/game/rng';
import { GAME_VERSION } from '../src/game/updateGuard';

let pass = 0, fail = 0;
const ok = (n: string, c: boolean, d = '') => {
  c ? pass++ : fail++;
  console.log(`${c ? 'PASS' : 'FAIL'} ${n}${c ? '' : ' ' + d}`);
};

ok('version bumped', Number(GAME_VERSION.split('.')[1]) >= 1968, GAME_VERSION);
const runTests = readFileSync('scripts/run-tests.mjs', 'utf8');
ok('guard in curated list',
  runTests.includes("'tests/v31968-bachelors-pronoun-test.ts'"));

const helpers = await import('../src/game/countNounAr') as Record<string, unknown>;
const forThem = helpers.forThemAr as ((n: number) => string) | undefined;
const line = (n: number) =>
  `فيه ${bachelorsCountAr(n)} ${forThem ? forThem(n) : 'لهم'} شريك ممكن — مكتب الزواج.`;

ok('singular pronoun', line(1) === 'فيه 1 أعزب له شريك ممكن — مكتب الزواج.', line(1));
ok('dual pronoun', line(2) === 'فيه 2 أعزبان لهما شريك ممكن — مكتب الزواج.', line(2));
ok('plural pronoun kept', line(3) === 'فيه 3 عزّاب لهم شريك ممكن — مكتب الزواج.', line(3));
ok('eleven plural pronoun', line(11) === 'فيه 11 أعزبًا لهم شريك ممكن — مكتب الزواج.', line(11));
ok('line under 12 words',
  [1, 2, 3, 11].every((n) =>
    line(n).split(/\s+/).filter(Boolean).length < 12));

const src = readFileSync('src/game/hudDetails.ts', 'utf8');
ok('source uses agreeing pronoun helper',
  src.includes('forThemAr(marriage.withPossiblePartner)'));
ok('no fixed plural pronoun after count',
  !src.includes('} لهم شريك ممكن — مكتب الزواج.'));

let t = createFreshGameState(Date.UTC(2026, 11, 21, 12), 11, createSeededRng(11));
for (let i = 0; i < 60; i++) t = gameReducer(t, { type: 'TICK' } as never);
ok('60 ticks sound', Number.isFinite(t.gold) && t.population >= 0,
  `gold=${t.gold} pop=${t.population}`);

console.log(fail === 0 ? `v31968 OK ${pass}/${pass}` : `v31968 ${fail} FAILS`);
process.exit(fail === 0 ? 0 : 1);
