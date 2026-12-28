// V3.2763 — health card gender agreement (dev only).
// Instinct clinic sim 2026-12-27: ندى الفقيه card showed
// masculine «بنيته/سكنه». computeHealthView wrote every
// factor masculine regardless of citizen.gender.
// Fix: female factors read بنيتها/غذاؤها/سنّها/يأويها/
// تحمل/أعراضها/مريضة/حالتها; male text unchanged; scores
// identical for both. Public V0.08 untouched; Ahmed
// device proof owed.
import { readFileSync } from 'node:fs';
import { createFreshGameState } from '../src/game/gameState';
import { computeHealthView, DISEASES } from '../src/game/health';
import { GAME_VERSION } from '../src/game/updateGuard';

let pass = 0, fail = 0;
const ok = (n: string, c: boolean, d = '') => {
  c ? pass++ : fail++;
  console.log(`${c ? 'PASS' : 'FAIL'} ${n}${c ? '' : ' ' + d}`);
};

ok('version at least V3.2763',
  Number(GAME_VERSION.replace('V3.', '')) >= 2763, GAME_VERSION);
ok('guard in curated list',
  readFileSync('scripts/run-tests.mjs', 'utf8')
    .includes("'tests/v32763-health-gender-agreement-test.ts'"));

const TM = 200;
const template = createFreshGameState(21).citizens[0];
const mk = (gender: 'm' | 'f'): any => ({
  ...template, gender, spouseId: null, parentIds: null,
  jobCubeId: null, jobSlot: null, jobThemeId: null,
  employerId: null, homeCubeId: null, hotelCubeId: null,
  householdId: 1, wealth: 0, memories: [],
  illness: { diseaseId: DISEASES[0].id, stage: 2, sinceMonth: TM - 2 },
  needHistory7: [20, 20, 20, 20, 20, 20, 20],
  attrs: { ...template.attrs, health: 79 },
  birthMonth: TM - 360,
});
const female = computeHealthView(mk('f'), TM, []);
const male = computeHealthView(mk('m'), TM, []);
const fText = female.factorsAr.join(' | ');
const mText = male.factorsAr.join(' | ');

ok('female constitution feminine', fText.includes('بنيتها الأساسية 79'), fText);
ok('female food feminine', fText.includes('غذاؤها الأخير ضعيف'), fText);
ok('female shelter feminine', fText.includes('بلا سكن يأويها'), fText);
ok('female illness feminine',
  fText.includes('مريضة بـ') || fText.includes('تحمل '), fText);
ok('no masculine pronouns on female card',
  !/بنيته\s|غذاؤه\s|يأويه\s|أعراضه\s|حالته\s/.test(fText), fText);
ok('male text unchanged',
  mText.includes('بنيته الأساسية 79') && mText.includes('غذاؤه الأخير ضعيف'), mText);
ok('score identical both genders', female.score === male.score,
  `${female.score}/${male.score}`);
ok('every factor under 12 words',
  female.factorsAr.every((f) => f.split(/\s+/).length < 12), fText);

console.log(`\n${pass} pass, ${fail} FAIL`);
if (fail > 0) process.exit(1);
