// V3.973 — citizen-food + saving/arrears face promises
// verified by execution. A rich family's pantry is never
// raided for a poor family, and the face declares no
// individual meal record and no calories. But with an
// operating food source the same view said the remainder
// comes from the kingdom warehouse AND «كل أسرة بتاكل من
// مخزونها بس» — contradicting itself. Saving is a
// protected reserve inside the citizen's own wealth (no
// separate bank account, no return) and crown arrears are
// one aggregate pool, never a per-worker recorded debt.
// But the advisor briefing ordered «سدّدها» for wage
// arrears although the line's action is none and arrears
// settle with payroll, never by a manual payment.
// No economy numbers changed, no Firebase publishing.
import { citizenFoodNeedVarietyEffectView } from '../src/game/needs';
import { citizenWageAmbitionView } from '../src/game/payroll';
import { satisfactionReasons } from '../src/game/hudDetails';
import { computeAdvisorBriefing } from '../src/game/advisor';
import { processDayRolloverPeople } from '../src/game/people';
import { createFreshGameState } from '../src/game/gameState';
import { GAME_VERSION } from '../src/game/updateGuard';
import type { Citizen, GameState } from '../src/game/types';

let pass = 0, fail = 0;
const check = (name: string, cond: boolean, detail = '') => {
  cond ? pass++ : fail++;
  console.log(`${cond ? 'PASS'  : 'FAIL'}  ${name}${cond ? '' : ` ${detail}`}`);
};
const words = (s: string) => s.split(/\s+/).filter(Boolean).length;
const segmentsUnder12 = (s: string) =>
  s.split('\n').every((seg) => words(seg) < 12);

const T0 = 1_700_000_000_000;
const fresh = createFreshGameState(T0, T0, undefined, true, undefined, true);

// Food execution: rich household pantry not raided for poor family.
const base = (fresh as never as { citizens: Record<string, unknown>[] }).citizens;
const rich = { ...base[0], householdId: 9001, foodPantry: { bread: 10 } };
const poor = { ...base[1], householdId: 9002, foodPantry: {} };
const day = processDayRolloverPeople(
  [], {} as never, 2, 50, 1, 0, [rich, poor] as never, 1,
);
const after = day.citizens as unknown as { foodPantry?: Record<string, number> }[];
check('rich family eats only its own stock', after[0].foodPantry?.bread === 9,
  JSON.stringify(after.map((c) => c.foodPantry)));
check('poor family gets nothing from rich pantry', !after[1].foodPantry?.bread);

// Food face with an operating source: kingdom remainder is
// declared, no meal record, no calories — and the face must
// not contradict the remainder with own-stock-only.
const operating = {
  ...fresh,
  warehouse: { ...fresh.warehouse, bread: 50 },
} as GameState;
const food = citizenFoodNeedVarietyEffectView(operating as never);
check('food source operating in fixture', food.operatingSource);
check('food face declares kingdom remainder when source works',
  food.linesAr.includes('الباقي من مخزن المملكة') &&
  food.linesAr.includes('لو المصدر شغال بطاقمه'),
  food.linesAr.join(' | '));
check('food face declares no individual meal record',
  food.linesAr.some((l) => l.includes('مش سجل وجبة أكلها بنفسه')),
  food.linesAr.join(' | '));
check('no calories promise on food face',
  !food.linesAr.some((l) => l.includes('سعرات')));
check('operating food face does not deny kingdom remainder',
  !food.linesAr.includes('كل أسرة بتاكل من مخزونها بس') &&
  food.linesAr.includes('مخزون أسرة تانية مش بيتحسب لها'),
  food.linesAr.join(' | '));
check('food face segments under 12 words',
  food.linesAr.every(segmentsUnder12),
  food.linesAr.filter((l) => !segmentsUnder12(l)).join(' | '));

// Saving face: reserve inside own wealth, no account, no return.
const saver = {
  id: 1, name: 'مدخر', householdId: 1, birthMonth: -360,
  jobThemeId: null, jobCubeId: null, employerId: null, spouseId: null,
  wealth: 1000, memories: [],
  traits: { ambition: 'ambitious' },
  attrs: { physical: 50, professional: 50, social: 50, health: 50, intelligence: 50 },
} as Citizen;
type ViewState = Pick<GameState, 'citizens' | 'cubes' | 'privateAds' | 'salarySystem' | 'minimumWageGold' | 'wagePressure' | 'totalMonths'>;
const viewState: ViewState = {
  citizens: [saver], cubes: [], privateAds: [],
  salarySystem: { mode: 'daily' } as GameState['salarySystem'],
  minimumWageGold: 12,
  wagePressure: { factors: {}, ratioRing: {} },
  totalMonths: 10,
};
const saverView = citizenWageAmbitionView(saver, viewState);
check('saver protects a reserve', saverView.saving && saverView.reserveGold > 0);
check('face declares saving inside own wealth',
  saverView.linesAr.includes('الادخار جزء محمي من ماله نفسه.'));
check('face declares no separate bank account or return',
  saverView.linesAr.includes('مش حساب بنكي مستقل ولا عائد.'));

// Crown arrears: aggregate declared, no per-worker debt promise.
const arrearsState = { ...fresh, arrears: 50 } as GameState;
const arrears = satisfactionReasons(arrearsState).find((r) => r.id === 'arrears');
check('face declares crown arrears aggregate',
  arrears?.reasonAr.includes('دي متأخرات المملكة كلها مجمعة.') ?? false,
  arrears?.reasonAr);
check('face declares no per-worker crown debt',
  arrears?.reasonAr.includes('مش دين مسجل لكل عامل لوحده.') ?? false,
  arrears?.reasonAr);

// Advisor arrears line: no manual-pay order; settles with payroll.
const briefing = computeAdvisorBriefing({
  month: 1,
  arrears: 50,
  bankLoans: [],
  inflationIndex: 100,
  lastMonthStats: { ...fresh.lastMonthStats },
  citizens: fresh.citizens,
  totalMonths: 1,
  peoplesBank: fresh.peoplesBank,
  cubes: fresh.cubes,
  prices: fresh.prices,
  gold: fresh.gold,
  citizenWealth: fresh.citizenWealth,
  population: fresh.population,
  satisfaction: fresh.satisfaction,
  warehouse: { ...fresh.warehouse },
} as never);
const arrearsLine = briefing.lines.find((l) => l.textAr.includes('متأخرات رواتب 50'));
check('advisor arrears line stands', !!arrearsLine);
check('advisor arrears line orders no manual payment',
  !!arrearsLine &&
  !arrearsLine.textAr.includes('سدّدها') &&
  arrearsLine.textAr.includes('تتسوى مع الرواتب') &&
  arrearsLine.action.type === 'none',
  arrearsLine?.textAr ?? 'no line');
check('advisor arrears line segments under 12 words',
  !!arrearsLine && segmentsUnder12(arrearsLine.textAr),
  arrearsLine?.textAr ?? '');

check('version stamp at least V3.973', Number(GAME_VERSION.replace('V3.', '')) >= 973, GAME_VERSION);

console.log(`\nv3973: ${pass} passed, ${fail} failed`);
if (fail > 0) process.exit(1);
