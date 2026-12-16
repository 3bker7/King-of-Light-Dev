// The crown's purse as a choice: what it collects, what it claims, and what a cut does two years later.
//
// Run: npx tsx tests/noor-brain-treasury-choice-test.ts
import { Economy } from '../src/ai/noor-brain/economy/Economy';
import { PRE_INDUSTRIAL_ECONOMY } from '../src/ai/noor-brain/economy/EconomyDemography';
import { crownRevenueOf, divideThePurse, shareOutRelief } from '../src/ai/noor-brain/economy/EconomyTreasuryChoice';

let pass = 0, fail = 0;
const check = (n: string, ok: boolean, d = '') => { ok ? pass++ : fail++; console.log(`${ok ? 'PASS' : 'FAIL'}  ${n}${d ? ' [' + d + ']' : ''}`); };
const med = (xs: number[]): number => { const s = [...xs].sort((a, b) => a - b); return s.length ? s[Math.floor(s.length / 2)] : NaN; };

// ── 1. the order of claims: war first, works second, relief last ──────────────────────────────────────────────
{
  const b = divideThePurse(100, 100, { war: 0.2, works: 0.1, relief: 0.5 }, 40);
  check('war takes its share first', Math.abs(b.toWar - 20) < 1e-9, b.toWar.toFixed(1));
  check('works takes its share second', Math.abs(b.toWorks - 10) < 1e-9, b.toWorks.toFixed(1));
  check('relief is capped by what is left in the purse', Math.abs(b.reliefBudget - 50) < 1e-9, b.reliefBudget.toFixed(1));
  const poor = divideThePurse(100, 15, { war: 0.2, works: 0.1, relief: 0.5 }, 40);
  check('a purse that cannot cover the first two claims pays no relief and says so', poor.reliefBudget === 0 && poor.cut, `budget ${poor.reliefBudget} cut ${poor.cut}`);
}

// ── 2. a small budget is shared, not spent on the first houses in the list ────────────────────────────────────
{
  const r = shareOutRelief([{ ae: 1, income: 0 }, { ae: 1, income: 0 }], 10, 10);
  check('two households, half the money they need: each gets half', Math.abs(r.paid[0]! - 5) < 1e-9 && Math.abs(r.paid[1]! - 5) < 1e-9, `${r.paid[0]!.toFixed(1)} ${r.paid[1]!.toFixed(1)}`);
  check('and the total is the budget', Math.abs(r.total - 10) < 1e-9, r.total.toFixed(1));
  const full = shareOutRelief([{ ae: 1, income: 0 }], 10, 50);
  check('a budget larger than the need pays the need, not the budget', Math.abs(full.total - 10) < 1e-9, full.total.toFixed(1));
}

// ── 3. what the crown collects, and from what ─────────────────────────────────────────────────────────────────
interface Arm { pop: number; poorMean: number; poorEnd: number; poorAt30: number; poorAt32: number; treasury: number; cuts: number; paid: number; revenue: number; land: number; head: number; store: number; income: number }
const CLAIMS = { war: 0.10, works: 0.05, relief: 0.5 };
function run(seed: number, reliefShare: number, cutAt = 0, years = 60): Arm {
  const eco: any = new Economy({ seed, ...PRE_INDUSTRIAL_ECONOMY, relief_enabled: false }, undefined, undefined, { kings: false, emergence: false } as any);
  let poorSum = 0, cuts = 0, paidSum = 0, revSum = 0, landSum = 0, headSum = 0, storeSum = 0, incSum = 0;
  let poorAt30 = NaN, poorAt32 = NaN; let last: any = null;
  for (let y = 1; y <= years; y++) {
    eco.advance(1);
    const h = eco.k.cur.h, w = eco.k.w, basket = eco.k.cur.basket, c = eco.k.cfg;
    const rev = crownRevenueOf({ households: h, landPrice: w.land_price, basket, rate: c.tax_rate, threshold: c.tax_threshold, income: h.income, cash: h.cash });
    revSum += rev.total; landSum += rev.land; headSum += rev.head; storeSum += rev.store; incSum += rev.income;
    const active = cutAt === 0 || y <= cutAt;
    if (active && reliefShare > 0) {
      let need = 0; for (let i = 0; i < h.m; i++) { const g = h.ae[i] * basket - h.income[i]; if (g > 0) need += g; }
      const b = divideThePurse(rev.total, w.treasury, { ...CLAIMS, relief: reliefShare }, need);
      if (b.cut) cuts++;
      if (b.reliefBudget > 0) {
        const list: Array<{ ae: number; income: number }> = [];
        for (let i = 0; i < h.m; i++) list.push({ ae: h.ae[i], income: h.income[i] });
        const p = shareOutRelief(list, basket, Math.min(b.reliefBudget, Math.max(0, w.treasury)));
        for (let i = 0; i < h.m; i++) if (p.paid[i]! > 0) w.cash[i] += p.paid[i]!;
        w.treasury -= p.total; paidSum += p.total;
      }
    }
    const hist = eco.fullHistory(); last = hist[hist.length - 1]; poorSum += last.share_poor ?? 0;
    if (y === 30) poorAt30 = last.share_poor; if (y === 32) poorAt32 = last.share_poor;
  }
  return { pop: eco.population, poorMean: poorSum / years, poorEnd: last.share_poor, poorAt30, poorAt32, treasury: last.treasury, cuts, paid: paidSum,
    revenue: revSum / years, land: landSum / years, head: headSum / years, store: storeSum / years, income: incSum / years };
}
const SEEDS = [1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11, 12];
const none = SEEDS.map((s) => run(s, 0));
console.log(`\nthe crown collects, a year, median of twelve seeds: ${med(none.map((r) => r.revenue)).toFixed(2)} gold`);
console.log(`  of which the ground ${med(none.map((r) => r.land)).toFixed(2)}, the heads ${med(none.map((r) => r.head)).toFixed(2)}, the store ${med(none.map((r) => r.store)).toFixed(2)}, income above the line ${med(none.map((r) => r.income)).toFixed(2)}`);
console.log(`  and its purse reaches ${med(none.map((r) => r.treasury)).toFixed(0)} gold by year 60, from saving what it does not spend`);

for (const share of [0, 0.05, 0.1, 0.2, 0.5]) {
  const rows = SEEDS.map((s) => run(s, share));
  console.log(`relief ${(share * 100).toFixed(0).padStart(3)}% of revenue: poor mean ${(med(rows.map((r) => r.poorMean)) * 100).toFixed(1)}% | at year 60 ${(med(rows.map((r) => r.poorEnd)) * 100).toFixed(1)}% | population ${med(rows.map((r) => r.pop)).toFixed(0)} | treasury ${med(rows.map((r) => r.treasury)).toFixed(0)} | years cut ${med(rows.map((r) => r.cuts)).toFixed(0)} | paid ${med(rows.map((r) => r.paid)).toFixed(0)} silver`);
}
const cut = SEEDS.map((s) => run(s, 0.5, 30));
const steady = SEEDS.map((s) => run(s, 0.5));
console.log(`\nrelief at half the revenue, then CUT at year 30: poor at 30 ${(med(cut.map((r) => r.poorAt30)) * 100).toFixed(1)}% | two years after the cut ${(med(cut.map((r) => r.poorAt32)) * 100).toFixed(1)}%`);
console.log(`the same relief never cut:                        poor at 30 ${(med(steady.map((r) => r.poorAt30)) * 100).toFixed(1)}% | at 32 ${(med(steady.map((r) => r.poorAt32)) * 100).toFixed(1)}%`);
console.log(`no relief at all:                                 poor at 30 ${(med(none.map((r) => r.poorAt30)) * 100).toFixed(1)}% | at 32 ${(med(none.map((r) => r.poorAt32)) * 100).toFixed(1)}%`);
check('a cut at half the revenue leaves people no worse than no relief at all, because the sums are small',
  med(cut.map((r) => r.poorAt32)) <= med(none.map((r) => r.poorAt32)) + 1e-9,
  `${(med(cut.map((r) => r.poorAt32)) * 100).toFixed(1)}% against ${(med(none.map((r) => r.poorAt32)) * 100).toFixed(1)}%`);

// ── 4. the cut that matters: the crown's own rule, which spends the purse, stopped at year 30 ────────────────
interface CutArm { at30: number; at32: number; at34: number; poorMean: number; pop: number; treasury: number }
function crownRule(seed: number, mode: 'never' | 'always' | 'cut', years = 60): CutArm {
  const eco: any = new Economy({ seed, ...PRE_INDUSTRIAL_ECONOMY, relief_enabled: mode !== 'never' }, undefined, undefined, { kings: false, emergence: false } as any);
  let at30 = NaN, at32 = NaN, at34 = NaN, poorSum = 0; let last: any = null;
  for (let y = 1; y <= years; y++) {
    if (mode === 'cut' && y === 31) eco.k.cfg.relief_enabled = false;
    eco.advance(1);
    const hist = eco.fullHistory(); last = hist[hist.length - 1]; poorSum += last.share_poor ?? 0;
    if (y === 30) at30 = last.share_poor; if (y === 32) at32 = last.share_poor; if (y === 34) at34 = last.share_poor;
  }
  return { at30, at32, at34, poorMean: poorSum / years, pop: eco.population, treasury: last.treasury };
}
const arms: Array<['never' | 'always' | 'cut', string]> = [['never', 'no relief at all'], ['always', 'relief kept on'], ['cut', 'relief cut at year 30']];
console.log('');
for (const [mode, label] of arms) {
  const rows = SEEDS.map((s) => crownRule(s, mode));
  console.log(`  ${label.padEnd(22)} poor at 30 ${(med(rows.map((r) => r.at30)) * 100).toFixed(1)}% | at 32 ${(med(rows.map((r) => r.at32)) * 100).toFixed(1)}% | at 34 ${(med(rows.map((r) => r.at34)) * 100).toFixed(1)}% | mean ${(med(rows.map((r) => r.poorMean)) * 100).toFixed(1)}% | population ${med(rows.map((r) => r.pop)).toFixed(0)} | treasury ${med(rows.map((r) => r.treasury)).toFixed(0)}`);
}
const cutCrown = SEEDS.map((s) => crownRule(s, 'cut'));
const onCrown = SEEDS.map((s) => crownRule(s, 'always'));
check('cutting the crown\'s relief costs poverty within two years', med(cutCrown.map((r) => r.at32)) > med(onCrown.map((r) => r.at32)) + 1e-9,
  `${(med(cutCrown.map((r) => r.at32)) * 100).toFixed(1)}% against ${(med(onCrown.map((r) => r.at32)) * 100).toFixed(1)}%`);
check('and the purse recovers afterwards, so the cut was a choice and not a necessity', med(cutCrown.map((r) => r.treasury)) > 100,
  `${med(cutCrown.map((r) => r.treasury)).toFixed(0)} gold by year 60`);
console.log(`\nTREASURY CHOICE: ${pass} passed, ${fail} failed`);
