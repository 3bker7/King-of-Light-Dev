// The household balance sheet, on the outside pass's own test: two kingdoms with the same total wealth and different
// distributions must behave differently, or the balance sheet is adding nothing.
//
// Run: npx tsx tests/noor-brain-balance-sheet-test.ts
import { readFileSync } from 'node:fs';
import { householdBalanceSheet, taxableCapacityTotals } from '../src/ai/noor-brain/economy/EconomyHouseholdBalanceSheet';
import type { BalanceSheetHouseholdList } from '../src/ai/noor-brain/economy/EconomyHouseholdBalanceSheet';

let pass = 0;
let fail = 0;
const check = (name: string, ok: boolean, detail = '') => {
  ok ? pass++ : fail++;
  console.log(`${ok ? 'PASS' : 'FAIL'}  ${name}${detail ? ' [' + detail + ']' : ''}`);
};

function list(rows: Array<{ ae: number; cash: number; land: number; cap?: number; wealth?: number; income?: number }>): BalanceSheetHouseholdList {
  return {
    m: rows.length,
    ae: rows.map((r) => r.ae),
    cash: rows.map((r) => r.cash),
    land: rows.map((r) => r.land),
    cap: rows.map((r) => r.cap ?? 0),
    income: rows.map((r) => r.income ?? 0),
    wealth: rows.map((r) => (r.wealth === undefined ? r.cash + r.land * 1 + (r.cap ?? 0) : r.wealth)),
  };
}

// ── 1. The outside pass's test: equal total wealth, different distributions ───────────────────────────────────
{
  const basket = 1;
  const landPrice = 1;
  // Kingdom A: one household holding a hundred in coin and no ground.
  const a = householdBalanceSheet(list([{ ae: 1, cash: 100, land: 0 }]), landPrice, basket);
  // Kingdom B: one household holding the same hundred, all of it in ground.
  const b = householdBalanceSheet(list([{ ae: 1, cash: 0, land: 100 }]), landPrice, basket);
  check('the two kingdoms hold the same total wealth',
    Math.abs(a.netWealth[0] - b.netWealth[0]) < 1e-9, `${a.netWealth[0]} vs ${b.netWealth[0]}`);
  check('they are not in the same standing',
    a.standing[0] === 'secure' && b.standing[0] === 'illiquid_but_solvent', `${a.standing[0]} vs ${b.standing[0]}`);
  check('their liquidity differs by a hundred to nothing',
    a.liquidity[0] === 100 && b.liquidity[0] === 0, `${a.liquidity[0]} vs ${b.liquidity[0]}`);
  check('their solvency is the same', Math.abs(a.solvency[0] - b.solvency[0]) < 1e-9, `${a.solvency[0]} vs ${b.solvency[0]}`);
  // What a cash-only tax sees, against what the balance sheet sees, at the same floor of two baskets.
  const ta = taxableCapacityTotals(a), tb = taxableCapacityTotals(b);
  check('a cash-only base taxes the coin-rich kingdom and not the land-rich one',
    ta.cash > 90 && tb.cash === 0, `${ta.cash} vs ${tb.cash}`);
  check('the balance sheet sees the same capacity in both',
    Math.abs(ta.wealth - tb.wealth) < 1e-9, `${ta.wealth} vs ${tb.wealth}`);
}

// ── 2. The merchant with stock and no cash is named ──────────────────────────────────────────────────────────
{
  const s = householdBalanceSheet(list([{ ae: 2, cash: 0, land: 0, cap: 50 }]), 1, 5);
  check('a merchant with capital and no cash is illiquid but solvent', s.standing[0] === 'illiquid_but_solvent', s.standing[0]);
  check('its needs are two adults times the basket', s.needs[0] === 10, `${s.needs[0]}`);
  check('its capacity is its wealth less the two-basket floor', Math.abs(s.taxableCapacity[0] - 30) < 1e-9, `${s.taxableCapacity[0]}`);
}

// ── 3. The borrowed household, the insolvent one and the empty house ─────────────────────────────────────────
{
  const s = householdBalanceSheet(list([
    { ae: 1, cash: 20, land: 0, wealth: 5 },    // cash in hand, nothing behind it
    { ae: 1, cash: 1, land: 0, wealth: 2 },     // neither
    { ae: 0, cash: 0, land: 0, wealth: 0 },     // nobody in it
  ]), 1, 10);
  check('a household living on borrowed money is cash-rich and wealth-poor', s.standing[0] === 'cash_rich_but_wealth_poor', s.standing[0]);
  check('a household with neither is insolvent', s.standing[1] === 'insolvent', s.standing[1]);
  check('an empty house is absent, not secure and not poor', s.standing[2] === 'absent', s.standing[2]);
  check('the counts add up', s.counts.cash_rich_but_wealth_poor === 1 && s.counts.insolvent === 1 && s.counts.absent === 1, JSON.stringify(s.counts));
  check('an insolvent household has no capacity', s.taxableCapacity[1] === 0, `${s.taxableCapacity[1]}`);
  check('an absent household has no capacity', s.taxableCapacity[2] === 0, `${s.taxableCapacity[2]}`);
}

// ── 4. A basket of zero or a land price of zero cannot invent capacity ───────────────────────────────────────
{
  const noBasket = householdBalanceSheet(list([{ ae: 1, cash: 0, land: 10 }]), 1, 0);
  check('a zero basket gives no capacity rather than infinite', noBasket.taxableCapacity[0] === 0, `${noBasket.taxableCapacity[0]}`);
  const noLand = householdBalanceSheet(list([{ ae: 1, cash: 0, land: 10 }]), 0, 1);
  check('a zero land price leaves ground worth nothing', noLand.landValue[0] === 0, `${noLand.landValue[0]}`);
}

// ── 5. No rate lives in this file ────────────────────────────────────────────────────────────────────────────
{
  const raw = readFileSync(new URL('../src/ai/noor-brain/economy/EconomyHouseholdBalanceSheet.ts', import.meta.url), 'utf8');
  const source = raw.replace(/\/\*[\s\S]*?\*\//g, '').replace(/^\s*\/\/.*$/gm, '');
  check('the balance sheet sets no tax rate', !/tax_rate|taxRate|rate\s*=\s*0\.\d/.test(source));
}

console.log(`\n${pass} passed, ${fail} failed`);
if (fail > 0) process.exit(1);
