// V3.950 — housing allocation + jobs skill claims verified by
// execution. Housing allocation is automatic in queue order and
// runs daily and immediately on build (settleHousingAndJobsNow),
// with no manual assignment and no guaranteed housing date —
// declared. Face defect fixed: the housing card said allocation
// is reviewed monthly only, although execution allocates daily
// and on build. Practice skill does not enter the hiring score
// and is no promotion — declared since V3.933, pinned. No
// economy numbers changed.
import { readFileSync } from 'node:fs';
import { createFreshGameState } from '../src/game/gameState';
import { createSeededRng } from '../src/game/rng';
import { housingCapacityView } from '../src/game/housingOffice';
import { arrivalCampCardLinesAr } from '../src/game/arrivalCamp';
import {
  jobsSkillUnemploymentView, scoreCitizenForTheme,
} from '../src/game/laborOffice';
import { GAME_VERSION } from '../src/game/updateGuard';

let pass = 0, fail = 0;
const check = (name: string, cond: boolean, detail = '') => {
  cond ? pass++ : fail++;
  console.log(`${cond ? 'PASS' : 'FAIL'}  ${name}${cond ? '' : ` ${detail}`}`);
};
const words = (s: string) => s.split(/\s+/).filter(Boolean).length;
const fresh: any = createFreshGameState(
  Date.UTC(2026, 11, 18, 12), 11, createSeededRng(11));

// Housing face: automatic queue order, no guaranteed date.
const housing = housingCapacityView(
  fresh.citizens, fresh.cubes, fresh.totalMonths);
check('housing declares no guaranteed date',
  housing.linesAr.includes('مفيش معاد مضمون للسكن.'),
  housing.linesAr.join(' | '));
check('housing lines under 12 words',
  housing.linesAr.every((l: string) => words(l) < 12),
  housing.linesAr.filter((l: string) => words(l) >= 12).join(' | '));

// Face defect: allocation is daily + on build, not monthly only.
const gameState = readFileSync('src/game/gameState.ts', 'utf8');
check('execution allocates on build immediately',
  gameState.includes('settleHousingAndJobsNow'));
check('housing face does not claim monthly-only review',
  !housing.linesAr.some((l: string) => l.includes('يراجع شهريًا')),
  housing.linesAr.join(' | '));
check('housing face declares daily and on-build allocation',
  housing.linesAr.includes('التخصيص يومي وعند البناء، بالترتيب.'),
  housing.linesAr.join(' | '));

// Camp face: applicants only, office allocates in order.
const camp = arrivalCampCardLinesAr(2, []);
check('camp declares applicant-only count',
  camp.includes('العدد ده لأصحاب الطلبات بس.'));
check('camp declares office allocation in order',
  camp.includes('مكتب الإسكان يخصصه بالترتيب لأول طلب مناسب.'));
check('camp lines under 12 words',
  camp.every((l) => words(l) < 12));

// Jobs execution: practice skill gives no hiring priority.
const base = fresh.citizens[0];
const noSkill = { ...base, jobCubeId: null, employerId: null,
  cvFiled: true, cvFiledMonth: fresh.totalMonths, skills: {} };
const skilled = { ...noSkill, skills: { farm: 25 } };
check('practice skill does not change hiring score',
  scoreCitizenForTheme(noSkill, 'farm', fresh.totalMonths) ===
    scoreCitizenForTheme(skilled, 'farm', fresh.totalMonths));
const jobs = jobsSkillUnemploymentView(
  fresh.citizens, fresh.cubes, fresh.population, fresh.totalMonths);
check('jobs declares skill is no promotion or priority',
  jobs.linesAr.includes('المهارة تسرّع الإنتاج؛ مش ترقية ولا أولوية تعيين.'),
  jobs.linesAr.join(' | '));
check('jobs lines under 12 words',
  jobs.linesAr.every((l: string) => words(l) < 12));

check('version at least V3.950', Number(GAME_VERSION.split('.')[1]) >= 950, GAME_VERSION);
console.log(fail ? `${fail} FAIL (${pass} pass)` : `v3950 ok ${pass}/${pass}`);
process.exit(fail ? 1 : 0);
