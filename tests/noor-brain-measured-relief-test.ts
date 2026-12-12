// The measured relief line, proved on the three faults it was written to fix.
//
// Run: npx tsx tests/noor-brain-measured-relief-test.ts
import { readFileSync } from 'node:fs';
import { measureAndPayRelief } from '../src/ai/noor-brain/economy/EconomyMeasuredRelief';
import type { ReliefHouseholdList } from '../src/ai/noor-brain/economy/EconomyMeasuredRelief';

let pass = 0;
let fail = 0;
const check = (name: string, ok: boolean, detail = '') => {
  ok ? pass++ : fail++;
  console.log(`${ok ? 'PASS' : 'FAIL'}  ${name}${detail ? ' [' + detail + ']' : ''}`);
};

/** A household list with the shape the engine's hhAgg returns, only the four fields the line reads. */
function list(rows: Array<{ ae: number; income: number; head?: number }>): ReliefHouseholdList {
  return {
    m: rows.length,
    ae: rows.map((r) => r.ae),
    income: rows.map((r) => r.income),
    head: rows.map((r, i) => (r.head === undefined ? i : r.head)),
  };
}

// ── 1. A household formed in the same year is measured and paid ────────────────────────────────────────────────
// The fault: the payment read a list from the start of the income step and the statistic read one from the end, so a
// household formed during the year was counted poor and paid nothing. Here the list handed in contains that household,
// which is what "one list, read once" means: whatever is in it is measured and paid in the same call.
{
  const households = list([
    { ae: 1, income: 2.0 },   // comfortable
    { ae: 1, income: 0.0 },   // formed this year: one adult, no income, one basket short
  ]);
  const r = measureAndPayRelief({ households, basket: 1.0, treasury: 100, capShare: 0.15 });
  check('a household formed in the year is counted as poor', r.poorCount === 1, `poorCount ${r.poorCount}`);
  check('a household formed in the year is paid', r.paid[1] > 0, `paid ${r.paid[1].toFixed(2)}`);
  check('it is paid exactly its gap, because the cap does not bind', Math.abs(r.paid[1] - 1.0) < 1e-9, `paid ${r.paid[1]}`);
  check('its income is updated in the same call', Math.abs(r.incomeAfter[1] - 1.0) < 1e-9, `incomeAfter ${r.incomeAfter[1]}`);
  const paidHeads: Array<[number, number]> = [];
  measureAndPayRelief({ households, basket: 1.0, treasury: 100, capShare: 0.15, pay: (h, a) => paidHeads.push([h, a]) });
  check('the payment goes to the household head', paidHeads.length === 1 && paidHeads[0][0] === 1, JSON.stringify(paidHeads));
}

// ── 2. An empty household is neither counted nor paid ──────────────────────────────────────────────────────────
// The fault: a household with nobody in it had a basket of zero and an income of zero, and the test's floor made zero
// income "below" it, so empty houses joined the poor list and could never be paid.
{
  const households = list([
    { ae: 0, income: 0 },     // empty house
    { ae: 1, income: 0.5 },   // half a basket short
  ]);
  const r = measureAndPayRelief({ households, basket: 1.0, treasury: 100, capShare: 0.15 });
  check('an empty household is excluded from the count', r.excludedEmpty === 1, `excluded ${r.excludedEmpty}`);
  check('an empty household is not counted poor', r.poorCount === 1, `poorCount ${r.poorCount}`);
  check('an empty household is paid nothing', r.paid[0] === 0, `paid ${r.paid[0]}`);
  check('and only the real household is paid', Math.abs(r.total - 0.5) < 1e-9, `total ${r.total}`);
  const allEmpty = measureAndPayRelief({ households: list([{ ae: 0, income: 0 }]), basket: 1, treasury: 100, capShare: 0.15 });
  check('a kingdom of empty houses pays nothing and counts nobody', allEmpty.total === 0 && allEmpty.poorCount === 0, `total ${allEmpty.total} poor ${allEmpty.poorCount}`);
}

// ── 3. The payment never exceeds the cap ───────────────────────────────────────────────────────────────────────
// The fault: the cap was a share of the purse and the amount was a formula, so the two were never compared in one
// place. Here the cap is the last thing applied and the total cannot pass it.
{
  const households = list([
    { ae: 4, income: 0 },  // four baskets short
    { ae: 3, income: 0 },  // three
    { ae: 2, income: 0 },  // two
  ]);
  const treasury = 10;
  const capShare = 0.15; // the cap is 1.5 coin against a gap of 9
  const r = measureAndPayRelief({ households, basket: 1.0, treasury, capShare });
  check('the cap is the share of the purse it was handed', Math.abs(r.cap - 1.5) < 1e-9, `cap ${r.cap}`);
  check('the line reports that the cap bound', r.capped === true, `capped ${r.capped}`);
  check('the total is the cap, to the last coin step', Math.abs(r.total - r.cap) < 1e-9, `total ${r.total} cap ${r.cap}`);
  check('the total never exceeds the cap', r.total <= r.cap + 1e-12, `total ${r.total} cap ${r.cap}`);
  check('every household is scaled the same way', Math.abs(r.paid[0] / 4 - r.paid[1] / 3) < 1e-9, `${r.paid[0]} vs ${r.paid[1]}`);
  check('nobody is paid more than their own gap', r.paid[0] <= 4 + 1e-9 && r.paid[1] <= 3 + 1e-9 && r.paid[2] <= 2 + 1e-9, `${r.paid[0]}, ${r.paid[1]}, ${r.paid[2]}`);
  const emptyTreasury = measureAndPayRelief({ households, basket: 1.0, treasury: 0, capShare: 0.15 });
  check('an empty purse pays nothing at all', emptyTreasury.total === 0 && emptyTreasury.capped === true, `total ${emptyTreasury.total}`);
  const negativeTreasury = measureAndPayRelief({ households, basket: 1.0, treasury: -50, capShare: 0.15 });
  check('a negative purse cannot pay', negativeTreasury.total === 0 && negativeTreasury.cap === 0, `total ${negativeTreasury.total}`);
}

// ── 4. The amount is the household's own gap, not a base and not a share of the purse ─────────────────────────
{
  const households = list([
    { ae: 1, income: 0 },      // a whole basket short
    { ae: 1, income: 0.25 },   // three quarters
    { ae: 2, income: 1.0 },    // one basket short over two adults
    { ae: 1, income: 5 },      // comfortable
  ]);
  const r = measureAndPayRelief({ households, basket: 1.0, treasury: 1000, capShare: 0.15 });
  check('the whole gap is paid to the household that is a whole basket short', Math.abs(r.paid[0] - 1.0) < 1e-9, `${r.paid[0]}`);
  check('three quarters of a basket is paid to the one three quarters short', Math.abs(r.paid[1] - 0.75) < 1e-9, `${r.paid[1]}`);
  check('two adults one basket short get that one basket', Math.abs(r.paid[2] - 1.0) < 1e-9, `${r.paid[2]}`);
  check('a comfortable household is paid nothing', r.paid[3] === 0, `${r.paid[3]}`);
  check('the poor count is the three that are short', r.poorCount === 3, `poorCount ${r.poorCount}`);
  const richer = measureAndPayRelief({ households, basket: 1.0, treasury: 1000, capShare: 0.30 });
  check('the cap share changes the cap and nothing else', Math.abs(richer.cap - 300) < 1e-9 && Math.abs(richer.total - r.total) < 1e-9, `cap ${richer.cap}`);
}

// ── 5. The tax rate is a setting, not a constant in this file ─────────────────────────────────────────────────
{
  const raw = readFileSync(new URL('../src/ai/noor-brain/economy/EconomyMeasuredRelief.ts', import.meta.url), 'utf8');
  // the header explains why the tax is a setting; what must not carry it is the code
  const source = raw.replace(/\/\*[\s\S]*?\*\//g, '').replace(/^\s*\/\/.*$/gm, '');
  check('the relief file never mentions the tax rate', !/tax_rate|taxRate/.test(source));
  check('the relief file sets no default cap of its own', !/capShare\s*[:=]\s*0\.\d/.test(source));
  const noSettings = measureAndPayRelief({ households: list([{ ae: 1, income: 0 }]), basket: 1, treasury: 100, capShare: Number.NaN });
  check('a missing cap setting pays nothing rather than guessing', noSettings.total === 0, `total ${noSettings.total}`);
}

console.log(`\n${pass} passed, ${fail} failed`);
if (fail > 0) process.exit(1);
