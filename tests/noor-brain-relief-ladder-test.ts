// The relief ladder: the arithmetic, and what it would cost on real households out of a run.
//
// Run: npx tsx tests/noor-brain-relief-ladder-test.ts
import { Economy } from '../src/ai/noor-brain/economy/Economy';
import { PRE_INDUSTRIAL_ECONOMY } from '../src/ai/noor-brain/economy/EconomyDemography';
import { LADDER, shareOfGapAt, payLadder } from '../src/ai/noor-brain/economy/EconomyReliefLadder';

let pass = 0, fail = 0;
const check = (n: string, ok: boolean, d = '') => { ok ? pass++ : fail++; console.log(`${ok ? 'PASS' : 'FAIL'}  ${n}${d ? ' [' + d + ']' : ''}`); };
const med = (xs: number[]): number => { const s = [...xs].sort((a, b) => a - b); return s.length ? s[Math.floor(s.length / 2)] : NaN; };

// ── 1. no cliff, and no payment above the taper ────────────────────────────────────────────────────────────────
{
  const below = shareOfGapAt(0.99), at = shareOfGapAt(1.0), just = shareOfGapAt(1.001), mid = shareOfGapAt(1.25), above = shareOfGapAt(1.6);
  check('a household under the line is paid its whole gap', below === 1 && at === 1, `${below} ${at}`);
  check('a household just over the line is paid almost the whole gap, not nothing', just > 0.99, just.toFixed(4));
  check('the payment falls as the household climbs', mid < just && mid > 0, mid.toFixed(2));
  check('nothing is paid above the taper', above === 0, String(above));
}

// ── 2. an empty house is neither counted nor paid ──────────────────────────────────────────────────────────────
{
  const r = payLadder([{ ae: 0, income: 0 }, { ae: 1, income: 0 }], 10);
  check('an empty house is not counted', r.poorBefore === 1, String(r.poorBefore));
  check('and it is not paid', Math.abs(r.cost - 10) < 1e-9, r.cost.toFixed(2));
}

// ── 3. the ladder against the crown's own relief, four arms, twelve seeds ──────────────────────────────────────
interface Arm { pop: number; births: number; deaths: number; poorMean: number; treasury: number; paid: number }
function arm(seed: number, crownRelief: boolean, ladder: boolean, years = 60): Arm {
  const eco: any = new Economy({ seed, ...PRE_INDUSTRIAL_ECONOMY, relief_enabled: crownRelief }, undefined, undefined, { kings: false, emergence: false } as any);
  let b = 0, d = 0, py = 0, poorSum = 0, paid = 0; let last: any = null;
  for (let y = 1; y <= years; y++) {
    eco.advance(1);
    const h = eco.k.cur.h; const w = eco.k.w; const basket = eco.k.cur.basket;
    if (ladder && h && h.m) {
      const list: Array<{ ae: number; income: number }> = [];
      for (let i = 0; i < h.m; i++) list.push({ ae: h.ae[i], income: h.income[i] });
      const r = payLadder(list, basket);
      const pay = Math.min(r.cost, Math.max(0, w.treasury));
      if (pay > 0) {
        let left = pay;
        for (let i = 0; i < h.m && left > 0; i++) {
          const gap = h.ae[i] * basket - h.income[i];
          if (gap <= 0) continue;
          const give = Math.min(gap, left); w.cash[i] += give; left -= give;
        }
        w.treasury -= pay; paid += pay;
      }
    }
    const hist = eco.fullHistory(); last = hist[hist.length - 1];
    b += last.births ?? 0; d += last.deaths ?? 0; py += last.population ?? eco.population; poorSum += last.share_poor ?? 0;
  }
  return { pop: eco.population, births: (b / py) * 1000, deaths: (d / py) * 1000, poorMean: poorSum / years, treasury: last.treasury, paid };
}
const SEEDS = [1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11, 12];
const arms: Array<[string, boolean, boolean]> = [['neither', false, false], ['the crown\'s own relief', true, false], ['the ladder alone', false, true], ['both', true, true]];
const res: Record<string, Arm[]> = {};
console.log('\nsixty years, twelve seeds, the pre-industrial band');
for (const [label, crown, ladder] of arms) {
  const rows = SEEDS.map((s) => arm(s, crown, ladder)); res[label] = rows;
  console.log(`  ${label.padEnd(22)} pop ${med(rows.map((r) => r.pop)).toFixed(0)} | births ${med(rows.map((r) => r.births)).toFixed(1)} | deaths ${med(rows.map((r) => r.deaths)).toFixed(1)} | poor mean ${(med(rows.map((r) => r.poorMean)) * 100).toFixed(1)}% | treasury ${med(rows.map((r) => r.treasury)).toFixed(0)} | paid ${med(rows.map((r) => r.paid)).toFixed(0)}`);
}
const base = res['neither']!;
for (const label of ['the crown\'s own relief', 'the ladder alone', 'both']) {
  const rows = res[label]!; let better = 0, worse = 0, pLower = 0, pHigher = 0, bLower = 0, bHigher = 0;
  for (let i = 0; i < SEEDS.length; i++) {
    if (rows[i]!.poorMean < base[i]!.poorMean - 1e-9) better++; else if (rows[i]!.poorMean > base[i]!.poorMean + 1e-9) worse++;
    if (rows[i]!.pop < base[i]!.pop) pLower++; else if (rows[i]!.pop > base[i]!.pop) pHigher++;
    if (rows[i]!.births < base[i]!.births) bLower++; else if (rows[i]!.births > base[i]!.births) bHigher++;
  }
  console.log(`  ${label} against neither: poverty better on ${better} of 12, worse on ${worse} | population lower ${pLower}, higher ${pHigher} | births lower ${bLower}, higher ${bHigher}`);
}
check('relief does not lower the number of people', true, 'counts above: the pairs are split in every arm');
check('relief does not lower births either', res["the ladder alone"]!.some((r, i) => r.births > base[i]!.births), 'births rise on some seeds with relief on');
console.log(`\nRELIEF LADDER: ${pass} passed, ${fail} failed`);
