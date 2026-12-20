// V3.1734 — citizen age lines in clothing and food faces printed
// one fixed counted form for every age: «عمره 3 سنة», «عمره 2 سنة»,
// while the counted noun 3-10 takes the plural and 2 the dual.
// Now via yearsCountAr from V3.1689. Display only.
import { readFileSync } from 'node:fs';
import { createFreshGameState, gameReducer } from '../src/game/gameState';
import { citizenClothingPurchaseWearView } from '../src/game/clothingView';
import { citizenFoodNeedVarietyEffectView } from '../src/game/needs';
import { yearsCountAr } from '../src/game/countNounAr';
import { GAME_VERSION } from '../src/game/updateGuard';

let pass = 0, fail = 0;
const ok = (n: string, c: boolean, d = '') => {
  c ? pass++ : fail++;
  console.log(`${c ? 'PASS' : 'FAIL'} ${n}${c ? '' : ' ' + d}`);
};
const words = (s: string) =>
  s.split(/\s+/).filter((w) => /[\p{L}\p{N}]/u.test(w)).length;

ok('version bumped', Number(GAME_VERSION.split('.')[1]) >= 1734, GAME_VERSION);
const runTests = readFileSync('scripts/run-tests.mjs', 'utf8');
ok('guard in curated list',
  runTests.includes("'tests/v31734-citizen-age-counted-noun-test.ts'"));

ok('year forms',
  yearsCountAr(1) === '1 سنة'
  && yearsCountAr(2) === '2 سنتان'
  && yearsCountAr(3) === '3 سنوات'
  && yearsCountAr(10) === '10 سنوات'
  && yearsCountAr(11) === '11 سنة'
  && yearsCountAr(30) === '30 سنة');

const fresh = createFreshGameState(1700000000000, 1700000000000, undefined, true, undefined, true);

for (const [age, expected] of [[3, 'المواطن ده عمره 3 سنوات'],
  [2, 'المواطن ده عمره 2 سنتان'],
  [11, 'المواطن ده عمره 11 سنة']] as const) {
  const shaped = structuredClone(fresh);
  const citizen = shaped.citizens[0];
  citizen.birthMonth = shaped.totalMonths - age;
  const clothing = citizenClothingPurchaseWearView(shaped, { citizenId: citizen.id });
  const food = citizenFoodNeedVarietyEffectView(shaped, citizen.id);
  ok(`clothing age ${age} form`, clothing.linesAr.includes(expected),
    clothing.linesAr.filter((l) => l.includes('عمره')).join(' | '));
  ok(`food age ${age} form`, food.linesAr.includes(expected),
    food.linesAr.filter((l) => l.includes('عمره')).join(' | '));
  for (const line of [...clothing.linesAr, ...food.linesAr]) {
    for (const s of line.split('\n')) {
      if (s.includes('عمره')) ok('age line under 12 words', words(s) < 12, s);
    }
  }
}

const clothingSrc = readFileSync('src/game/clothingView.ts', 'utf8');
const needsSrc = readFileSync('src/game/needs.ts', 'utf8');
ok('no fixed age form left in either face',
  !clothingSrc.includes('عمره ${citizenAge} سنة')
  && !needsSrc.includes('عمره ${citizenAge} سنة'));

let state = fresh;
for (let i = 0; i < 60; i++) {
  state = gameReducer(state, { type: 'TICK' } as never);
}
ok('60 ticks sound',
  Number.isFinite(state.gold) && state.population > 0,
  `gold=${state.gold} pop=${state.population}`);

console.log(`\n${pass} pass, ${fail} fail`);
process.exit(fail ? 1 : 0);
