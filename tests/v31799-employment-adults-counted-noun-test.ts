// V3.1799 — the satisfaction employment reason printed a fixed
// singular counted noun for every working-age total («0 من 3 بالغ
// بيشتغلوا», «0 من 11 بالغ»), while 2 takes the dual, 3-10 the
// plural and 11-99 the accusative singular. Now via the existing
// adultsCountAr (countedNounAr family, V3.1689). Display only.
import { readFileSync } from 'node:fs';
import { createFreshGameState, gameReducer } from '../src/game/gameState';
import { satisfactionReasons } from '../src/game/hudDetails';
import { GAME_VERSION } from '../src/game/updateGuard';

let pass = 0, fail = 0;
const ok = (n: string, c: boolean, d = '') => {
  c ? pass++ : fail++;
  console.log(`${c ? 'PASS' : 'FAIL'} ${n}${c ? '' : ' ' + d}`);
};
const words = (s: string) =>
  s.split(/\s+/).filter((w) => /[\p{L}\p{N}]/u.test(w)).length;

ok('version bumped', Number(GAME_VERSION.split('.')[1]) >= 1799, GAME_VERSION);
const runTests = readFileSync('scripts/run-tests.mjs', 'utf8');
ok('guard in curated list',
  runTests.includes("'tests/v31799-employment-adults-counted-noun-test.ts'"));

const base: any = createFreshGameState(1_700_000_000_000, 4242);
const cubes = base.cubes.map((c: any) => ({
  ...c, themeId: null, secondThemeId: null,
}));
const line = (n: number) => {
  const citizens = Array.from({ length: n }, (_, i) => ({
    ...base.citizens[i % base.citizens.length],
    id: 9000 + i,
    birthMonth: base.totalMonths - 30,
    illness: null, jobCubeId: null, jobThemeId: null,
    jobSlot: null, employerId: null,
  }));
  const reasons = satisfactionReasons({
    ...base, cubes, citizens, population: citizens.length,
  });
  return reasons.find((r: any) => r.id === 'employment')?.reasonAr ?? '';
};

ok('one adult singular', line(1).includes('0 مواطن من 1 بالغ بيشتغلوا.'), line(1));
ok('two adults dual', line(2).includes('0 مواطن من 2 بالغين بيشتغلوا.'), line(2));
ok('three adults plural', line(3).includes('0 مواطن من 3 بالغين بيشتغلوا.'), line(3));
ok('ten adults plural', line(10).includes('0 مواطن من 10 بالغين بيشتغلوا.'), line(10));
ok('eleven adults accusative',
  line(11).includes('0 مواطن من 11 بالغًا بيشتغلوا.'), line(11));
for (const n of [1, 2, 3, 11]) {
  ok(`line under 12 words n=${n}`, words(line(n)) < 12, line(n));
}

const src = readFileSync('src/game/hudDetails.ts', 'utf8');
ok('source counted',
  !src.includes('${employment.workingAge} بالغ بيشتغلوا')
  && src.includes('adultsObjectCountAr(employment.workingAge)'));

const NOW = 1_700_000_000_000;
let state = createFreshGameState(NOW, NOW, undefined, true, undefined, true);
for (let i = 0; i < 60; i++) {
  state = gameReducer(state, { type: 'TICK' } as never);
}
ok('60 ticks sound',
  Number.isFinite(state.gold) && state.population > 0,
  `gold=${state.gold} pop=${state.population}`);

console.log(`\n${pass} pass, ${fail} fail`);
process.exit(fail ? 1 : 0);
