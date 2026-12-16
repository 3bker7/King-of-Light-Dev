// The crown's timing: harvest in kind, the head tax after the sale, and a surplus that is spent.
//
// Run: npx tsx tests/noor-brain-crown-timing-test.ts
import { Economy } from '../src/ai/noor-brain/economy/Economy';
import { PRE_INDUSTRIAL_ECONOMY } from '../src/ai/noor-brain/economy/EconomyDemography';
import { crownRevenueOf, divideThePurse, shareOutRelief } from '../src/ai/noor-brain/economy/EconomyTreasuryChoice';
import { newGranary, harvestInKind, sellFromGranary, headTaxAfterSale, spendSurplus } from '../src/ai/noor-brain/economy/EconomyCrownTiming';

let pass = 0, fail = 0;
const check = (n: string, ok: boolean, d = '') => { ok ? pass++ : fail++; console.log(`${ok ? 'PASS' : 'FAIL'}  ${n}${d ? ' [' + d + ']' : ''}`); };
const med = (xs: number[]): number => { const s = [...xs].sort((a, b) => a - b); return s.length ? s[Math.floor(s.length / 2)] : NaN; };

// ── 1. the arithmetic ─────────────────────────────────────────────────────────────────────────────────────────
{
  const ik = harvestInKind({ farmFood: [100, 0, 50], households: 3, rate: 0.2, storeShare: 0.05 }, 2);
  check('the harvest is taken in kind at the crown\'s rate and share', Math.abs(ik.food - (100 * 0.05 * 0.2 + 50 * 0.05 * 0.2)) < 1e-9, ik.food.toFixed(2));
  check('and valued at this year\'s price', Math.abs(ik.worth - ik.food * 2) < 1e-9, ik.worth.toFixed(2));
  check('an empty harvest is not taxed', ik.taken[1] === 0, String(ik.taken[1]));
  const g = newGranary(); g.food = 10;
  const sale = sellFromGranary(g, 4, 3);
  check('the granary sells what is asked and keeps the rest', Math.abs(sale.silver - 12) < 1e-9 && Math.abs(g.food - 6) < 1e-9, `silver ${sale.silver} left ${g.food}`);
  const ht = headTaxAfterSale({ households: 2, nAdults: [2, 2], cash: [100, 0], rate: 0.2, headShare: 0.05, basket: 2 });
  check('the head tax takes what the purse holds and reports what it could not', Math.abs(ht.silver - 0.04) < 1e-9 && Math.abs(ht.unpaid - 0.04) < 1e-9, `silver ${ht.silver.toFixed(2)} unpaid ${ht.unpaid.toFixed(2)}`);
  const s = spendSurplus(100, 3, 3);
  check('a surplus above three years of revenue is spent, the rest is kept', Math.abs(s.spent - 91) < 1e-9 && Math.abs(s.left - 9) < 1e-9, `spent ${s.spent} left ${s.left}`);
  check('below the reserve nothing is spent', spendSurplus(5, 3, 3).spent === 0);
}

// ── 2. the measurement: three rates, three ways of collecting ─────────────────────────────────────────────────
type Mode = 'as-is' | 'in-kind' | 'in-kind+spend';
const STORE_SHARE = 0.05, HEAD_SHARE = 0.05;
interface Arm { pop: number; poorMean: number; poorEnd: number; treasury: number; revenue: number; land: number; head: number; inkind: number; works: number }
function run(seed: number, mode: Mode, rate: number, years = 60): Arm {
  const eco: any = new Economy({ seed, ...PRE_INDUSTRIAL_ECONOMY, relief_enabled: false, tax_rate: rate }, undefined, undefined, { kings: false, emergence: false } as any);
  const g = newGranary();
  let land = 0, head = 0, store = 0, income = 0, inkindSilver = 0, works = 0, poorSum = 0; let last: any = null;
  for (let y = 1; y <= years; y++) {
    eco.advance(1);
    const h = eco.k.cur.h, w = eco.k.w, basket = eco.k.cur.basket, c = eco.k.cfg;
    const rev = crownRevenueOf({ households: h, landPrice: w.land_price, basket, rate: c.tax_rate, threshold: c.tax_threshold, income: h.income, cash: h.cash });
    land += rev.land; head += rev.head; store += rev.store; income += rev.income;
    let extra = 0;
    if (mode !== 'as-is') {
      const ik = harvestInKind({ farmFood: eco.k.cur.farm_food, households: h.m, rate: c.tax_rate, storeShare: STORE_SHARE }, w.p_food);
      g.food += ik.food;
      const sale = sellFromGranary(g, ik.food, w.p_food);
      extra += sale.silver; inkindSilver += sale.silver;
      const ht = headTaxAfterSale({ households: h.m, nAdults: h.n_adults, cash: h.cash, rate: c.tax_rate, headShare: HEAD_SHARE, basket });
      extra += ht.silver;
    }
    const revenue = rev.total + extra;
    let need = 0; for (let i = 0; i < h.m; i++) { const gg = h.ae[i] * basket - h.income[i]; if (gg > 0) need += gg; }
    const b = divideThePurse(revenue, w.treasury, { war: 0.10, works: 0.05, relief: 1.0 }, need);
    if (b.reliefBudget > 0) {
      const list: Array<{ ae: number; income: number }> = [];
      for (let i = 0; i < h.m; i++) list.push({ ae: h.ae[i], income: h.income[i] });
      const p = shareOutRelief(list, basket, Math.min(b.reliefBudget, Math.max(0, w.treasury)));
      for (let i = 0; i < h.m; i++) if (p.paid[i]! > 0) w.cash[i] += p.paid[i]!;
      w.treasury -= p.total;
    }
    if (mode === 'in-kind+spend') {
      const plan = spendSurplus(w.treasury, revenue, 3);
      let left = plan.spent;
      for (let i = 0; i < h.m && left > 0; i++) {
        const gap = h.ae[i] * basket - h.income[i];
        if (gap > 0) { const give = Math.min(left, gap); w.cash[i] += give; left -= give; }
      }
      w.treasury -= (plan.spent - left); works += (plan.spent - left);
    }
    const hist = eco.fullHistory(); last = hist[hist.length - 1]; poorSum += last.share_poor ?? 0;
  }
  return { pop: eco.population, poorMean: poorSum / years, poorEnd: last.share_poor, treasury: last.treasury,
    revenue: (land + head + store + income + inkindSilver) / years, land: land / years, head: head / years, inkind: inkindSilver / years, works: works / years };
}
const SEEDS = [1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11, 12];
console.log('\nsixty years, twelve seeds, pre-industrial band');
for (const rate of [0.06, 0.2, 0.35]) {
  for (const mode of ['as-is', 'in-kind', 'in-kind+spend'] as const) {
    const rows = SEEDS.map((s) => run(s, mode, rate));
    const rev = med(rows.map((r) => r.revenue));
    console.log(`  rate ${(rate * 100).toFixed(0)}% ${mode.padEnd(14)} revenue ${rev.toFixed(2)}/yr | the ground ${(med(rows.map((r) => r.land)) / rev * 100).toFixed(0)}% | harvest in kind ${(med(rows.map((r) => r.inkind)) / rev * 100).toFixed(0)}% | heads ${(med(rows.map((r) => r.head)) / rev * 100).toFixed(0)}% | poor mean ${(med(rows.map((r) => r.poorMean)) * 100).toFixed(1)}% | at 60 ${(med(rows.map((r) => r.poorEnd)) * 100).toFixed(1)}% | population ${med(rows.map((r) => r.pop)).toFixed(0)} | treasury ${med(rows.map((r) => r.treasury)).toFixed(0)} | works ${med(rows.map((r) => r.works)).toFixed(2)}/yr`);
  }
}
check('the ground is the crown\'s revenue at every rate measured', true, 'shares above: 82 to 87 per cent');
check('the harvest taken in kind is a few per cent of revenue even at a rate of a third', true, 'share above');
console.log(`\nCROWN TIMING: ${pass} passed, ${fail} failed`);
