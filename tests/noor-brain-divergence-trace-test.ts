// The divergence trace: when two matched kingdoms first stop being the same kingdom.
//
// Run: npx tsx tests/noor-brain-divergence-trace-test.ts
import { traceDivergence, describeTrace } from '../src/ai/noor-brain/economy/EconomyDivergenceTrace';

let pass = 0;
let fail = 0;
const check = (name: string, ok: boolean, detail = '') => {
  ok ? pass++ : fail++;
  console.log(`${ok ? 'PASS' : 'FAIL'}  ${name}${detail ? ' [' + detail + ']' : ''}`);
};

// ── 1. The same run twice has not diverged anywhere ─────────────────────────────────────────────────────────
{
  const run = { treasury: [1, 2, 3, 4], pop: [10, 11, 12, 13] };
  const t = traceDivergence(run, { ...run });
  check('a run against itself has no first divergence', t.firstYear === null, `${t.firstYear}`);
  check('and every variable is listed as unchanged', t.unchanged.length === 2, JSON.stringify(t.unchanged));
  check('nothing is out of order', t.order.length === 0, JSON.stringify(t.order));
}

// ── 2. The first year is the year the variable moved, not the year it was noticed ───────────────────────────
{
  const a = { treasury: [10, 10, 10, 10, 10, 10] };
  const b = { treasury: [10, 10, 10, 10, 9, 9] };
  const t = traceDivergence(a, b);
  check('the first divergence is reported at its own year', t.byVariable.treasury.firstYear === 5, `${t.byVariable.treasury.firstYear}`);
  check('the values at that year are both kept', t.byVariable.treasury.a === 10 && t.byVariable.treasury.b === 9, `${t.byVariable.treasury.a} vs ${t.byVariable.treasury.b}`);
  check('the gap at that year is relative to the larger', Math.abs((t.byVariable.treasury.relativeGap ?? 0) - 0.1) < 1e-9, `${t.byVariable.treasury.relativeGap}`);
}

// ── 3. The order of divergence is the finding the candidate asked for ───────────────────────────────────────
{
  const a = { taxTake: [5, 5, 5, 5], foodPrice: [1, 1, 1, 1], poor: [10, 10, 10, 10], pop: [100, 100, 100, 100] };
  const b = { taxTake: [5, 4, 4, 4], foodPrice: [1, 1, 0.9, 0.9], poor: [10, 10, 10, 12], pop: [100, 100, 100, 100] };
  const t = traceDivergence(a, b);
  check('the tax take moves first', t.order[0].variable === 'taxTake' && t.order[0].firstYear === 2, JSON.stringify(t.order));
  check('the food price follows', t.order[1].variable === 'foodPrice' && t.order[1].firstYear === 3, JSON.stringify(t.order));
  check('poverty moves later still', t.order[2].variable === 'poor' && t.order[2].firstYear === 4, JSON.stringify(t.order));
  check('population never moved', t.unchanged.includes('pop'), JSON.stringify(t.unchanged));
  check('the earliest year is the first of the order', t.firstYear === 2, `${t.firstYear}`);
  const lines = describeTrace(t);
  check('the description names the year each variable moved', lines[0].startsWith('year 2: taxTake'), lines[0]);
}

// ── 4. A rounding tail is not a decision ───────────────────────────────────────────────────────────────────
{
  const a = { x: [1, 1, 1] };
  const b = { x: [1, 1 + 1e-9, 1 + 1e-9] };
  const t = traceDivergence(a, b);
  check('a difference below the tolerance is not a divergence', t.byVariable.x.firstYear === null, `${t.byVariable.x.firstYear}`);
  const t2 = traceDivergence(a, b, undefined, 1e-12);
  check('a tighter tolerance does see it', t2.byVariable.x.firstYear === 2, `${t2.byVariable.x.firstYear}`);
}

// ── 5. Unequal runs and missing variables are reported, not crashed on ─────────────────────────────────────
{
  const a = { x: [1, 2, 3, 4], only_a: [1, 1, 1, 1] };
  const b = { x: [1, 2, 3], only_b: [1, 1, 1] };
  const t = traceDivergence(a, b, ['x', 'only_a', 'only_b']);
  check('the comparison stops at the shorter run', t.byVariable.x.truncated === true, `${t.byVariable.x.truncated}`);
  check('a variable only one run carries is reported missing', t.missing.includes('only_a') && t.missing.includes('only_b'), JSON.stringify(t.missing));
  check('a variable with no divergence is not called missing', !t.missing.includes('x'), JSON.stringify(t.missing));
  check('a missing variable is listed once', t.missing.length === 2, JSON.stringify(t.missing));
  const empty = traceDivergence({}, {});
  check('two empty runs are the same run', empty.firstYear === null && empty.order.length === 0, JSON.stringify(empty));
}

console.log(`\n${pass} passed, ${fail} failed`);
if (fail > 0) process.exit(1);
