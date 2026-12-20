// V3.1808 — citizen-card family block printed household size with
// a fixed plural («2 أفراد», «11 أفراد») and kin counts bare with
// a fixed verb/adjective («2 من الأقارب يسكنون», «2 من الأقارب
// متوفون»), while sibling faces name the counted noun. Display only.
import { readFileSync } from 'node:fs';
import { createFreshGameState, gameReducer } from '../src/game/gameState';
import { GAME_VERSION } from '../src/game/updateGuard';

let pass = 0, fail = 0;
const ok = (n: string, c: boolean, d = '') => {
  c ? pass++ : fail++;
  console.log(`${c ? 'PASS' : 'FAIL'} ${n}${c ? '' : ' ' + d}`);
};
const words = (s: string) =>
  s.split(/\s+/).filter((w) => /[\p{L}\p{N}]/u.test(w)).length;

ok('version bumped', Number(GAME_VERSION.split('.')[1]) >= 1808, GAME_VERSION);
const runTests = readFileSync('scripts/run-tests.mjs', 'utf8');
ok('guard in curated list',
  runTests.includes("'tests/v31808-citizen-card-family-counted-noun-test.ts'"));

const mod: any = await import('../src/game/countNounAr');
const { individualsCountAr, relativesCountAr, relativesLivingAr,
  relativesDeceasedAr } = mod;

ok('household helper exists', typeof individualsCountAr === 'function');
ok('two household dual',
  individualsCountAr?.(2) === '2 فردان', individualsCountAr?.(2));
ok('eleven household singular accusative',
  individualsCountAr?.(11) === '11 فردًا', individualsCountAr?.(11));
ok('relatives helper exists', typeof relativesCountAr === 'function');
ok('one relative singular',
  relativesCountAr?.(1) === '1 قريب', relativesCountAr?.(1));
ok('two relatives dual',
  relativesCountAr?.(2) === '2 قريبان', relativesCountAr?.(2));
ok('three relatives plural',
  relativesCountAr?.(3) === '3 أقارب', relativesCountAr?.(3));
ok('eleven relatives singular accusative',
  relativesCountAr?.(11) === '11 قريبًا', relativesCountAr?.(11));
ok('one relative living verb',
  relativesLivingAr?.(1) === '1 قريب يسكن بيتًا آخر', relativesLivingAr?.(1));
ok('two relatives living verb',
  relativesLivingAr?.(2) === '2 قريبان يسكنان بيتًا آخر', relativesLivingAr?.(2));
ok('three relatives living verb',
  relativesLivingAr?.(3) === '3 أقارب يسكنون بيتًا آخر', relativesLivingAr?.(3));
ok('eleven relatives living verb',
  relativesLivingAr?.(11) === '11 قريبًا يسكنون بيتًا آخر', relativesLivingAr?.(11));
ok('one relative deceased',
  relativesDeceasedAr?.(1) === '1 قريب متوفى في السجل', relativesDeceasedAr?.(1));
ok('two relatives deceased',
  relativesDeceasedAr?.(2) === '2 قريبان متوفيان في السجل', relativesDeceasedAr?.(2));
ok('three relatives deceased',
  relativesDeceasedAr?.(3) === '3 أقارب متوفون في السجل', relativesDeceasedAr?.(3));
ok('eleven relatives deceased',
  relativesDeceasedAr?.(11) === '11 قريبًا متوفى في السجل', relativesDeceasedAr?.(11));

const src = readFileSync('src/components/CitizenCard.tsx', 'utf8');
ok('household named',
  src.includes('individualsCountAr(familyView.householdSize)'));
ok('kin outside named',
  src.includes('relativesLivingAr(familyView.kinOutsideHousehold)'));
ok('deceased kin named',
  src.includes('relativesDeceasedAr(familyView.deceasedKin)'));
ok('no fixed household plural',
  !src.includes("familyView.householdSize === 1 ? 'فرد' : 'أفراد'"));
ok('no bare kin outside',
  !src.includes('{familyView.kinOutsideHousehold} من الأقارب يسكنون'));
ok('no bare deceased kin',
  !src.includes('{familyView.deceasedKin} من الأقارب متوفون'));

for (const line of [
  `أهل البيت ${individualsCountAr?.(11) ?? ''}`,
  relativesLivingAr?.(11) ?? '',
  relativesDeceasedAr?.(11) ?? '',
]) {
  ok('line under 12 words', words(line) < 12, line);
}

let state = createFreshGameState(
  1_700_000_000_000, 1_700_000_000_000, undefined, true, undefined, true);
for (let i = 0; i < 60; i++) {
  state = gameReducer(state, { type: 'TICK' } as never);
}
ok('60 ticks sound',
  Number.isFinite(state.gold) && state.population > 0,
  `gold=${state.gold} pop=${state.population}`);

console.log(`\n${pass} pass, ${fail} fail`);
process.exit(fail ? 1 : 0);
