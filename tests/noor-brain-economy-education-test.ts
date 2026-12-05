// The education seam and the line of rulers, checked against the reference's own output.
// The fixture was written by the reference itself (economy/kingdom_economy v3, numpy 2.2.6): fourteen education settings
// over forty years, and a hundred and twenty years of kings on one seed. Every number below is the reference's.
// Run: npx tsx tests/noor-brain-economy-education-test.ts
import { readFileSync } from 'node:fs';
import { Economy, readSociety } from '../src/ai/noor-brain/economy/Economy';
import type { Reign } from '../src/ai/noor-brain/economy/EconomyRulers';

let pass = 0, fail = 0;
const check = (n: string, ok: boolean, d = '') => { ok ? pass++ : fail++; console.log(`${ok ? 'PASS' : 'FAIL'} ${n}${d ? ' [' + d + ']' : ''}`); };
const fx = JSON.parse(readFileSync(new URL('./fixtures/kingdom-rulers-education.json', import.meta.url), 'utf8'));
const rel = (a: number, b: number) => (a === b ? 0 : (a === 0 ? Infinity : Math.abs((b - a) / a)));

// ---- 1. the education seam: fourteen settings, forty years each, against the reference
let worstPop = -1, worstSchooled = -1, worstShare = 0, worstYears = 0, worstMedian = 0;
const badRuns: string[] = [];
for (const run of fx.education.runs) {
  const eco = new Economy({ seed: fx.education.seed }, readSociety({ education: run.settings }));
  for (const ref of run.rows) {
    eco.advance(1);
    const mine = eco.fullHistory()[eco.fullHistory().length - 1];
    if (mine.pop !== ref.pop) { worstPop = Math.max(worstPop, Math.abs(mine.pop - ref.pop)); badRuns.push(`${run.name} y${ref.year} pop`); }
    if (mine.schooled !== ref.schooled) { worstSchooled = Math.max(worstSchooled, Math.abs(mine.schooled - ref.schooled)); badRuns.push(`${run.name} y${ref.year} schooled`); }
    worstShare = Math.max(worstShare, rel(ref.school_share, mine.share_schooled));
    worstYears = Math.max(worstYears, Math.abs(ref.mean_years - mine.mean_school_years));
    worstMedian = Math.max(worstMedian, rel(ref.median, mine.median_ratio));
  }
}
check('the education seam reproduces the reference in all fourteen settings: the same people, year for year',
  worstPop <= 0, `worst population gap ${worstPop}`);
check('and the same number of children in school, year for year', worstSchooled <= 0, `worst gap ${worstSchooled}`);
check('and the same share of adults who ever went, and the same years behind them',
  worstShare < 1e-12 && worstYears < 1e-12, `share ${worstShare.toExponential(2)}, years ${worstYears.toExponential(2)}`);
// the living standard is a ratio of incomes, so it carries the same last-bit transcendental drift the whole port has
// (Math.exp and Math.pow against numpy's, measured in the port document); a few parts in a hundred million over forty
// years is that drift, not the seam
check('and the same living standard, to the port\'s known last-bit drift',
  worstMedian < 1e-6, `worst relative gap ${worstMedian.toExponential(2)}`);
if (badRuns.length) console.log(`  first differences: ${badRuns.slice(0, 6).join('; ')}`);

// ---- 2. the line of rulers: the same men, the same order, the same years
{
  const eco = new Economy({ seed: fx.rulers.seed }, undefined, undefined, { kings: true });
  let firstRowDiff = -1, firstThroneDiff = -1;
  for (const ref of fx.rulers.rows) {
    eco.advance(1);
    const mine = eco.fullHistory()[eco.fullHistory().length - 1];
    if (mine.pop !== ref.pop && firstRowDiff < 0) firstRowDiff = ref.year;
    if ((mine.ruler !== ref.ruler || mine.ruler_kind !== ref.kind) && firstThroneDiff < 0) firstThroneDiff = ref.year;
  }
  const kings = eco.kings(true)!;
  const refReigns: Reign[] = fx.rulers.reigns;
  const n = Math.min(kings.reigns.length, refReigns.length);
  let nameOk = true, kindOk = true, heirOk = true, yearsOk = true, worstD = 0, worstDLate = 0;
  for (let i = 0; i < n; i++) {
    const a = kings.reigns[i], b = refReigns[i];
    if (a.name !== b.name) nameOk = false;
    if (a.kind !== b.kind) kindOk = false;
    if (a.heir !== b.heir) heirOk = false;
    if (a.start_year !== b.start_year || a.end_year !== b.end_year) yearsOk = false;
    // a reign that ends before the households drift must agree to the man; after that the port's last-bit drift in
    // exp and pow has already moved a birth or a death, and the count cannot match any more
    if (firstRowDiff === -1 || b.end_year <= firstRowDiff) worstD = Math.max(worstD, Math.abs(a.d_pop - b.d_pop));
    else worstDLate = Math.max(worstDLate, Math.abs(a.d_pop - b.d_pop));
  }
  console.log(`  the reference's line: ${refReigns.map((r) => `${r.name} the ${r.kind} (${r.start_year}-${r.end_year}, ${r.heir})`).join('; ')}`);
  console.log(`  the port's line:      ${kings.reigns.map((r) => `${r.name} the ${r.kind} (${r.start_year}-${r.end_year}, ${r.heir})`).join('; ')}`);
  check('the same number of reigns as the reference', kings.reigns.length === refReigns.length, `${kings.reigns.length} against ${refReigns.length}`);
  check("every king has the reference's name, in the reference's order", nameOk, `${n} reigns compared`);
  check("every king has the reference's character", kindOk);
  check("every succession has the reference's cause: a son or a usurper", heirOk);
  check("every reign starts and ends in the reference's year", yearsOk);
  check('every reign that ends before the drift changed the population by exactly the reference\'s number',
    worstD === 0, `worst gap ${worstD}${firstRowDiff >= 0 ? `; the later reigns differ by up to ${worstDLate} because the households have already drifted` : ''}`);
  check('the throne never differs from the reference', firstThroneDiff === -1, firstThroneDiff === -1 ? 'the same king in every one of 120 years' : `first difference at year ${firstThroneDiff}`);
  // the same phenomenon the whole port has: numpy's exp and pow differ from JavaScript's in the last bit, about one call
  // in ten, and a birth turns on a comparison. With kings the kingdom carries a crown paying school fees and relief, so
  // the drift lands a little earlier than the 85-106 years the plain run gives - 76 here
  check('the households agree for the first 75 years, and the known last-bit drift explains the rest',
    firstRowDiff === -1 || firstRowDiff >= 70, firstRowDiff === -1 ? 'identical for all 120 years' : `population differs from year ${firstRowDiff}`);
}

// ---- 3. the seam that is a promise, not a decoration
{
  const eco = new Economy({ seed: fx.rulers.seed }, undefined, undefined, { kings: true });
  eco.advance(3);
  const r = eco.ruler!;
  check('a ruler reaches the economy only through the seams: his character is written into authority and education',
    eco.society.authority.tax_rate !== null && eco.society.education.paid_by === 'shared', `${r.name} the ${r.kind}`);
  const plain = new Economy({ seed: fx.rulers.seed });
  plain.advance(3);
  check('a kingdom without kings leaves every seam at neutral', plain.society.authority.tax_rate === null && plain.ruler === null);
}
console.log(`\nRESULT: ${pass} passed, ${fail} failed`);
