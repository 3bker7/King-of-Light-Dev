// V3.297 — every bank rejection names its actual reason and what
// the player needs next, and the money source is stated honestly:
// the qard hasan comes from the People's Palace (principal only),
// construction istisna' comes from the People's Bank. Display and
// error text only — no loan number or logic changed.
import { readFileSync } from 'node:fs';
import {
  BANK_RESERVE_FLOOR,
  collateralIneligibleReasonAr,
  executeBuybackCube,
  executeRepayLoanFull,
  executeTakeLoan,
  getCollateralCubeValue,
  getMaxLoan,
  isEligibleCollateralCube,
  MIN_LOAN,
} from '../src/game/bank';
import {
  executeActivateIstisna,
  executeRepayIstisnaFull,
} from '../src/game/construction';
import { createFreshGameState } from '../src/game/gameState';
import { GAME_VERSION } from '../src/game/updateGuard';
import type { GameState } from '../src/game/types';

let pass = 0, fail = 0;
const check = (name: string, cond: boolean, detail = '') => {
  cond ? pass++ : (fail++, console.log('FAIL', name, detail));
};
const has = (name: string, text: string | undefined, ...parts: string[]) =>
  check(name, !!text && parts.every((part) => text.includes(part)), text ?? 'no error');

check('version stamp V3.297', /^V3\.\d+$/.test(GAME_VERSION), GAME_VERSION);

function eligibleIds(state: GameState): number[] {
  const palace = state.cubes.find((c) => c.themeId === 'palace');
  return state.cubes
    .filter((c) => isEligibleCollateralCube(state.cubes, c, palace?.id ?? null))
    .map((c) => c.id);
}

// Amount bounds name the bound, the trust behind it, and the fix.
{
  const s = createFreshGameState();
  const ids = eligibleIds(s);
  has('below minimum names minimum and shortfall',
    executeTakeLoan(s, { principal: MIN_LOAN - 25, termMonths: 6, collateralCubeIds: ids }).errorAr,
    'قصر الشعب', `${MIN_LOAN} ذهب`, 'زوّد المبلغ 25 ذهب');
  const max = getMaxLoan(s.bankTrust);
  has('above maximum names cap, trust and excess',
    executeTakeLoan(s, { principal: max + 70, termMonths: 6, collateralCubeIds: ids }).errorAr,
    `${max} ذهب`, `ثقة قصر الشعب ${s.bankTrust}٪`, 'قلّل المبلغ 70 ذهب');
  has('bad term names the real terms',
    executeTakeLoan(s, { principal: MIN_LOAN, termMonths: 5 as 3, collateralCubeIds: ids }).errorAr,
    '3 أو 6 أو 12 شهر');
  has('no collateral names required value',
    executeTakeLoan(s, { principal: 250, termMonths: 6, collateralCubeIds: [] }).errorAr,
    'قيمتها 250 ذهب على الأقل');
  has('duplicate collateral named',
    executeTakeLoan(s, { principal: MIN_LOAN, termMonths: 6, collateralCubeIds: [ids[0], ids[0]] }).errorAr,
    'أكتر من مرة', 'مرة واحدة بس');
}

// Ineligible collateral names the plot and its actual blocker.
{
  const s = createFreshGameState();
  const palace = s.cubes.find((c) => c.themeId === 'palace')!;
  has('palace collateral named',
    executeTakeLoan(s, { principal: MIN_LOAN, termMonths: 6, collateralCubeIds: [palace.id] }).errorAr,
    'قصر الملك', 'ما يترهنش');
  const ids = eligibleIds(s);
  const priv = createFreshGameState();
  priv.cubes = priv.cubes.map((c) => c.id === ids[0] ? { ...c, privateOwnerId: 'citizen-x' } : c);
  check('private plot reason', (collateralIneligibleReasonAr(priv, ids[0]) ?? '').includes('ملك مواطن'));
  const pledged = createFreshGameState();
  pledged.cubes = pledged.cubes.map((c) => c.id === ids[0] ? { ...c, collateralLoanId: 'loan-x' } : c);
  check('already pledged reason', (collateralIneligibleReasonAr(pledged, ids[0]) ?? '').includes('مرهونة أصلًا'));
  check('eligible plot has no block reason', collateralIneligibleReasonAr(s, ids[0]) === null);
  check('missing plot reason', (collateralIneligibleReasonAr(s, 999999) ?? '').includes('مش موجودة'));
}

// Collateral and palace shortfalls carry both numbers and the fix.
{
  const s = createFreshGameState();
  const ids = eligibleIds(s);
  const oneValue = getCollateralCubeValue(s.cubes, s.cubes[ids[0]], s.prices);
  const principal = Math.min(getMaxLoan(s.bankTrust), oneValue + 40);
  has('collateral shortfall exact',
    executeTakeLoan(s, { principal, termMonths: 6, collateralCubeIds: [ids[0]] }).errorAr,
    `قيمة الأرض المختارة للرهن ${oneValue} ذهب`,
    `ناقص رهن بقيمة ${principal - oneValue} ذهب`, 'اختار أرض تانية أو قلّل القرض');

  const poorPalace = createFreshGameState();
  poorPalace.palaceOfPeople = { ...poorPalace.palaceOfPeople, gold: 150 };
  has('palace shortfall exact with lower amount',
    executeTakeLoan(poorPalace, { principal: 250, termMonths: 6, collateralCubeIds: ids }).errorAr,
    'ذهب قصر الشعب 150 ذهب', 'ناقص 100 ذهب', 'قلّل القرض لـ150 ذهب');

  const emptyPalace = createFreshGameState();
  emptyPalace.palaceOfPeople = { ...emptyPalace.palaceOfPeople, gold: 40 };
  has('palace below minimum names wait amount',
    executeTakeLoan(emptyPalace, { principal: MIN_LOAN, termMonths: 6, collateralCubeIds: ids }).errorAr,
    'ذهب قصر الشعب 40 ذهب', `يزيد ${MIN_LOAN - 40} ذهب على الأقل`);
}

// Active loan, repayment and buyback rejections carry the remainder.
{
  const s = createFreshGameState();
  const ids = eligibleIds(s);
  const taken = executeTakeLoan(s, { principal: 200, termMonths: 6, collateralCubeIds: ids });
  check('loan still taken from palace', taken.success &&
    taken.state.palaceOfPeople.gold === s.palaceOfPeople.gold - 200 &&
    taken.state.peoplesBank.gold === s.peoplesBank.gold, taken.errorAr ?? '');
  has('second loan names palace remainder',
    executeTakeLoan(taken.state, { principal: MIN_LOAN, termMonths: 3, collateralCubeIds: ids }).errorAr,
    'قرض حسن قائم من قصر الشعب', 'باقي منه 200 ذهب', 'سدّده الأول');
  const broke = { ...taken.state, gold: 30 };
  has('repay shortfall exact',
    executeRepayLoanFull(broke).errorAr,
    'باقي القرض الحسن لقصر الشعب 200 ذهب', 'ناقصك 170 ذهب');
  has('repay with no loan named',
    executeRepayLoanFull(createFreshGameState()).errorAr,
    'مفيش قرض حسن قائم من قصر الشعب');

  const bankLand = createFreshGameState();
  const cubeId = eligibleIds(bankLand)[0];
  bankLand.cubes = bankLand.cubes.map((c) => c.id === cubeId
    ? { ...c, owner: 'bank' as const, bankSeizedMonth: bankLand.totalMonths, bankAskPrice: 999 }
    : c);
  bankLand.gold = 10;
  const buyback = executeBuybackCube(bankLand, cubeId);
  check('buyback shortfall names bank and gap',
    !buyback.success && (buyback.errorAr ?? '').includes('بنك الشعب') &&
    /ناقصك \d+ ذهب/.test(buyback.errorAr ?? ''), buyback.errorAr ?? '');
  has('buyback non-bank land named',
    executeBuybackCube(createFreshGameState(), cubeId).errorAr,
    'مش عند بنك الشعب', 'بعد تعثر قرض حسن');
}

// Istisna' activation/repayment name the People's Bank and the gap.
{
  const s = createFreshGameState();
  s.peoplesBank = { ...s.peoplesBank, gold: BANK_RESERVE_FLOOR };
  has('istisna reserve block exact',
    executeActivateIstisna(s).errorAr,
    `ذهب بنك الشعب ${BANK_RESERVE_FLOOR} ذهب`,
    `احتياطي البنك ${BANK_RESERVE_FLOOR} ذهب`, 'يزيد 1 ذهب على الأقل');
  has('istisna repay with no contract named',
    executeRepayIstisnaFull(createFreshGameState()).errorAr,
    'مفيش عقد استصناع قائم من بنك الشعب');
  const active = createFreshGameState();
  active.constructionIstisna = {
    ...active.constructionIstisna,
    status: 'active', principal: 100, margin: 20, repayable: 120, paidSoFar: 20,
  };
  active.gold = 25;
  has('istisna repay shortfall exact',
    executeRepayIstisnaFull(active).errorAr,
    'باقي استصناع بنك الشعب 100 ذهب', 'ناقصك 75 ذهب');
  has('istisna activate while active names remainder',
    executeActivateIstisna(active).errorAr,
    'عقد استصناع قائم من بنك الشعب', 'باقي منه 100 ذهب');
}

// Player face: source split is explicit, generic reasons are gone.
const overlay = readFileSync('src/components/BankOverlay.tsx', 'utf8');
const inspector = readFileSync('src/components/Inspector.tsx', 'utf8');
for (const text of [
  'قرض حسن من قصر الشعب برهن أرض، واستصناع بناء من بنك الشعب',
  'قرضك الحسن من قصر الشعب',
  'المصدر: ذهب قصر الشعب، والسداد يرجع لقصر الشعب — بنك الشعب مش مصدر القرض الحسن.',
  'اطلب القرض من قصر الشعب',
  'استصناع البناء من بنك الشعب',
  'المبلغ اتظبط لـ',
  'ناقص رهن بقيمة',
  'احتياطي البنك',
]) check(`overlay source/reason: ${text}`, overlay.includes(text));
for (const text of [
  'البنك ما يقدرش يستصنع دلوقتي.',
  'ذهب قصر الشعب مش مكفي القرض ده دلوقتي.',
  'قيمة الأرض أقل من القرض. اختار أرض تانية.',
]) check(`generic overlay reason gone: ${text}`, !overlay.includes(text));
check('inspector buyback source + gap',
  inspector.includes('اشتراها بنك الشعب بعد تعثر قرض حسن من قصر الشعب') &&
  inspector.includes('عشان تسترد الأرض من بنك الشعب'));

console.log(`v3297 ${pass}/${pass + fail}`);
if (fail) process.exit(1);
