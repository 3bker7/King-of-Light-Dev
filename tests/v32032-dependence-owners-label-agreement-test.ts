// V3.2032 — the dependence single-point face printed a fixed
// plural label «الملاك الحقيقيون: 1 مالك حقيقي.» and
// «الملاك الحقيقيون: 2 مالكان حقيقيان.» The label now agrees
// with the count via countedVerbAr (singular 1/11, dual 2,
// plural 3-10), matching V3.2027. Display only; no dependence
// audit or frozen-economy number moves.
import { readFileSync } from 'node:fs';
import { createFreshGameState, gameReducer } from '../src/game/gameState';
import { describeDependenceAr } from '../src/game/kingdomIdentity';
import { createSeededRng } from '../src/game/rng';
import { GAME_VERSION } from '../src/game/updateGuard';

let pass = 0, fail = 0;
const ok = (n: string, c: boolean, d = '') => {
  c ? pass++ : fail++;
  console.log(`${c ? 'PASS' : 'FAIL'} ${n}${c ? '' : ' ' + d}`);
};
const words = (s: string) =>
  s.split(/\s+/).filter((w) => /[\p{L}\p{N}]/u.test(w)).length;

ok('version bumped', Number(GAME_VERSION.split('.')[1]) >= 2032, GAME_VERSION);
const runTests = readFileSync('scripts/run-tests.mjs', 'utf8');
ok('guard in curated list',
  runTests.includes("'tests/v32032-dependence-owners-label-agreement-test.ts'"));

const audit = (distinctOwners: number) => ({
  topOwnerShare: 0.5, removalLoss: 0.5, distinctOwners,
  singlePointOfFailure: true,
});
const cases: Array<[number, string]> = [
  [1, 'المالك الحقيقي: 1 مالك حقيقي.'],
  [2, 'المالكان الحقيقيان: 2 مالكان حقيقيان.'],
  [4, 'الملاك الحقيقيون: 4 ملاك حقيقيون.'],
  [11, 'المالك الحقيقي: 11 مالكًا حقيقيًا.'],
];
for (const [n, expected] of cases) {
  const line = describeDependenceAr(audit(n)).split('\n')
    .find((l) => l.includes('حقيقي')) ?? '';
  ok(`owners label at ${n}`, line === expected, line);
  ok(`owners label under 12 words at ${n}`, words(line) < 12, line);
}

const src = readFileSync('src/game/kingdomIdentity.ts', 'utf8');
ok('no fixed plural label in source',
  !src.includes('`الملاك الحقيقيون: ${ownersCountAr(audit.distinctOwners)}.`'));

let state = createFreshGameState(Date.UTC(2026, 11, 21, 12), 7,
  createSeededRng(7));
for (let i = 0; i < 60; i++) {
  state = gameReducer(state, { type: 'TICK' } as never);
}
ok('60 ticks sound',
  Number.isFinite(state.gold) && state.population > 0,
  `gold=${state.gold} pop=${state.population}`);

console.log(fail === 0 ? `v32032 OK ${pass}/${pass}` : `v32032 ${fail} FAILS`);
process.exit(fail === 0 ? 0 : 1);
