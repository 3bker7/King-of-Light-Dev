// V3.1004 — citizen-food + saving/arrears face promises
// verified by execution. A rich family's pantry is never
// raided for a poor family, yet advisor food-days aggregates
// every family's pantry over the whole population — the face
// said «المخزون N أيام» / «الأكل يكفي N يوم» with no limit
// beside it. Saving is a protected reserve inside the
// citizen's own wealth (no separate bank account, no return)
// and crown arrears are one aggregate pool. But the Inspector
// arrears warning and the daily-guidance arrears line showed
// the aggregate with no aggregate declaration beside them.
// No economy numbers changed, no Firebase publishing.
import { readFileSync } from 'node:fs';
import { advisorFoodDaysLeft } from '../src/game/advisor';
import { citizenFoodNeedVarietyEffectView } from '../src/game/needs';
import { citizenWageAmbitionView } from '../src/game/payroll';
import { satisfactionReasons } from '../src/game/hudDetails';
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
const src = (p: string) => readFileSync(new URL(`../${p}`, import.meta.url), 'utf8');

const T0 = 1_700_000_000_000;
const fresh = createFreshGameState(T0, T0, undefined, true, undefined, true);

// Food execution: rich household pantry not raided for poor family.
const base = (fresh as never as { citizens: Record<string, unknown>[] }).citizens;
const rich = { ...base[0], householdId: 9001, foodPantry: { bread: 20 } };
const poor = { ...base[1], householdId: 9002, foodPantry: {} };
const day = processDayRolloverPeople(
  [], {} as never, 2, 50, 1, 0, [rich, poor] as never, 1,
);
const after = day.citizens as unknown as { foodPantry?: Record<string, number> }[];
check('rich family eats only its own stock', after[0].foodPantry?.bread === 19,
  JSON.stringify(after.map((c) => c.foodPantry)));
check('poor family gets nothing from rich pantry', !after[1].foodPantry?.bread);

// Advisor food-days aggregates all pantries over population:
// 20 units in one rich pantry, empty warehouse, 2 people = 10
// "days" although the poor family eats nothing today.
check('advisor food-days aggregates every family pantry',
  advisorFoodDaysLeft({} as never, 2, [rich, poor] as never) === 10,
  String(advisorFoodDaysLeft({} as never, 2, [rich, poor] as never)));

// Every advisor food-days face must declare the aggregate limit.
const advisor = src('src/game/advisor.ts');
const foodDayFaces =
  (advisor.match(/المخزون \$\{daysLeft\} أيام/g) ?? []).length +
  (advisor.match(/الطعام يكفي \$\{daysLeft\} أيام/g) ?? []).length +
  (advisor.match(/الأكل يكفي \$\{Math\.max\(0, foodDays\)\} يوم/g) ?? []).length;
const foodLimitDecls =
  (advisor.match(/مخزون أسرة ما بيغذي غيرها/g) ?? []).length;
check('advisor food-days faces stand', foodDayFaces >= 8, String(foodDayFaces));
check('every advisor food-days face declares own-family limit',
  foodLimitDecls >= foodDayFaces, `${foodLimitDecls}/${foodDayFaces}`);
check('food limit declaration under 12 words',
  segmentsUnder12('مخزون أسرة ما بيغذي غيرها.'));

// First-step reason breaks must survive rendering.
const overlay = src('src/components/AdvisorOverlay.tsx');
check('first-step reason preserves line breaks',
  /whitespace-pre-line[^>]*>\{step\.reasonAr\}/.test(overlay));

// Food face: no meal record, no calories.
const operating = {
  ...fresh,
  warehouse: { ...fresh.warehouse, bread: 50 },
} as GameState;
const food = citizenFoodNeedVarietyEffectView(operating as never);
check('food face declares no individual meal record',
  food.linesAr.some((l) => l.includes('مش سجل وجبة أكلها بنفسه')),
  food.linesAr.join(' | '));
check('no calories promise on food face',
  !food.linesAr.some((l) => l.includes('سعرات')));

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

// Crown arrears: aggregate declared in satisfaction face.
const arrearsState = { ...fresh, arrears: 50 } as GameState;
const arrears = satisfactionReasons(arrearsState).find((r) => r.id === 'arrears');
check('face declares crown arrears aggregate',
  arrears?.reasonAr.includes('دي متأخرات المملكة كلها مجمعة.') ?? false,
  arrears?.reasonAr);
check('face declares no per-worker crown debt',
  arrears?.reasonAr.includes('مش دين مسجل لكل عامل لوحده.') ?? false,
  arrears?.reasonAr);

// Inspector arrears warning must declare aggregate beside number.
const inspector = src('src/components/Inspector.tsx');
check('inspector arrears warning declares aggregate',
  inspector.includes('متأخرات رواتب مجمعة:') &&
  inspector.includes('مش دين لكل عامل لوحده'),
  'inspector arrears line');

// Daily-guidance arrears line must declare aggregate beside number.
check('daily guidance arrears line declares aggregate',
  advisor.includes('تخفض رضا الشعب حتى تُسدَّد\\nدي مجمعة، مش دين لكل عامل.'),
  'guidance arrears line');
check('guidance arrears segments under 12 words',
  segmentsUnder12('متأخرات رواتب 50 ذهب — تخفض رضا الشعب حتى تُسدَّد\nدي مجمعة، مش دين لكل عامل.'));

const versionNum = Number(GAME_VERSION.replace('V3.', ''));
check('version at least V3.1004', versionNum >= 1004, GAME_VERSION);

console.log(`\nv31004: ${pass} passed, ${fail} failed`);
if (fail > 0) process.exit(1);
