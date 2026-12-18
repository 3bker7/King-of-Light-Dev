// V3.978 — civil-registry work history + housing/skill claims
// re-verified by execution: deceased monthsWorked is always
// written 0 and never displayed, so no lifetime work duration
// or service years exist to show; housing allocation is
// automatic in queue order daily and on build with no manual
// assignment and no guaranteed date; practice skill does not
// change the hiring score and only speeds production. Face
// defects: the registry view showed work state and the
// separate deceased record with no declaration that lifetime
// work duration is unrecorded, and the citizen-card skills
// section showed level + practice months with no declaration
// beside them that skill is no promotion or hiring priority.
// No economy numbers changed.
import { readFileSync, readdirSync } from 'node:fs';
import { createFreshGameState } from '../src/game/gameState';
import { createSeededRng } from '../src/game/rng';
import { civilRegistryView } from '../src/game/hudDetails';
import { housingCapacityView } from '../src/game/housingOffice';
import { arrivalCampCardLinesAr } from '../src/game/arrivalCamp';
import {
  jobsSkillUnemploymentView, scoreCitizenForTheme,
} from '../src/game/laborOffice';
import { formatCitizenCardSkills } from '../src/game/skills';
import { GAME_VERSION } from '../src/game/updateGuard';

let pass = 0, fail = 0;
const check = (name: string, cond: boolean, detail = '') => {
  cond ? pass++ : fail++;
  console.log(`${cond ? 'PASS' : 'FAIL'}  ${name}${cond ? '' : ` ${detail}`}`);
};
const words = (s: string) => s.split(/\s+/).filter(Boolean).length;
const segmentsUnder12 = (s: string) =>
  s.split('\n').every((seg) => words(seg) < 12);
const fresh: any = createFreshGameState(
  Date.UTC(2026, 11, 18, 12), 11, createSeededRng(11));

// Registry execution: monthsWorked zero, undisplayed anywhere.
const mortality = readFileSync('src/game/mortality.ts', 'utf8');
check('deceased monthsWorked always written zero',
  mortality.includes('monthsWorked: 0'));
const displayedIn = readdirSync('src/components')
  .filter((f) => f.endsWith('.tsx'))
  .filter((f) =>
    readFileSync(`src/components/${f}`, 'utf8').includes('monthsWorked'));
check('monthsWorked not displayed in any component',
  displayedIn.length === 0, displayedIn.join(','));
const registry = civilRegistryView(fresh);
check('registry declares lifetime work duration unrecorded',
  registry.linesAr.some((l: string) =>
    l.includes('مدة عمل العمر كلها مش مسجلة عندنا.')),
  registry.linesAr.join(' | '));
check('registry declares last job only, no service years',
  registry.linesAr.some((l: string) =>
    l.includes('آخر عمل معروف بس، مش سنين خدمة.')),
  registry.linesAr.join(' | '));
check('registry lines under 12 words per segment',
  registry.linesAr.every(segmentsUnder12),
  registry.linesAr.filter((l: string) => !segmentsUnder12(l)).join(' | '));

// Housing execution/face: automatic order, no guaranteed date.
const housing = housingCapacityView(
  fresh.citizens, fresh.cubes, fresh.totalMonths);
check('housing declares daily on-build allocation in order',
  housing.linesAr.includes('التخصيص يومي وعند البناء، بالترتيب.'),
  housing.linesAr.join(' | '));
check('housing declares no guaranteed date',
  housing.linesAr.includes('مفيش معاد مضمون للسكن.'),
  housing.linesAr.join(' | '));
const camp = arrivalCampCardLinesAr(2, []);
check('camp declares office allocation in order',
  camp.includes('مكتب الإسكان يخصصه بالترتيب لأول طلب مناسب.'));
check('housing lines under 12 words',
  housing.linesAr.every((l: string) => words(l) < 12),
  housing.linesAr.filter((l: string) => words(l) >= 12).join(' | '));

// Skill execution: practice gives no hiring priority.
const base = fresh.citizens[0];
const noSkill = { ...base, jobCubeId: null, employerId: null,
  cvFiled: true, cvFiledMonth: fresh.totalMonths, skills: {} };
const skilled = { ...noSkill, skills: { farm: 25 } };
check('practice skill does not change hiring score',
  scoreCitizenForTheme(noSkill, 'farm', fresh.totalMonths) ===
    scoreCitizenForTheme(skilled, 'farm', fresh.totalMonths));
check('citizen card skill rows are real practice months',
  formatCitizenCardSkills(skilled).some(
    (r) => r.themeId === 'farm' && r.practiceMonths === 25));
const jobs = jobsSkillUnemploymentView(
  fresh.citizens, fresh.cubes, fresh.population, fresh.totalMonths);
check('jobs declares skill is no promotion or priority',
  jobs.linesAr.includes('المهارة تسرّع الإنتاج؛ مش ترقية ولا أولوية تعيين.'),
  jobs.linesAr.join(' | '));
const card = readFileSync('src/components/CitizenCard.tsx', 'utf8');
check('citizen card skills declare no promotion or priority',
  card.includes('المهارة تسرّع الإنتاج بس؛ مش ترقية ولا أولوية تعيين.'));
check('jobs lines under 12 words',
  jobs.linesAr.every((l: string) => words(l) < 12),
  jobs.linesAr.filter((l: string) => words(l) >= 12).join(' | '));

check('version at least V3.978',
  Number(GAME_VERSION.replace('V3.', '')) >= 978, GAME_VERSION);
console.log(fail ? `${fail} FAIL (${pass} pass)` : `v3978 ok ${pass}/${pass}`);
process.exit(fail ? 1 : 0);
