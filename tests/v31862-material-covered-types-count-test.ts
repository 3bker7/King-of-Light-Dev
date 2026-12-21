// V3.1862 — material-card covered-types count printed bare in
// both level branches («المغطى 2 · الناقص 0 نوع...» level 2,
// «المغطى 2 من 2 نوعان» level 1) while the missing/total
// siblings name the type noun. Display only.
import { readFileSync } from 'node:fs';
import { materialRequirementsView } from '../src/game/materialRequirements';
import { createFreshGameState, gameReducer } from '../src/game/gameState';
import { createSeededRng } from '../src/game/rng';
import { GAME_VERSION } from '../src/game/updateGuard';

let pass = 0, fail = 0;
const ok = (n: string, c: boolean, d = '') => {
  c ? pass++ : fail++;
  console.log(`${c ? 'PASS' : 'FAIL'} ${n}${c ? '' : ' ' + d}`);
};
const words = (s: string) =>
  s.split(/\s+/).filter((w) => /[\p{L}\p{N}]/u.test(w)).length;

ok('version bumped', Number(GAME_VERSION.split('.')[1]) >= 1862, GAME_VERSION);
const runTests = readFileSync('scripts/run-tests.mjs', 'utf8');
ok('guard in curated list',
  runTests.includes("'tests/v31862-material-covered-types-count-test.ts'"));

const fresh = createFreshGameState(Date.UTC(2026, 11, 20, 12), 4242);
const viewAt = (level: 1 | 2, wood: number, stone: number) =>
  materialRequirementsView({
    themeId: 'bakery', level,
    warehouse: { ...fresh.warehouse, wood, stone },
    gold: 10, prices: fresh.prices, cubes: fresh.cubes,
  });

// Bakery needs wood 2 + stone 2: covered types 0 / 1 / 2.
const none2 = viewAt(2, 0, 0);
const one2 = viewAt(2, 2, 0);
const both2 = viewAt(2, 2, 2);
const none1 = viewAt(1, 0, 0);
const one1 = viewAt(1, 2, 0);
const both1 = viewAt(1, 2, 2);

ok('level2 covered zero named',
  none2.linesAr.some((l) => l.startsWith('المغطى 0 نوع ·')),
  none2.linesAr.join(' | '));
ok('level2 covered one named',
  one2.linesAr.some((l) => l.startsWith('المغطى 1 نوع ·')),
  one2.linesAr.join(' | '));
ok('level2 covered dual named',
  both2.linesAr.some((l) => l.startsWith('المغطى 2 نوعان ·')),
  both2.linesAr.join(' | '));
ok('level1 covered zero named',
  none1.linesAr.some((l) => l === 'المغطى 0 نوع من 2 نوعان.'),
  none1.linesAr.join(' | '));
ok('level1 covered one named',
  one1.linesAr.some((l) => l === 'المغطى 1 نوع من 2 نوعان.'),
  one1.linesAr.join(' | '));
ok('level1 covered dual named',
  both1.linesAr.some((l) => l === 'المغطى 2 نوعان من 2 نوعان.'),
  both1.linesAr.join(' | '));
ok('no bare covered count either branch',
  ![none2, one2, both2, none1, one1, both1].some((v) =>
    v.linesAr.some((l) => /^المغطى \d+ (·|من)/.test(l))),
  [none2, both1].map((v) => v.linesAr.join(' | ')).join(' || '));
ok('every details line under 12 words',
  [none2, one2, both2, none1, one1, both1]
    .every((v) => v.linesAr.every((l) => words(l) < 12)));

const src = readFileSync('src/game/materialRequirements.ts', 'utf8');
ok('no bare covered source either branch',
  !src.includes('المغطى ${entries.length - missingEntries.length}'));

let state = createFreshGameState(Date.UTC(2026, 11, 20, 12), 7,
  createSeededRng(7));
for (let i = 0; i < 60; i++) {
  state = gameReducer(state, { type: 'TICK' } as never);
}
ok('60 ticks sound',
  Number.isFinite(state.gold) && state.population > 0,
  `gold=${state.gold} pop=${state.population}`);

console.log(`\n${pass} pass, ${fail} fail`);
process.exit(fail ? 1 : 0);
