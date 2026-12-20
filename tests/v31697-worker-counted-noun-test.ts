// V3.1697 — worker/citizen counts on advisor partial-crew,
// projected-wage, HUD twin, inspector and people-header faces
// printed the 11-99 counted form for every count («3 عاملًا»,
// «5 عاملًا», «3 مواطنًا»), while Arabic 3-10 takes the plural
// («3 عمال», «5 عمال», «3 مواطنين») and 2 the dual via the
// V3.1689 countedNounAr helper. Display only.
import { readFileSync } from 'node:fs';
import { createFreshGameState, gameReducer } from '../src/game/gameState';
import { createSeededRng } from '../src/game/rng';
import { STRINGS } from '../src/game/strings';
import { GAME_VERSION } from '../src/game/updateGuard';

let pass = 0, fail = 0;
const ok = (n: string, c: boolean, d = '') => {
  c ? pass++ : fail++;
  console.log(`${c ? 'PASS' : 'FAIL'} ${n}${c ? '' : ' ' + d}`);
};
const words = (line: string) => line.split(/\s+/).filter(Boolean).length;

ok('version bumped', Number(GAME_VERSION.split('.')[1]) >= 1697, GAME_VERSION);
const runTests = readFileSync('scripts/run-tests.mjs', 'utf8');
ok('guard in curated list',
  runTests.includes("'tests/v31697-worker-counted-noun-test.ts'"));

// People header ratios: every counted form.
ok('workers ratio 3-10 plural',
  STRINGS.people.workersRatio(3, 5) === 'العمال: 3 عمال من 5 عمال',
  STRINGS.people.workersRatio(3, 5));
ok('workers ratio 1/2/11 forms',
  STRINGS.people.workersRatio(1, 2) === 'العمال: 1 عامل من 2 عاملان'
    && STRINGS.people.workersRatio(11, 20) === 'العمال: 11 عاملًا من 20 عاملًا',
  STRINGS.people.workersRatio(1, 2) + ' | ' + STRINGS.people.workersRatio(11, 20));
ok('housing ratio 3-10 plural',
  STRINGS.people.housingRatio(3, 5) === 'السكان 3 مواطنين / السعة 5 مواطنين',
  STRINGS.people.housingRatio(3, 5));
ok('housing ratio 11+ unchanged',
  STRINGS.people.housingRatio(16, 20) === 'السكان 16 مواطنًا / السعة 20 مواطنًا',
  STRINGS.people.housingRatio(16, 20));
ok('ratios under 12 words',
  words(STRINGS.people.workersRatio(3, 5)) < 12
    && words(STRINGS.people.housingRatio(3, 5)) < 12);

// No fixed «عاملًا» after a variable count remains on the faces.
for (const [name, path] of [
  ['advisor', 'src/game/advisor.ts'],
  ['hudDetails', 'src/game/hudDetails.ts'],
  ['inspector', 'src/components/Inspector.tsx'],
  ['strings', 'src/game/strings.ts'],
] as const) {
  const src = readFileSync(path, 'utf8');
  ok(`${name} no fixed worker form after count`,
    !/\$\{[^}]+\} عاملًا/.test(src), 'fixed عاملًا remains');
  ok(`${name} uses workersCountAr`, src.includes('workersCountAr'));
}

// 60 ticks stay sound.
let t = createFreshGameState(1767225600000, 11, createSeededRng(11));
for (let i = 0; i < 60; i++) t = gameReducer(t, { type: 'TICK' } as never);
ok('60 ticks sound', Number.isFinite(t.gold) && t.population >= 0,
  `gold=${t.gold} pop=${t.population}`);

console.log(fail === 0 ? `v31697 OK ${pass}/${pass}` : `v31697 ${fail} FAILS`);
process.exit(fail === 0 ? 0 : 1);
