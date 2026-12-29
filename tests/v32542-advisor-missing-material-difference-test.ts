// V3.2542 — advisor missing-material truth (owner defect
// 2026-12-23: advisor advice with no resources). Team audit
// proved deriveFirstStep filtered partial stock correctly but
// printed the FULL material cost after «ناقصك», so a player
// holding 1 of 2 wood was told he lacked 2. The line now
// prints required minus held (held clamped at zero); zero
// stock and ready lines keep their proven wording. Display
// only — no cost, bill or frozen-economy number moves.
import { readFileSync } from 'node:fs';
import { deriveFirstStep } from '../src/game/advisor';
import { createFreshGameState, gameReducer }
  from '../src/game/gameState';
import { GAME_VERSION } from '../src/game/updateGuard';

let pass = 0, fail = 0;
const ok = (n: string, c: boolean, d = '') => {
  c ? pass++ : fail++;
  console.log(`${c ? 'PASS' : 'FAIL'} ${n}${c ? '' : ' ' + d}`);
};
const read = (p: string) => readFileSync(p, 'utf8');

ok('version at least V3.2550',
  Number(GAME_VERSION.replace('V3.', '')) >= 2550, GAME_VERSION);
ok('guard listed', read('scripts/run-tests.mjs').includes(
  "'tests/v32542-advisor-missing-material-difference-test.ts'"));

const housing = (warehouse: Record<string, number>) => {
  const s: any = createFreshGameState(
    Date.UTC(2026, 11, 23, 12), 4242);
  s.citizens = s.citizens.map((c: any) => ({
    ...c, homeCubeId: null, householdId: null }));
  s.warehouse = { ...s.warehouse, ...warehouse };
  return deriveFirstStep(s, 1);
};

// House bill: wood 2, brick 1, glass 1 (constants house).
const partial = housing({ wood: 1, brick: 1, glass: 0 });
ok('partial stock prints only the difference',
  partial.costAr ===
    'التكلفة 25 ذهب —\nناقصك 1 وحدة خشب و1 وحدة زجاج.',
  partial.costAr);
ok('completed brick is not named missing',
  !(partial.costAr ?? '').includes('طوب'), partial.costAr);

const zero = housing({ wood: 0, brick: 0, glass: 0 });
ok('zero stock keeps full missing list',
  zero.costAr ===
    'التكلفة 25 ذهب —\nناقصك 2 وحدتين خشب و1 وحدة طوب و1 وحدة زجاج.',
  zero.costAr);

const ready = housing({ wood: 2, brick: 1, glass: 1 });
ok('complete stock stays ready',
  ready.costAr === 'التكلفة 25 ذهب — جاهز، اضغط وحطّه.',
  ready.costAr);

const over = housing({ wood: 9, brick: 4, glass: 3 });
ok('surplus stock stays ready, never negative missing',
  over.costAr === 'التكلفة 25 ذهب — جاهز، اضغط وحطّه.',
  over.costAr);

for (const step of [partial, zero, ready]) {
  ok('each cost line under 12 words',
    (step.costAr ?? '').split('\n').every((l) =>
      l.split(/\s+/).filter(Boolean).length < 12), step.costAr);
}

const src = read('src/game/advisor.ts');
ok('source subtracts held stock from required',
  src.includes('unitsObjectCountAr((amt ?? 0) - Math.max(0,'));
ok('full-cost missing expression gone',
  !src.includes('${unitsObjectCountAr(amt ?? 0)} ${RES_AR[res] ?? res}'));

let sim: any = createFreshGameState(1_700_000_000_000, 4242);
for (let i = 0; i < 60; i++)
  sim = gameReducer(sim, { type: 'TICK' } as any);
ok('60 tick simulation sound',
  Number.isFinite(sim.gold) && sim.population >= 0);

console.log(`\n${pass} passed, ${fail} failed`);
if (fail) process.exit(1);
