// V3.1029 — monthly/login + registry/housing/skill face
// promises re-verified by execution. Completing a monthly
// goal only readies it; the press pays a game grant at zero
// treasury cost; login recording is on the device, not
// official presence confirmation. Deceased monthsWorked is
// always written 0 and never displayed; housing has no
// guaranteed date; practice skill does not change the
// hiring score. Face defects: diamond-store goal lines
// read as bare equalities («= 2 ماس») with no claim-press
// limit beside them, and advisor housing-queue lines showed
// queue/wait with no no-guaranteed-date declaration beside
// them. No economy numbers changed, no Firebase.
import { readFileSync, readdirSync } from 'node:fs';
import {
  createOpenGoalsState, recordOpenGoalEvent, claimOpenGoalReward,
  openGoalPeriodKeys, openGoalRewardCostSilver,
  monthlyRewardsView, loginDayHourView,
} from '../src/game/openGoals';
import { diamondBalanceView } from '../src/game/diamondBalance';
import { createFreshGameState } from '../src/game/gameState';
import { createSeededRng } from '../src/game/rng';
import { housingCapacityView } from '../src/game/housingOffice';
import { jobsSkillUnemploymentView, scoreCitizenForTheme } from '../src/game/laborOffice';
import { GAME_VERSION } from '../src/game/updateGuard';

let pass = 0, fail = 0;
const check = (name: string, cond: boolean, detail = '') => {
  cond ? pass++ : fail++;
  console.log(`${cond ? 'PASS' : 'FAIL'}  ${name}${cond ? '' : ` ${detail}`}`);
};
const src = (p: string) => readFileSync(new URL(`../${p}`, import.meta.url), 'utf8');
const words = (s: string) => s.split(/\s+/).filter(Boolean).length;
const segmentsUnder12 = (s: string) =>
  s.split('\n').every((seg) => words(seg) < 12);
const now = Date.now();
const keys = openGoalPeriodKeys(now);

// Monthly execution: completion readies only, press pays grant.
const loginDays = Array.from({ length: 22 }, (_, i) =>
  `${keys.monthKey}-${String(i + 1).padStart(2, '0')}`);
if (!loginDays.includes(keys.dayKey)) loginDays[21] = keys.dayKey;
const before = {
  ...createOpenGoalsState(),
  dayKey: keys.dayKey, weekKey: keys.weekKey, monthKey: keys.monthKey,
  collectedMonth: 35000, loginDaysMonth: loginDays,
  lastGoalMs: now, accountCreatedMs: now - 86400000,
};
const recorded = recordOpenGoalEvent(before, { employed: 0 }, now);
check('monthly completion pays nothing by itself',
  recorded.reward.coins === 0 && recorded.reward.goldPerCitizen === 0 &&
    recorded.reward.diamonds === 0);
check('monthly completion only readies the goal',
  recorded.goals.ready.includes(`collect-month35:${keys.monthKey}`));
const pressed = claimOpenGoalReward(
  recorded.goals, `collect-month35:${keys.monthKey}`, now);
check('monthly press pays grant at zero treasury cost',
  pressed.status === 'paid' && pressed.reward.coins === 5 &&
    pressed.reward.goldPerCitizen === 45 &&
    openGoalRewardCostSilver(pressed.reward, 36, 1000) === 0);

// Monthly/login faces declare press, grant, device recording.
const monthly = monthlyRewardsView(recorded.goals, 0, now);
check('monthly face declares press and grant',
  monthly.linesAr.includes('الإكمال لوحده مش بيصرف.') &&
    monthly.linesAr.includes('اضغط «استلم الجائزة» بنفسك.') &&
    monthly.linesAr.includes('المنحة مش بتتخصم من الخزينة.') &&
    monthly.linesAr.every(segmentsUnder12));
check('monthly face declares login on device, not official',
  monthly.linesAr.includes('تسجيل أيام الدخول على جهازك بس.') &&
    monthly.linesAr.includes('مش تأكيد رسمي لحضورك.'));
const login = loginDayHourView(recorded.goals, 0, now);
check('login face declares device recording, not official',
  login.linesAr.includes('التسجيل على جهازك بس.') &&
    login.linesAr.includes('مش تأكيد رسمي لحضورك.') &&
    login.linesAr.every(segmentsUnder12));

// Diamond goal lines name the claim press beside the reward.
const diamonds = diamondBalanceView(0);
check('diamond monthly line names claim press',
  diamonds.linesAr.includes('جمع 50000 ودخول 18 يوم: 2 ماس عند الاستلام.') &&
    !diamonds.linesAr.some((l) => l.includes('= 2 ماس')));
check('diamond trade/invest lines name claim press',
  diamonds.linesAr.includes('تجارة 250 لاعب بالشهر: 3 ماس عند الاستلام.') &&
    diamonds.linesAr.includes('استثمار 2000 ذهب: ماسة عند الاستلام.') &&
    diamonds.linesAr.every(segmentsUnder12));

// Registry execution: monthsWorked zero, undisplayed anywhere.
const mortality = src('src/game/mortality.ts');
check('deceased monthsWorked always written zero',
  mortality.includes('monthsWorked: 0'));
const displayedIn = readdirSync(new URL('../src/components', import.meta.url))
  .filter((f) => f.endsWith('.tsx'))
  .filter((f) => src(`src/components/${f}`).includes('monthsWorked'));
check('monthsWorked not displayed in any component',
  displayedIn.length === 0, displayedIn.join(','));
const offices = src('src/components/PalaceOfficesOverlay.tsx');
check('registers declare lifetime work unrecorded',
  offices.includes('مدة عمل العمر كلها مش مسجلة عندنا.') &&
    offices.includes('آخر عمل معروف بس، مش مدة عمل.'));

// Housing/jobs/skill execution pins.
const fresh: any = createFreshGameState(
  Date.UTC(2026, 11, 18, 12), 11, createSeededRng(11));
const housing = housingCapacityView(
  fresh.citizens, fresh.cubes, fresh.totalMonths);
check('housing view declares no guaranteed date',
  housing.linesAr.includes('مفيش معاد مضمون للسكن.') &&
    housing.linesAr.every(segmentsUnder12));
const jobs = jobsSkillUnemploymentView(
  fresh.citizens, fresh.cubes, fresh.citizens.length, fresh.totalMonths);
check('jobs view declares skill limit and no guaranteed date',
  jobs.linesAr.includes('المهارة تسرّع الإنتاج؛ مش ترقية ولا أولوية تعيين.') &&
    jobs.linesAr.includes('مفيش معاد مضمون لشغل.') &&
    jobs.linesAr.every(segmentsUnder12));
const base = fresh.citizens[0];
const noSkill = { ...base, jobCubeId: null, employerId: null,
  cvFiled: true, cvFiledMonth: fresh.totalMonths, skills: {} };
const skilled = { ...noSkill, skills: { farm: 25 } };
check('practice skill does not change hiring score',
  scoreCitizenForTheme(noSkill, 'farm', fresh.totalMonths) ===
    scoreCitizenForTheme(skilled, 'farm', fresh.totalMonths));

// Advisor housing lines declare no guaranteed date beside queue.
const advisor = src('src/game/advisor.ts');
check('advisor priority housing line declares no guaranteed date',
  advisor.includes('أسرة تنتظر سكناً منذ شهور، ومفيش معاد مضمون') &&
    advisor.includes('طابور الإسكان وصل ${housingQueue.length} أسرة، ومفيش معاد مضمون للسكن'));
check('advisor missing housing line declares no guaranteed date',
  advisor.includes('شهر، ومفيش معاد مضمون للسكن.') &&
    advisor.includes('ابنِ بيوتًا تكفيهم، ومفيش معاد مضمون للسكن'));

check('version stamp at least V3.1029',
  Number(GAME_VERSION.replace('V3.', '')) >= 1029, GAME_VERSION);

console.log(`\n${pass} pass, ${fail} fail`);
if (fail > 0) process.exit(1);
