// The town wage: a shortage moves it, and a year with nobody hiring does not end it.
//
// Run: npx tsx tests/noor-brain-wage-rule-test.ts
import { nextTownWage } from '../src/ai/noor-brain/economy/EconomyWageRule';

let pass = 0;
let fail = 0;
const check = (name: string, ok: boolean, detail = '') => {
  ok ? pass++ : fail++;
  console.log(`${ok ? 'PASS' : 'FAIL'}  ${name}${detail ? ' [' + detail + ']' : ''}`);
};
const rule = (over: Partial<Parameters<typeof nextTownWage>[0]> = {}) =>
  nextTownWage({ wage: 0.9, demand: 10, supply: 10, adjust: 0.25, floor: 0, ceiling: 6, ...over });

// ── 1. The defect this file exists for ──────────────────────────────────────────────────────────────────────
{
  check('a year with no demand leaves the wage exactly where it was', rule({ demand: 0 }) === 0.9, `${rule({ demand: 0 })}`);
  check('and so does a year with nobody to hire', rule({ supply: 0 }) === 0.9, `${rule({ supply: 0 })}`);
  let w = 0.9;
  for (let y = 0; y < 78; y++) w = nextTownWage({ wage: w, demand: 0, supply: 20, adjust: 0.25, floor: 0, ceiling: 6 });
  check('seventy-eight years without firms do not end the wage', Math.abs(w - 0.9) < 1e-12, `${w}`);
  check('the next year with firms moves it again', nextTownWage({ wage: w, demand: 40, supply: 20, adjust: 0.25, floor: 0, ceiling: 6 }) > 0.9);
}

// ── 2. A shortage raises the wage, a glut lowers it ─────────────────────────────────────────────────────────
{
  check('demand twice the supply raises it', rule({ demand: 20, supply: 10 }) > 0.9, `${rule({ demand: 20, supply: 10 })}`);
  check('demand half the supply lowers it', rule({ demand: 5, supply: 10 }) < 0.9, `${rule({ demand: 5, supply: 10 })}`);
  check('the move is the ratio to the power of the adjustment', Math.abs(rule({ demand: 20, supply: 10 }) - 0.9 * Math.pow(2, 0.25)) < 1e-12);
  check('a balanced market leaves it alone', Math.abs(rule({ demand: 10, supply: 10 }) - 0.9) < 1e-12);
}

// ── 3. The floor and the ceiling are still the caller's ─────────────────────────────────────────────────────
{
  check('the floor holds a falling wage up', Math.abs(rule({ demand: 1, supply: 100, floor: 0.5 }) - 0.5) < 1e-12, `${rule({ demand: 1, supply: 100, floor: 0.5 })}`);
  check('the ceiling holds a rising wage down', Math.abs(rule({ demand: 1000, supply: 1, ceiling: 2 }) - 2) < 1e-12);
  check('a floor of zero does not stop a real wage', rule({ demand: 20, supply: 10, floor: 0 }) > 0.9);
}

// ── 4. Nothing invented for numbers that are not numbers ────────────────────────────────────────────────────
{
  check('a missing wage is read as zero, not as NaN', nextTownWage({ wage: NaN, demand: 10, supply: 10, adjust: 0.25, floor: 0, ceiling: 6 }) === 0);
  check('a missing demand leaves the wage alone', nextTownWage({ wage: 0.9, demand: NaN, supply: 10, adjust: 0.25, floor: 0, ceiling: 6 }) === 0.9);
  check('a missing adjustment does not produce NaN', Number.isFinite(nextTownWage({ wage: 0.9, demand: 20, supply: 10, adjust: NaN, floor: 0, ceiling: 6 })));
}

// ── 5. The known limit, asserted so it cannot be forgotten ──────────────────────────────────────────────────
{
  check('a wage already at zero and facing demand stays at zero (known limit, not fixed here)', rule({ wage: 0, demand: 40, supply: 10, floor: 0 }) === 0);
  check('and a floor above zero does recover it', rule({ wage: 0, demand: 40, supply: 10, floor: 0.5 }) === 0.5);
}

console.log(`\n${pass} passed, ${fail} failed`);
if (fail > 0) process.exit(1);
