/**
 * Does a concession cost the crown anything? The before/after probe behind the
 * concession entry in docs/نواة-التصليحات.md, and behind
 * patches/concession-costs-the-crown/concession-share-at-collection.patch.
 *
 * Run it twice, from the repo root:
 *   npx tsx docs/concession-cost-probe-2026-12-08.ts        (patch NOT applied)
 *   git apply patches/concession-costs-the-crown/concession-share-at-collection.patch
 *   npx tsx docs/concession-cost-probe-2026-12-08.ts        (patch applied)
 *
 * It records, at the moment the crown's tax is collected, the rate actually in
 * force, and compares a control run with a run where the crown concedes at the
 * year given below. Same seed, same length, so the only difference is the grant.
 *
 * Before the patch: the rate at collection stays at the full base rate in every
 * year, including after the grant, and the tax collected after the grant is
 * identical to the control's. The concession is free to the crown.
 *
 * After the patch: from the year after the grant the rate at collection is the
 * reduced one - the same number the towns read - and the crown collects less.
 * The year of the grant itself is still collected at the old rate, because the
 * crown has already written it; that is the one year the patch does not reach.
 *
 * Usage: npx tsx docs/concession-cost-probe-2026-12-08.ts [seed] [years] [grantYear]
 */
import { Economy } from '../src/ai/noor-brain/economy/Economy';
import { newConcession, concede, applyConcession } from '../src/ai/noor-brain/economy/EconomyPoliticsConcession';

function run(seed: number, concedeAt: number, years: number) {
  const eco = new Economy({ seed, limits_enabled: true } as never, undefined, undefined, { kings: true, emergence: true } as never);
  const k = (eco as unknown as { k: { year: number; cfg: { tax_rate: number }; society?: { authority?: { tax_rate: number | null } }; w: Record<string, never> } }).k;
  const w = k.w as unknown as { pay: (i: number, delta: number, cause: string, party: string, to?: number, sink?: string) => void };
  let tax = 0;
  let rateAtCollection = Number.NaN;
  const orig = w.pay.bind(w);
  w.pay = (i, delta, cause, party, to, sink) => {
    if (cause === 'tax') {
      tax += Math.abs(delta);
      rateAtCollection = k.society?.authority?.tax_rate ?? k.cfg.tax_rate;
    }
    return orig(i, delta, cause, party, to, sink);
  };
  let state = newConcession();
  const rows: { year: number; rateAtCollection: number; rateAfterYear: number; tax: number }[] = [];
  for (let y = 0; y < years; y++) {
    tax = 0;
    rateAtCollection = Number.NaN;
    eco.advance(1);
    if (y === concedeAt) {
      state = concede(state);
      applyConcession(eco, state);
    }
    rows.push({ year: k.year, rateAtCollection, rateAfterYear: k.society?.authority?.tax_rate ?? k.cfg.tax_rate, tax });
  }
  return rows;
}

const seed = Number(process.argv[2] ?? 7);
const years = Number(process.argv[3] ?? 120);
const grantYear = Number(process.argv[4] ?? 60);

const control = run(seed, -1, years);
const conceded = run(seed, grantYear, years);
const window = (rows: typeof control, from: number) => rows.filter((r) => r.year >= from && r.year <= from + 4);
const sum = (rows: typeof control, a: number, b: number) => rows.filter((r) => r.year >= a && r.year <= b).reduce((s, r) => s + r.tax, 0);

console.log(`seed ${seed}, ${years} years, concession granted at year ${grantYear + 1}`);
console.log('arm        year  rate at collection  rate after the year  tax collected');
for (const r of window(control, grantYear + 1)) {
  console.log(`control    ${r.year}   ${r.rateAtCollection.toFixed(4)}             ${r.rateAfterYear.toFixed(4)}              ${r.tax.toFixed(1)}`);
}
for (const r of window(conceded, grantYear + 1)) {
  console.log(`conceded   ${r.year}   ${r.rateAtCollection.toFixed(4)}             ${r.rateAfterYear.toFixed(4)}              ${r.tax.toFixed(1)}`);
}
console.log(`tax collected, five years before the grant (control):  ${sum(control, grantYear - 4, grantYear).toFixed(1)}`);
console.log(`tax collected, five years after the grant (control):   ${sum(control, grantYear + 1, grantYear + 5).toFixed(1)}`);
console.log(`tax collected, five years after the grant (conceded):  ${sum(conceded, grantYear + 1, grantYear + 5).toFixed(1)}`);
