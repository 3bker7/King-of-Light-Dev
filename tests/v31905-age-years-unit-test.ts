// V3.1905 — age ranges printed bare numbers with no year unit:
// school card/summary «أطفال 6–13» and the life-stage intro
// «طفل حتى 13، شاب 14-17…», while the engine settles these
// in years (institutions age 6..13, family lifeStageOfAge).
// Name the year unit. Display only; no age or frozen-economy
// number changed.
import { readFileSync } from 'node:fs';
import { createFreshGameState, gameReducer } from '../src/game/gameState';
import { getBuildingInfo } from '../src/game/buildingInfo';
import { STRINGS } from '../src/game/strings';
import { CHAIN_INTRO_CARDS } from '../src/game/chains';
import { lifeStageOfAge } from '../src/game/family';
import { GAME_VERSION } from '../src/game/updateGuard';

let pass = 0, fail = 0;
const ok = (n: string, c: boolean, d = '') => {
  c ? pass++ : fail++;
  console.log(`${c ? 'PASS' : 'FAIL'} ${n}${c ? '' : ' ' + d}`);
};
const words = (s: string) => s.split(/\s+/).length;

ok('version bumped', Number(GAME_VERSION.split('.')[1]) >= 1905, GAME_VERSION);
const runTests = readFileSync('scripts/run-tests.mjs', 'utf8');
ok('guard in curated list',
  runTests.includes("'tests/v31905-age-years-unit-test.ts'"));

const school = (getBuildingInfo('school')?.kingdomEffects ?? []).join('\n');
ok('school card names years',
  school.includes('تعلّم أطفال 6–13 سنة بمعلم: ذكاء ومهارة شهريًا.'), school);
ok('school summary names years',
  STRINGS.themes.school.summary ===
    'تعلّم أطفال 6-13 سنة بمعلم شهريًا، ترفع الذكاء والمهارة والسمعة.',
  STRINGS.themes.school.summary);
const family = CHAIN_INTRO_CARDS.find((c) => c.id === 'complete_family');
ok('life-stage intro names years',
  family?.helpAr ===
    'الأعمار بالسنة: طفل حتى 13، شاب 14-17، بالغ 18-59، مسن 60+.',
  family?.helpAr);
for (const line of [
  'تعلّم أطفال 6–13 سنة بمعلم: ذكاء ومهارة شهريًا.',
  STRINGS.themes.school.summary,
  family?.helpAr ?? '',
]) ok('line under 12 words', words(line) < 12, `${words(line)} ${line}`);

// Numbers unchanged: stages still settle at 14/18/60 years.
ok('child boundary unchanged', lifeStageOfAge(13) === 'child' && lifeStageOfAge(14) === 'youth');
ok('adult boundary unchanged', lifeStageOfAge(17) === 'youth' && lifeStageOfAge(18) === 'adult');
ok('elder boundary unchanged', lifeStageOfAge(59) === 'adult' && lifeStageOfAge(60) === 'elder');
const inst = readFileSync('src/game/institutions.ts', 'utf8');
ok('school ages unchanged', inst.includes('age >= 6 && age <= 13'));

// 60 ticks stay sound.
let t = createFreshGameState(Date.UTC(2026, 11, 20, 12), 4242);
for (let i = 0; i < 60; i++) t = gameReducer(t, { type: 'TICK' } as never);
ok('60 ticks sound', Number.isFinite(t.gold) && t.population >= 0,
  `gold=${t.gold} pop=${t.population}`);

console.log(fail === 0 ? `v31905 OK ${pass}/${pass}` : `v31905 ${fail} FAILS`);
process.exit(fail === 0 ? 0 : 1);
