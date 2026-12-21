// V3.1670 — people header counts printed bare / mislabeled:
// housing ratio "16 / 20 سكن" labels citizens and capacity as
// "housing", and assigned/needed workers end in naked numbers,
// while the housing office names the same capacity «مواطن».
// Name citizens/workers. Display only, no numbers changed.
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
const words = (s: string) =>
  s.split(/\s+/).filter((w) => /[\p{L}\p{N}]/u.test(w)).length;

ok('version bumped', Number(GAME_VERSION.split('.')[1]) >= 1670, GAME_VERSION);
const runTests = readFileSync('scripts/run-tests.mjs', 'utf8');
ok('guard in curated list',
  runTests.includes("'tests/v31670-people-header-count-units-test.ts'"));

const housing = STRINGS.people.housingRatio(16, 20);
ok('housing ratio names citizens and capacity',
  housing === 'السكان 16 مواطنًا / السعة 20 مواطنًا', housing);
ok('housing ratio under 12 words', words(housing) < 12, housing);

const inspector = readFileSync('src/components/Inspector.tsx', 'utf8');
ok('assigned workers name workers',
  inspector.includes("countedVerbAr(counts.working, 'العامل المعيّن', 'العاملان المعيّنان', 'العمال المعيّنون')"),
  'bare assigned count');
ok('needed workers name workers',
  inspector.includes('المطلوب ${workersCountAr(counts.needed)}'),
  'bare needed count');
ok('no bare workers line remains',
  !inspector.includes('العمال المعيّنون: ${counts.working} / المطلوب ${counts.needed}'),
  'old bare line present');

// 60-tick simulation stays sound.
let sim = createFreshGameState(Date.UTC(2026, 11, 20, 12), 7,
  createSeededRng(7));
for (let i = 0; i < 60; i++) {
  sim = gameReducer(sim, { type: 'TICK' } as never);
}
ok('60 ticks sound',
  Number.isFinite(sim.gold) && sim.population > 0,
  `gold=${sim.gold} pop=${sim.population}`);

console.log(`\n${pass} pass, ${fail} fail`);
process.exit(fail ? 1 : 0);
