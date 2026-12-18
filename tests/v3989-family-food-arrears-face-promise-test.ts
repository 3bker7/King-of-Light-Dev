// V3.989 — citizen-food + saving/arrears face promises
// verified by execution. A rich family's pantry is never
// raided for a poor family, and the food face declares no
// individual meal record and no calories. But the complete-
// family card said household food is one purchase for all
// with no own-stock limit beside it. Saving is a protected
// reserve inside the citizen's own wealth (no separate bank
// account, no return) and crown arrears are one aggregate
// pool settling with payroll. But the istisna arrears block
// ordered «سدّدها أولًا» although there is no manual arrears
// payment. No economy numbers changed, no Firebase.
import { citizenFoodNeedVarietyEffectView } from '../src/game/needs';
import { citizenWageAmbitionView } from '../src/game/payroll';
import { satisfactionReasons } from '../src/game/hudDetails';
import { CHAIN_INTRO_CARDS } from '../src/game/chains';
import { createConstructionIstisna, evaluateIstisnaEligibility } from '../src/game/construction';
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

// Food face: no meal record, no calories, other family not counted.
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
check('food face declares other family stock not counted',
  food.linesAr.includes('مخزون أسرة تانية مش بيتحسب لها'),
  food.linesAr.join(' | '));

// Complete-family card: own-stock limit beside household food.
const family = CHAIN_INTRO_CARDS.find((c) => c.id === 'complete_family');
check('family card stands', !!family);
check('family card declares other family stock not counted',
  !!family && family.benefitAr.includes('مخزون أسرة تانية مش بيتحسب لها'),
  family?.benefitAr ?? 'no card');
check('family card segments under 12 words',
  !!family && segmentsUnder12(family.benefitAr) && segmentsUnder12(family.helpAr),
  family?.benefitAr ?? '');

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

// Istisna arrears block: no manual-pay order; aggregate + payroll.
const istisnaState = {
  ...fresh,
  arrears: 45,
  constructionIstisna: { ...createConstructionIstisna(), status: 'ready' },
} as GameState;
const elig = evaluateIstisnaEligibility(istisnaState,
  { cost: 100, ownFunds: 50, remaining: 50, themeId: 'farm' });
check('istisna arrears block stands', elig.block?.reason === 'arrears',
  elig.block?.detailAr ?? 'no block');
check('istisna arrears block orders no manual payment',
  !!elig.block && !elig.block.detailAr.includes('سدّدها'),
  elig.block?.detailAr ?? '');
check('istisna arrears block declares aggregate payroll settlement',
  !!elig.block &&
  elig.block.detailAr.includes('مجمعة') &&
  elig.block.detailAr.includes('تتسوى مع الرواتب'),
  elig.block?.detailAr ?? '');
check('istisna arrears block segments under 12 words',
  !!elig.block && segmentsUnder12(elig.block.detailAr),
  elig.block?.detailAr ?? '');

check('version at least V3.989', Number(GAME_VERSION.replace('V3.', '')) >= 989, GAME_VERSION);

console.log(`\nv3989: ${pass} passed, ${fail} failed`);
if (fail > 0) process.exit(1);
