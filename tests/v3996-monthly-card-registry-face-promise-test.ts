// V3.996 — monthly/login goal cards + registry/housing/skill
// claims re-verified by execution: completing a monthly goal
// only readies it, the press pays a game grant with zero
// treasury cost, login days are recorded locally (no server
// presence proof); deceased monthsWorked is always written 0
// and never displayed, housing has no guaranteed date, and
// practice skill does not change the hiring score. Face
// defects: the monthly/login goal cards themselves showed
// login-day progress with no local-recording declaration on
// the card, and the eternal/departure registers in the palace
// offices showed «آخر عمل» rows with no declaration beside
// them that lifetime work duration is unrecorded.
// No economy numbers changed.
import { readFileSync, readdirSync } from 'node:fs';
import {
  createOpenGoalsState, recordOpenGoalEvent, claimOpenGoalReward,
  openGoalPeriodKeys, openGoalRewardCostSilver, openGoalCards,
} from '../src/game/openGoals';
import { createFreshGameState } from '../src/game/gameState';
import { createSeededRng } from '../src/game/rng';
import { housingCapacityView } from '../src/game/housingOffice';
import { scoreCitizenForTheme } from '../src/game/laborOffice';
import { GAME_VERSION } from '../src/game/updateGuard';

let pass = 0, fail = 0;
const check = (name: string, cond: boolean, detail = '') => {
  cond ? pass++ : fail++;
  console.log(`${cond ? 'PASS' : 'FAIL'}  ${name}${cond ? '' : ` ${detail}`}`);
};
const words = (s: string) => s.split(/\s+/).filter(Boolean).length;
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

// Goal cards: login progress declared local on the card itself.
const cards = openGoalCards(recorded.goals, 0, now, 30 * 60000);
const month35 = cards.find((c) => c.id === `collect-month35:${keys.monthKey}`);
const month50 = cards.find((c) => c.id === `collect-month50:${keys.monthKey}`);
const login = cards.find((c) => c.id === `login:${keys.dayKey}`);
const hour = cards.find((c) => c.id === `play60:${keys.dayKey}`);
check('monthly card declares login recorded locally',
  !!month35 && month35.natureAr.includes('الدخول مسجل على جهازك'),
  month35?.natureAr);
check('challenge monthly card declares login recorded locally',
  !!month50 && month50.natureAr.includes('الدخول مسجل على جهازك'),
  month50?.natureAr);
check('login card declares local recording',
  !!login && login.natureAr.includes('تسجيل على جهازك'), login?.natureAr);
check('hour card declares local recording',
  !!hour && hour.natureAr.includes('تسجيل على جهازك'), hour?.natureAr);
check('card nature lines under 12 words',
  cards.every((c) => words(c.natureAr) < 12),
  cards.filter((c) => words(c.natureAr) >= 12)
    .map((c) => c.natureAr).join(' | '));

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
check('eternal register declares lifetime work unrecorded',
  offices.includes('السجل الأبدي') &&
    offices.includes('مدة عمل العمر كلها مش مسجلة عندنا.'));
check('departure register declares last job only',
  offices.includes('سجل المغادرين') &&
    offices.includes('آخر عمل معروف بس، مش مدة عمل.'));

// Housing/skill execution pins.
const fresh: any = createFreshGameState(
  Date.UTC(2026, 11, 18, 12), 11, createSeededRng(11));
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

check('version at least V3.996', /^V3\.(\d+)$/.test(GAME_VERSION) && Number(GAME_VERSION.slice(3)) >= 996, GAME_VERSION);
console.log(fail ? `${fail} FAIL (${pass} pass)` : `v3996 ok ${pass}/${pass}`);
process.exit(fail ? 1 : 0);
