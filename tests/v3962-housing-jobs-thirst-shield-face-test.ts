// V3.962 — housing/jobs + thirst/shield claims re-verified by
// execution. Housing allocation is automatic in queue order,
// daily and on build, with no manual assignment and no
// guaranteed date; practice skill speeds production only and
// gives no promotion or hiring priority. Thirst is
// kingdom-level with no per-citizen record; the absence shield
// does not prevent deaths, disease or hunger and guarantees
// no departure prevention beyond its cap. Face defects fixed:
// the advisor recommended building one house per waiting
// family although one house holds five and families share;
// the water-shortage warning assembled one 14-word segment
// above the under-12-words law. No economy numbers changed.
import { readFileSync } from 'node:fs';
import { createFreshGameState } from '../src/game/gameState';
import { createSeededRng } from '../src/game/rng';
import { housingCapacityView, getHousingQueue } from '../src/game/housingOffice';
import { HOUSE_CAPACITY } from '../src/game/constants';
import { adviseFax } from '../src/game/advisor';
import {
  jobsSkillUnemploymentView, scoreCitizenForTheme,
} from '../src/game/laborOffice';
import { foodWaterStockView } from '../src/game/needs';
import { satisfactionMigrationView } from '../src/game/hudDetails';
import { absenceTimeShieldSettlementView } from '../src/game/absenceView';
import { STRINGS } from '../src/game/strings';
import { GAME_VERSION } from '../src/game/updateGuard';

let pass = 0, fail = 0;
const check = (name: string, cond: boolean, detail = '') => {
  cond ? pass++ : fail++;
  console.log(`${cond ? 'PASS' : 'FAIL'}  ${name}${cond ? '' : ` ${detail}`}`);
};
const words = (s: string) => s.split(/\s+/).filter(Boolean).length;
const segmentsUnder12 = (lines: string[]) =>
  lines.flatMap((l) => l.split('\n')).every((s) => words(s) < 12);
const fresh: any = createFreshGameState(
  Date.UTC(2026, 11, 18, 12), 11, createSeededRng(11));

// Housing face: automatic order, sharing, no guaranteed date.
const housing = housingCapacityView(
  fresh.citizens, fresh.cubes, fresh.totalMonths);
check('housing declares daily and on-build allocation in order',
  housing.linesAr.includes('التخصيص يومي وعند البناء، بالترتيب.'),
  housing.linesAr.join(' | '));
check('housing declares families share, not one house each',
  housing.linesAr.includes('كذا أسرة ممكن تسكن معًا، مش أسرة لكل بيت.'));
check('housing declares no guaranteed date',
  housing.linesAr.includes('مفيش معاد مضمون للسكن.'));
check('housing segments under 12 words',
  segmentsUnder12(housing.linesAr));

// Face defect 1: advisor must not demand one house per family.
// Execution: two waiting families of two fit one house of five.
const citizens = fresh.citizens.map((c: any, i: number) =>
  i < 3
    ? { ...c, homeCubeId: null, hotelCubeId: null, spouseId: null,
        housingRequestMonth: fresh.totalMonths }
    : c);
const queue = getHousingQueue(citizens, fresh.totalMonths, fresh.cubes);
const waitingPeople = queue.reduce(
  (sum: number, item: any) => sum + item.householdSize, 0);
check('two waiting families fit one house by execution',
  queue.length === 2 && waitingPeople <= HOUSE_CAPACITY,
  `queue=${queue.length} people=${waitingPeople} cap=${HOUSE_CAPACITY}`);
const advice = adviseFax(
  { id: 'x', office: 'housing', month: fresh.totalMonths,
    textAr: 'إسكان', status: 'unread' } as any,
  { ...fresh, citizens });
check('advisor does not recommend one house per family',
  !advice.recommendationAr.includes('بيت لكل أسرة') &&
    !advice.recommendationAr.includes(`${queue.length} بيت`),
  advice.recommendationAr);
check('advisor recommends houses enough for the waiting',
  advice.recommendationAr.includes('بيوت تكفي المنتظرين'),
  advice.recommendationAr);
const advisorSrc = readFileSync('src/game/advisor.ts', 'utf8');
check('no face demands a house for each family',
  !advisorSrc.includes('بيتاً لكل أسرة') &&
    !advisorSrc.includes('بيت لكل أسرة منتظرة'));

// Jobs execution: practice skill gives no hiring priority.
const base = fresh.citizens[0];
const noSkill = { ...base, jobCubeId: null, employerId: null,
  cvFiled: true, cvFiledMonth: fresh.totalMonths, skills: {} };
check('practice skill does not change hiring score',
  scoreCitizenForTheme(noSkill, 'farm', fresh.totalMonths) ===
    scoreCitizenForTheme(
      { ...noSkill, skills: { farm: 25 } }, 'farm', fresh.totalMonths));
const jobs = jobsSkillUnemploymentView(
  fresh.citizens, fresh.cubes, fresh.population, fresh.totalMonths);
check('jobs declares skill is no promotion or priority',
  jobs.linesAr.includes('المهارة تسرّع الإنتاج؛ مش ترقية ولا أولوية تعيين.'),
  jobs.linesAr.join(' | '));
check('jobs declares no guaranteed job date',
  jobs.linesAr.includes('مفيش معاد مضمون لشغل.'));
check('jobs segments under 12 words', segmentsUnder12(jobs.linesAr));

// Thirst execution: kingdom-level draw, no per-citizen record.
const fw = foodWaterStockView(fresh);
check('daily water draw is floor(population/2) or zero w/o well',
  fw.dailyWaterUnits === 0 ||
    fw.dailyWaterUnits === Math.floor(fresh.population / 2),
  `draw=${fw.dailyWaterUnits} pop=${fresh.population}`);
check('no citizen carries a thirst record',
  fresh.citizens.every((c: any) => !('thirst' in c)));
check('face declares kingdom-level thirst, no per-citizen record',
  fw.linesAr.some((l: string) =>
    l.includes('العطش على مستوى المملكة كلها') &&
    l.includes('مفيش سجل عطش لكل مواطن لوحده')),
  fw.linesAr.join(' | '));
check('food/water segments under 12 words',
  segmentsUnder12(fw.linesAr));

// Face defect 2: water warning segments under 12 words.
for (const days of [0, 1, 3]) {
  const warning = STRINGS.toasts.waterShortageWarning(days);
  check(`water warning ${days}d segments under 12 words`,
    segmentsUnder12([warning]), warning);
}
const toasts = readFileSync('src/components/Toasts.tsx', 'utf8');
check('toast display preserves breaks',
  toasts.includes('whitespace-pre-line'));

// Shield face: no guaranteed departure prevention.
const mig = satisfactionMigrationView(fresh);
check('no face guarantees departure prevention',
  !mig.linesAr.some((l: string) =>
    l.includes('محدش هيمشي') || l.includes('مفيش حد هيرحل')));
check('migration segments under 12 words',
  segmentsUnder12(mig.linesAr));
const report: any = {
  elapsedSeconds: 3600, wasCapped: false, payrollPaid: 0,
  arrearsAdded: 0, goldEarnedByShops: 0,
  absence: {
    trusted: true, rawElapsedSeconds: 3600,
    declarationAr: 'وقت موثق.', productionSeconds: 3600,
    dailySettlements: 1, monthlySettlements: 0,
    goldDelta: 0, silverDelta: 0, dailyWagePaidSilver: 0,
    arrearsDeltaSilver: 0, privateWagePaidSilver: 0,
    privateArrearsDeltaSilver: 0,
    shieldedDefections: 3, shieldFloor: 30, shieldUntilDay: 12,
    chainTradeQty: 0, reputationDelta: 0,
  },
};
const av = absenceTimeShieldSettlementView(report);
check('shield declares deaths/disease/hunger not prevented',
  av.linesAr.some((l: string) =>
    l.includes('ما بيمنعش الوفيات ولا المرض ولا الجوع')),
  av.linesAr.join(' | '));
check('absence segments under 12 words', segmentsUnder12(av.linesAr));

const [vmaj962, vmin962] = GAME_VERSION.replace('V', '').split('.').map(Number);
check('version bumped', vmaj962 > 3 || (vmaj962 === 3 && vmin962 >= 962), GAME_VERSION);
console.log(fail ? `${fail} FAIL (${pass} pass)` : `v3962 ok ${pass}/${pass}`);
process.exit(fail ? 1 : 0);
