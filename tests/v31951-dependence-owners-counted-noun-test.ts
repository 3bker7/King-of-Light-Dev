// V3.1951 — the dependence face printed the real-owner count bare
// («الملاك الحقيقيون: 2.») in the single-point branch and with a
// fixed singular («3 مالك حقيقي») in the other, while sibling
// counted faces use the countedNounAr family (V3.1689). Both lines
// now name owners in the counted form. Display only; no dependence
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

ok('version bumped', Number(GAME_VERSION.split('.')[1]) >= 1951, GAME_VERSION);
const runTests = readFileSync('scripts/run-tests.mjs', 'utf8');
ok('guard in curated list',
  runTests.includes("'tests/v31951-dependence-owners-counted-noun-test.ts'"));

const audit = (distinctOwners: number, singlePointOfFailure: boolean) => ({
  topOwnerShare: 0.5, removalLoss: 0.5, distinctOwners, singlePointOfFailure,
});
ok('single-point branch names owners counted',
  describeDependenceAr(audit(2, true)).includes('المالكان الحقيقيان: 2 مالكان حقيقيان.'),
  describeDependenceAr(audit(2, true)));
ok('open branch names owners counted 3',
  describeDependenceAr(audit(3, false)).includes('الاعتماد على غيرك: 3 ملاك حقيقيون.'),
  describeDependenceAr(audit(3, false)));
ok('open branch names owners counted 11',
  describeDependenceAr(audit(11, false)).includes('الاعتماد على غيرك: 11 مالكًا حقيقيًا.'),
  describeDependenceAr(audit(11, false)));
ok('open branch one owner singular',
  describeDependenceAr(audit(1, false)).includes('الاعتماد على غيرك: 1 مالك حقيقي.'),
  describeDependenceAr(audit(1, false)));

const src = readFileSync('src/game/kingdomIdentity.ts', 'utf8');
ok('no bare owner count left',
  !src.includes('الملاك الحقيقيون: ${audit.distinctOwners}.'));
ok('no fixed singular owner left',
  !src.includes('${audit.distinctOwners} مالك حقيقي.'));
ok('lines under 12 words',
  describeDependenceAr(audit(3, false)).split('\n')
    .every(l => l.split(/\s+/).filter(Boolean).length < 12));

// 60 ticks stay sound.
let t = createFreshGameState(Date.UTC(2026, 11, 21, 12), 11, createSeededRng(11));
for (let i = 0; i < 60; i++) t = gameReducer(t, { type: 'TICK' } as never);
ok('60 ticks sound', Number.isFinite(t.gold) && t.population >= 0,
  `gold=${t.gold} pop=${t.population}`);

console.log(fail === 0 ? `v31951 OK ${pass}/${pass}` : `v31951 ${fail} FAILS`);
process.exit(fail === 0 ? 0 : 1);
