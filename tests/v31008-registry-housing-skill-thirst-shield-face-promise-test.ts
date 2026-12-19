// V3.1008 — registry/housing/skill + thirst/shield claims
// re-verified by execution: deceased monthsWorked is always
// written 0 and never displayed (no lifetime work record),
// housing has no guaranteed date, practice skill does not
// change the hiring score; thirst is kingdom-level (daily
// draw floor(population/2) through a standing well, no
// per-citizen thirst record) and the absence shield freezes
// defection only, never deaths, disease or hunger. Face
// defects: the housing fax showed queue/wait with no
// no-guaranteed-date declaration beside it, the work
// conversation tip promised a visible skill difference with
// no production-only limit, the migration shield-floor line
// and the return-shield line carried no deaths/disease/
// hunger limit beside them. No economy numbers changed.
import { readFileSync, readdirSync } from 'node:fs';
import { createFreshGameState } from '../src/game/gameState';
import { createSeededRng } from '../src/game/rng';
import { housingCapacityView } from '../src/game/housingOffice';
import { scoreCitizenForTheme } from '../src/game/laborOffice';
import { adviseFax } from '../src/game/advisor';
import { foodWaterStockView } from '../src/game/needs';
import { satisfactionMigrationView } from '../src/game/hudDetails';
import { absenceTimeShieldSettlementView } from '../src/game/absenceView';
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
const offices = readFileSync(
  'src/components/PalaceOfficesOverlay.tsx', 'utf8');
check('registers declare lifetime work unrecorded',
  offices.includes('مدة عمل العمر كلها مش مسجلة عندنا.')
  && offices.includes('آخر عمل معروف بس، مش مدة عمل.'));

// Housing/skill execution pins.
const housing = housingCapacityView(
  fresh.citizens, fresh.cubes, fresh.totalMonths);
check('housing declares no guaranteed date',
  housing.linesAr.includes('مفيش معاد مضمون للسكن.'),
  housing.linesAr.join(' | '));
const base = fresh.citizens[0];
const noSkill = { ...base, jobCubeId: null, employerId: null,
  cvFiled: true, cvFiledMonth: fresh.totalMonths, skills: {} };
const skilled = { ...noSkill, skills: { farm: 25 } };
check('practice skill does not change hiring score',
  scoreCitizenForTheme(noSkill, 'farm', fresh.totalMonths) ===
    scoreCitizenForTheme(skilled, 'farm', fresh.totalMonths));
const card = readFileSync('src/components/CitizenCard.tsx', 'utf8');
check('citizen card declares skill production-only',
  card.includes('المهارة تسرّع الإنتاج بس؛ مش ترقية ولا أولوية تعيين.'));

// Housing fax: queue/wait must carry the no-date limit beside it.
const applicant: any = {
  ...fresh.citizens[0], id: 9001, familyId: 99001, spouseId: null,
  parentIds: [], jobCubeId: null, jobThemeId: null,
  housingRequestMonth: 0,
};
const faxState: any = { ...fresh, citizens: [...fresh.citizens, applicant] };
const advice = adviseFax(
  { id: 'fx-h', month: 1, office: 'housing', textAr: 'طابور إسكان', status: 'unread' } as any,
  faxState);
check('housing fax declares no guaranteed date beside queue',
  !advice.resolved
  && (advice.dataAr.includes('طابور إسكان')
    && advice.dataAr.includes('بلا معاد مضمون')
    && advice.recommendationAr.includes('بيوت')),
  `${advice.dataAr} | ${advice.recommendationAr}`);
check('housing fax segments under 12 words',
  segmentsUnder12(advice.dataAr)
  && segmentsUnder12(advice.recommendationAr),
  `${advice.dataAr} | ${advice.recommendationAr}`);

// Work conversation tip: skill difference must name its limit.
const strings = readFileSync('src/game/strings.ts', 'utf8');
check('work tip declares skill production-only, no promotion',
  !strings.includes('استمر وسترى الفرق')
  && strings.includes('تسرّع الإنتاج بس، مش ترقية'));

// Thirst execution: kingdom-level draw, no per-citizen record.
const fw = foodWaterStockView(fresh);
check('daily water draw is floor(population/2) or zero w/o well',
  fw.dailyWaterUnits === 0
  || fw.dailyWaterUnits === Math.floor(fresh.population / 2),
  `draw=${fw.dailyWaterUnits} pop=${fresh.population}`);
check('no citizen carries a thirst record',
  fresh.citizens.every((c: any) => !('thirst' in c)));
check('face declares kingdom-level thirst, no individual record',
  fw.linesAr.some((l) => l.includes('العطش على مستوى المملكة كلها'))
  && fw.linesAr.some((l) =>
    l.includes('مفيش سجل عطش لكل مواطن لوحده')));

// Shield floor line in migration view carries its limit beside it.
const shieldedState: any = {
  ...fresh, absenceShieldUntilDay: fresh.day + 5,
  absenceShieldFloor: Math.max(1, fresh.population - 2),
};
const mig = satisfactionMigrationView(shieldedState);
const migJoined = mig.linesAr.join('\n');
const floorIdx = migJoined.indexOf('درع الغياب مانع النزول تحت');
check('migration shield-floor line declares deaths/disease/hunger limit',
  floorIdx >= 0
  && migJoined.slice(floorIdx, floorIdx + 120)
    .includes('ما بيمنعش الوفيات والمرض والجوع'),
  migJoined.slice(Math.max(0, floorIdx), floorIdx + 160));
check('migration lines segments under 12 words',
  mig.linesAr.every((l) => segmentsUnder12(l)),
  mig.linesAr.filter((l) => !segmentsUnder12(l)).join(' | '));

// Return-shield line carries its limit beside it.
const away = absenceTimeShieldSettlementView({
  elapsedSeconds: 3600, wasCapped: false,
  absence: {
    rawElapsedSeconds: 3600, trusted: true, dailySettlements: 1,
    monthlySettlements: 0, shieldedDefections: 0,
    shieldFloor: 30, shieldUntilDay: fresh.day + 5,
    reputationDelta: 0, chainTradeQty: 0,
  },
} as any);
const awayJoined = away.linesAr.join('\n');
const returnIdx = awayJoined.indexOf('درع العودة:');
check('return-shield line declares deaths/disease/hunger limit',
  returnIdx >= 0
  && awayJoined.slice(returnIdx, returnIdx + 260)
    .includes('ما بيمنعش الوفيات والمرض والجوع'),
  awayJoined.slice(Math.max(0, returnIdx), returnIdx + 300));
check('absence lines segments under 12 words',
  away.linesAr.every((l) => segmentsUnder12(l)),
  away.linesAr.filter((l) => !segmentsUnder12(l)).join(' | '));

const versionNum = Number(GAME_VERSION.replace('V3.', ''));
check('version at least V3.1008', versionNum >= 1008, GAME_VERSION);
console.log(fail ? `${fail} FAIL (${pass} pass)` : `v31008 ok ${pass}/${pass}`);
process.exit(fail ? 1 : 0);
