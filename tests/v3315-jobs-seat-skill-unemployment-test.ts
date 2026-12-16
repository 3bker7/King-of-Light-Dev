// V3.315 — jobs seat / skill / unemployment honesty: the one
// player view derives from real seated citizens (workerCounts),
// active CVs and earned practice, and declares that staffed
// capacity is not people, unemployment is not the seeker count,
// earned skill speeds production only (not hiring priority or
// promotion), and no job date or individual rejection reason is
// guaranteed/recorded. The labor tab no longer claims matching
// runs only at month start. No numbers or matching logic changed.
import { readFileSync } from 'node:fs';
import { GAME_VERSION } from '../src/game/updateGuard';
import { createFreshGameState } from '../src/game/gameState';
import {
  LABOR_REPLACEMENT_THRESHOLD,
  LABOR_TENURE_BONUS_MAX,
  LABOR_WAITING_BONUS_PER_MONTH,
  jobsSkillUnemploymentView,
} from '../src/game/laborOffice';
import {
  SKILL_LEVEL_MAX,
  SKILL_LEVEL_PER_MONTH,
  SKILL_MAX_PACE_BONUS,
  skillFactorForCitizen,
} from '../src/game/skills';
import type { Citizen, Cube } from '../src/game/types';

let pass = 0, fail = 0;
const ok = (c: boolean, n: string, d = '') => {
  c ? pass++ : (fail++, console.log('FAIL', n, d));
};
ok(/^V3\.\d+$/.test(GAME_VERSION), `version stamped V3.315 (${GAME_VERSION})`);
ok(LABOR_WAITING_BONUS_PER_MONTH === 2
  && LABOR_REPLACEMENT_THRESHOLD === 15
  && LABOR_TENURE_BONUS_MAX === 15,
  'matching numbers unchanged');
ok(SKILL_LEVEL_PER_MONTH === 4 && SKILL_LEVEL_MAX === 100
  && SKILL_MAX_PACE_BONUS === 0.5,
  'skill numbers unchanged');

const NOW = Date.UTC(2026, 11, 15, 12);
const fresh = createFreshGameState(NOW);
const TM = fresh.totalMonths;
const template = fresh.citizens[0];
const farmCube = fresh.cubes.find((c) => c.themeId === 'farm')!;
const shopCube = fresh.cubes.find(
  (c) => c.themeId === 'shop' && c.secondThemeId === null
)!;
const palaceCube = fresh.cubes.find((c) => c.themeId === 'palace')!;

function citizen(over: Partial<Citizen>): Citizen {
  return {
    ...template,
    spouseId: null,
    parentIds: null,
    jobCubeId: null,
    jobSlot: null,
    jobThemeId: null,
    employerId: null,
    skills: undefined,
    cvFiled: false,
    cvFiledMonth: null,
    birthMonth: TM - 30,
    ...over,
  };
}

// Founding kingdom: 10 seats required, 6 named workers seated,
// 4 vacant, nobody of working age unemployed or seeking. Vacant
// seats with no seekers are named, not promised to fill.
{
  const view = jobsSkillUnemploymentView(
    fresh.citizens, fresh.cubes, fresh.population, TM
  );
  const text = view.linesAr.join(' ');
  ok(view.counts.needed === 10 && view.counts.registered === 6
    && view.counts.vacant === 4 && view.counts.staffedCapacity === 6,
    'founding seats, seated workers and vacancy are real');
  ok(view.counts.workingAge === 6 && view.counts.unemployed === 0
    && view.seekers === 0 && view.crownWorkers === 6
    && view.privateWorkers === 0 && view.skilledWorkers === 0,
    'founding unemployment, seekers and skill are real');
  ok(text.includes('المطلوب 10 مقعد') && text.includes('الشاغر 4')
    && text.includes('سعة تشغيل مش عدد ناس')
    && text.includes('نسبة التشغيل 100٪'),
    'seat versus staffed-capacity distinction declared');
  ok(text.includes('المطابقة شغالة كل يوم وآخر الشهر')
    && text.includes('مش مطلع الشهر بس')
    && text.includes('المهارة المكتسبة بالممارسة مش داخلة في أولوية التعيين'),
    'daily matching and skill-not-hiring declared');
}

// Synthetic kingdom: a master farmer, a private shop worker, a
// senior seeker, a working-age seeker, a working-age unemployed
// citizen with no active CV, a child, and one stale job record.
// Unemployment (working age, no seat) must differ from seekers.
{
  const privateShop: Cube = { ...shopCube, privateOwnerId: 50 };
  const cubes = [farmCube, privateShop, palaceCube];
  const citizens = [
    citizen({
      id: 1, name: 'فلاح خبير', jobCubeId: farmCube.id, jobSlot: 0,
      jobThemeId: 'farm', skills: { farm: 25 },
    }),
    citizen({
      id: 2, name: 'عامل محل', jobCubeId: shopCube.id, jobSlot: 0,
      jobThemeId: 'shop', employerId: 50, skills: { shop: 3 },
    }),
    citizen({ id: 50, name: 'صاحب المحل', birthMonth: TM - 45 }),
    citizen({
      id: 3, name: 'باحث كبير', birthMonth: TM - 70,
      cvFiled: true, cvFiledMonth: TM - 5,
    }),
    citizen({
      id: 4, name: 'باحث', cvFiled: true, cvFiledMonth: TM - 3,
    }),
    citizen({ id: 5, name: 'عاطل بلا سيرة' }),
    citizen({ id: 6, name: 'طفل', birthMonth: TM - 10 }),
    citizen({
      id: 7, name: 'قيد قديم', jobCubeId: palaceCube.id, jobSlot: 0,
      jobThemeId: 'farm',
    }),
  ];
  const view = jobsSkillUnemploymentView(citizens, cubes, citizens.length, TM);
  const text = view.linesAr.join(' ');
  ok(view.counts.registered === 2 && view.crownWorkers === 1
    && view.privateWorkers === 1,
    'crown and private seated workers split from real seats');
  ok(view.skilledWorkers === 2 && view.masterWorkers === 1
    && skillFactorForCitizen(citizens[0], 'farm') === 1.5,
    'practiced and master workers derived; master pace is +50%');
  ok(view.counts.workingAge === 6 && view.counts.unemployed === 4
    && view.seekers === 2 && view.seniorSeekers === 1
    && view.unemployedWithoutCv === 3 && view.longestWaitMonths === 5,
    'unemployment differs from seekers; senior and no-CV named');
  ok(text.includes('العاطل والباحث مش نفس العدد')
    && text.includes('كبير السن ممكن يتعيّن')
    && text.includes('عاطل لسه سيرته مش نشطة'),
    'unemployment versus seeker limits declared');
  ok(text.includes('شهر شغل فعلي في المهنة بيزوّد 4 نقاط')
    && text.includes('الحد 100 بعد 25 شهر')
    && text.includes('مهنة جديدة تبدأ من صفر والمهارة القديمة محفوظة')
    && text.includes('مش ترقية ولا مكان أعلى ولا أولوية تعيين'),
    'skill growth, cap, new-trade and no-promotion declared');
  ok(view.counts.staleRecords === 1
    && text.includes('قيد عمل قديم ما عادش مكانًا حقيقيًا')
    && text.includes('مش محسوبين شغل'),
    'stale job record named and not counted as work');
  ok(text.includes('ما بيطلعش عشان منتظر أقدم منه')
    && text.includes('مفيش معاد مضمون لشغل')
    && text.includes('مفيش سبب رفض فردي مسجل'),
    'displacement bar and no guaranteed date/reason declared');
}

// The labor tab reads the one view for its card, CV list and
// roster, and no longer claims month-start-only distribution.
{
  const panel = readFileSync(
    new URL('../src/components/PalaceOfficesOverlay.tsx', import.meta.url),
    'utf8'
  );
  ok(panel.includes('الوظائف — مكان ومهارة وبطالة')
    && panel.includes('jobsSkillUnemploymentView(')
    && panel.includes('jobsView.linesAr.map')
    && panel.includes('const activeCvs = jobsView.cvs')
    && panel.includes('const workerCounts = jobsView.counts'),
    'labor tab reads the one view, its CVs and its counts');
  ok(!panel.includes('يجري التوزيع في مطلع كل شهر')
    && panel.includes('المطابقة شغالة كل يوم وآخر الشهر'),
    'month-start-only distribution wording fixed');
}

console.log(`${pass}/${pass + fail} jobs checks passed`);
if (fail > 0) process.exit(1);
