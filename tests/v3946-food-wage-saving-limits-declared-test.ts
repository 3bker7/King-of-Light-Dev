// V3.946 — citizen food + wages/saving claims verified by
// execution: food is household-stock only (declared V3.927),
// no face promises an individual meal record or calories;
// saving is a protected reserve inside own wealth and crown
// arrears are aggregate (declared V3.928), no face promises a
// separate savings account or per-worker crown debt. Face
// defects: (1) CitizenCard rendered food-effect lines without
// whitespace-pre-line, swallowing explicit breaks and
// assembling segments over the under-12-words law; (2) the
// non-saver wage line itself had a 14-word segment. No economy
// numbers changed.
import { readFileSync } from 'node:fs';
import { citizenFoodEffectView, citizenFoodNeedVarietyEffectView } from '../src/game/needs';
import { citizenWageAmbitionView } from '../src/game/payroll';
import { satisfactionReasons } from '../src/game/hudDetails';
import { processDayRolloverPeople } from '../src/game/people';
import { createFreshGameState } from '../src/game/gameState';
import { GAME_VERSION } from '../src/game/updateGuard';
import type { Citizen, GameState } from '../src/game/types';

let pass = 0, fail = 0;
const check = (name: string, cond: boolean, detail = '') => {
  cond ? pass++ : fail++;
  console.log(`${cond ? 'PASS' : 'FAIL'}  ${name}${cond ? '' : ` ${detail}`}`);
};
const words = (s: string) => s.split(/\s+/).filter(Boolean).length;
const segmentsUnder12 = (s: string) =>
  s.split('\n').every((seg) => words(seg) < 12);

// Food execution: rich household pantry not raided for poor family.
const T0 = 1_700_000_000_000;
const fresh = createFreshGameState(T0, T0, undefined, true, undefined, true);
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

// Food face: household-only declared, no meal/calorie promise.
const food = citizenFoodNeedVarietyEffectView(fresh as never);
check('food face declares own-stock only',
  food.linesAr.includes('مخزون أسرة تانية مش بيتحسب لها') ||
    food.linesAr.includes('كل أسرة من مخزونها هي بس'),
  food.linesAr.join(' | '));
check('food face declares no individual meal record',
  food.linesAr.some((l) => l.includes('مش سجل وجبة أكلها بنفسه')),
  food.linesAr.join(' | '));
check('no calories promise on food face',
  !food.linesAr.some((l) => l.includes('سعرات')));

// Food-effect card lines: explicit breaks, segments under 12,
// assembled over 12 — rendering must preserve the breaks.
const citizen = (fresh as never as { citizens: Citizen[] }).citizens[0];
const effect = citizenFoodEffectView(citizen, fresh as never);
check('food-effect segments under 12 words',
  effect.linesAr.every(segmentsUnder12),
  effect.linesAr.filter((l) => !segmentsUnder12(l)).join(' | '));
check('food-effect assembled line reaches 12 words',
  effect.linesAr.some((l) => words(l) >= 12),
  effect.linesAr.join(' | '));
const card = readFileSync('src/components/CitizenCard.tsx', 'utf8');
check('CitizenCard preserves food-effect line breaks',
  /foodEffectView\.linesAr\.map\(\(line, i\) => \(\s*<div key=\{i\} className="leading-snug whitespace-pre-line">/.test(card));

// Saving execution/face: reserve inside own wealth, no account.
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
check('face declares no separate bank account',
  saverView.linesAr.includes('مش حساب بنكي مستقل ولا عائد.'));

// Non-saver wage line: every segment under 12 words.
const content = { ...saver, id: 2, traits: { ambition: 'content' } } as Citizen;
const contentView = citizenWageAmbitionView(content,
  { ...viewState, citizens: [content] });
check('non-saver protects no reserve', !contentView.saving);
check('non-saver wage segments under 12 words',
  contentView.linesAr.every(segmentsUnder12),
  contentView.linesAr.filter((l) => !segmentsUnder12(l)).join(' | '));

// Crown arrears: aggregate declared, no per-worker debt promise.
const arrearsState = { ...fresh, arrears: 50 } as GameState;
const arrears = satisfactionReasons(arrearsState).find((r) => r.id === 'arrears');
check('face declares crown arrears aggregate',
  arrears?.reasonAr.includes('دي متأخرات المملكة كلها مجمعة.') ?? false,
  arrears?.reasonAr);
check('face declares no per-worker crown debt',
  arrears?.reasonAr.includes('مش دين مسجل لكل عامل لوحده.') ?? false,
  arrears?.reasonAr);

check('version bumped', Number(GAME_VERSION.split('.')[1]) >= 946, GAME_VERSION);
console.log(fail ? `${fail} FAIL (${pass} pass)` : `v3946 ok ${pass}/${pass}`);
process.exit(fail ? 1 : 0);
