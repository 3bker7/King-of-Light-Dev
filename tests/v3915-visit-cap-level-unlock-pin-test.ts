// V3.915 — two claims verified by execution and pinned:
// (1) Visit cap 28 + local movement simulation are declared on
//     the visit strip itself; no promise of all citizens or a
//     live coordinate stream.
// (2) Content unlocks stop at level 2 while XP continues, and
//     the level face declares exactly that; no unlocks promised
//     beyond level 2 (story chapter 3 at level 3 is real).
import { readFileSync } from 'node:fs';
import {
  MAX_PUBLISHED_APPEARANCES, visitDisplayedPeopleCount, visitTruth,
} from '../src/game/kingdomShape';
import {
  MAX_MAIN_OBJECTIVE_LEVEL, levelXpUnlockView, mainObjectiveLevelFromState,
} from '../src/game/personalGoals';
import { GAME_VERSION } from '../src/game/updateGuard';

let pass = 0, fail = 0;
const ok = (c: boolean, n: string, d = '') => {
  c ? pass++ : (fail++, console.log('FAIL', n, d));
};
ok(Number(GAME_VERSION.replace('V3.','')) >= 915, `version at least V3.915 (${GAME_VERSION})`);

// (1) Execution cap is 28 and the strip declares cap + simulation.
ok(MAX_PUBLISHED_APPEARANCES === 28, 'visit appearance cap is 28');
const shapeSrc = readFileSync('src/game/kingdomShape.ts', 'utf8');
ok(shapeSrc.includes('لحد أداء الزيارة'), 'strip declares visit performance cap');
ok(shapeSrc.includes('الباقي لا يُمثَّل بصمت'), 'strip declares rest not silently represented');
ok(shapeSrc.includes('حركة السكان للعرض في الزيارة'), 'strip declares movement is visit simulation');
ok(shapeSrc.includes('وليست إحداثياتهم الحية'), 'strip declares not live coordinates');
const truth = visitTruth(null, { registryPopulation: 100 });
ok(truth.noticesAr.some((l) => l.includes('للعرض في الزيارة')),
  'executed visitTruth carries simulation notice', truth.noticesAr.join(' | '));
ok(visitDisplayedPeopleCount(null, 100) === 0,
  'no published land means nobody drawn in invented places');

// (2) Unlocks stop at 2 in execution and on the face.
ok(MAX_MAIN_OBJECTIVE_LEVEL === 2, 'main objectives stop at level 2');
ok(mainObjectiveLevelFromState({ level: 1, personalGoal: { level: 5 } }) === 2,
  'XP level 5 still sees main-objective level 2');
const view = levelXpUnlockView({
  level: 1,
  personalGoal: { level: 5, xp: 0, totalXp: 1500, landsXpWatermark: 0 },
  cubes: [],
} as never);
ok(view.level === 5 && view.mainObjectiveLevel === 2,
  'level number continues past unlock cap');
ok(view.linesAr.includes('مفيش مبنى فوق المستوى 2.'),
  'face declares no building above level 2');
ok(view.linesAr.includes('الأهداف الرئيسية للمستويين 1 و2.'),
  'face declares main objectives only levels 1-2');
ok(view.linesAr.includes('مستوى خبرتك يكمل بعدها.'),
  'face declares number and XP continue');
ok(view.linesAr.includes('الفصل الثالث عند المستوى 3.'),
  'face declares story chapter 3 at level 3');
ok(!view.linesAr.some((l) => /يفتح.*مستوى [3-9]|مباني المستوى [3-9]/.test(l)),
  'face promises no building unlocks beyond level 2');

console.log(`v3915: ${pass} pass, ${fail} fail`);
if (fail) process.exit(1);
