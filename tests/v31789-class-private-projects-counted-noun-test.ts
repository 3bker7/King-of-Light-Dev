// V3.1789 — the citizen-card class explanation printed a fixed
// plural for every private-project count («يملك 2 مشاريع خاصة»,
// «يملك 11 مشاريع خاصة»), while 2 takes the oblique dual and
// 11-99 the accusative singular, with the verb agreeing. Now via
// privateProjectsIncomeAr from the countedNounAr family
// (V3.1689). Display only, no number changed.
import { readFileSync } from 'node:fs';
import { explainClassAr } from '../src/game/classes';
import { createFreshGameState, gameReducer } from '../src/game/gameState';
import { GAME_VERSION } from '../src/game/updateGuard';
import type { Cube } from '../src/game/types';

let pass = 0, fail = 0;
const ok = (n: string, c: boolean, d = '') => {
  c ? pass++ : fail++;
  console.log(`${c ? 'PASS' : 'FAIL'} ${n}${c ? '' : ' ' + d}`);
};
const words = (s: string) =>
  s.split(/\s+/).filter((w) => /[\p{L}\p{N}]/u.test(w)).length;

ok('version bumped', Number(GAME_VERSION.split('.')[1]) >= 1789, GAME_VERSION);
const runTests = readFileSync('scripts/run-tests.mjs', 'utf8');
ok('guard in curated list',
  runTests.includes("'tests/v31789-class-private-projects-counted-noun-test.ts'"));

const lineFor = (count: number): string => {
  const state = createFreshGameState(Date.UTC(2026, 11, 21, 12), 4242);
  const owner = state.citizens[0];
  let assigned = 0;
  const cubes: Cube[] = state.cubes.map((c) => {
    if (assigned >= count || c.themeId === 'palace') return c;
    assigned += 1;
    return {
      ...c, owner: 'player' as const, privateOwnerId: owner.id,
      themeId: 'farm' as const, secondThemeId: null,
    };
  });
  const explanation = explainClassAr(owner, state.citizens, cubes, 10);
  return explanation.reasonsAr.find((l) => l.startsWith('يملك')) ?? '';
};

ok('one project singular',
  lineFor(1) === 'يملك 1 مشروع خاص يدرّ عليه دخلًا', lineFor(1));
ok('two projects oblique dual',
  lineFor(2) === 'يملك 2 مشروعين خاصين يدران عليه دخلًا', lineFor(2));
ok('three projects plural',
  lineFor(3) === 'يملك 3 مشاريع خاصة تدرّ عليه دخلًا', lineFor(3));
ok('eleven projects accusative singular',
  lineFor(11) === 'يملك 11 مشروعًا خاصًا يدرّ عليه دخلًا', lineFor(11));

const src = readFileSync('src/game/classes.ts', 'utf8');
ok('no fixed plural face remains',
  !src.includes("=== 1 ? 'مشروع خاص' : 'مشاريع خاصة'"),
  'fixed مشاريع خاصة face still present');
ok('face uses privateProjectsIncomeAr',
  src.includes('privateProjectsIncomeAr(') &&
  src.includes('inputs.ownedBusinesses'));

for (const count of [1, 2, 3, 11]) {
  const line = lineFor(count);
  ok(`line under 12 words: ${line}`, words(line) < 12, line);
}

let s = createFreshGameState(Date.UTC(2026, 11, 21, 12), 4242);
for (let i = 0; i < 60; i++) s = gameReducer(s, { type: 'TICK' } as never);
ok('60 ticks sound', Number.isFinite(s.gold) && s.population >= 0,
  `${s.gold}/${s.population}`);

console.log(`\n${pass} pass, ${fail} fail`);
if (fail > 0) process.exit(1);
