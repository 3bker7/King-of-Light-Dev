// Politics changing the terms people decide under, and the four things the design says it must show.
//
// Run: npx tsx tests/noor-brain-politics-feedback-test.ts
import { Economy } from '../src/ai/noor-brain/economy/Economy';
import { POLITICS, newPoliticsState, politicsYear, type PoliticsYear, type PoliticalEvent, remember } from '../src/ai/noor-brain/economy/EconomyPolitics';
import { investmentTermsOf, configUnderTerms, reachOfAGrievance, recordSeizure, propertyScarOf, SCAR } from '../src/ai/noor-brain/economy/EconomyPoliticsFeedback';
import { PRE_INDUSTRIAL_ECONOMY } from '../src/ai/noor-brain/economy/EconomyDemography';

let pass = 0, fail = 0;
const check = (name: string, ok: boolean, detail = '') => { ok ? pass++ : fail++; console.log(`${ok ? 'PASS' : 'FAIL'}  ${name}${detail ? ' [' + detail + ']' : ''}`); };
const med = (xs: number[]): number => { const s = [...xs].sort((a, b) => a - b); return s.length ? s[Math.floor(s.length / 2)] : NaN; };
const yr = (over: Partial<PoliticsYear> = {}): PoliticsYear => ({
  year: 100, people: 100, opinion: 0.5, legitimacy: 0.55, elite: 0.60, elitePower: 0.3, challenge: false,
  currents: { landed: 0.5, townsmen: 0.1, landless: 0.4, hungry: 0.1 }, channel: 'none', hunger: 0, price: 1, ...over,
});

// ── 1. the terms move with standing, and never below a hesitation ─────────────────────────────────────────────
{
  const good = investmentTermsOf(yr({ legitimacy: 0.9, elite: 0.9 }), []);
  const bad = investmentTermsOf(yr({ legitimacy: 0.2, elite: 0.2 }), []);
  check('a distrusted crown makes founding dearer', bad.entryCostScale > good.entryCostScale, `${good.entryCostScale.toFixed(2)} vs ${bad.entryCostScale.toFixed(2)}`);
  check('a distrusted crown pulls investment back', bad.reinvestScale < good.reinvestScale, `${good.reinvestScale.toFixed(2)} vs ${bad.reinvestScale.toFixed(2)}`);
  check('households keep back less under a crown they do not accept', bad.saveScale < good.saveScale, `${good.saveScale.toFixed(2)} vs ${bad.saveScale.toFixed(2)}`);
  check('the pull to leave rises with distrust', bad.flightPull > good.flightPull, `${good.flightPull.toFixed(2)} vs ${bad.flightPull.toFixed(2)}`);
}

// ── 2. popular support and elite support are not the same thing ────────────────────────────────────────────────
{
  const popular = investmentTermsOf(yr({ legitimacy: 0.9, elite: 0.25 }), []);
  const eliteBacked = investmentTermsOf(yr({ legitimacy: 0.25, elite: 0.9 }), []);
  check('popular support and elite support give different terms', Math.abs(popular.reinvestScale - eliteBacked.reinvestScale) > 0.1,
    `reinvest ${popular.reinvestScale.toFixed(2)} vs ${eliteBacked.reinvestScale.toFixed(2)}`);
  check('and they differ in the direction the design says: the powerful invest, the people save',
    eliteBacked.reinvestScale > popular.reinvestScale && popular.saveScale > eliteBacked.saveScale,
    `save ${popular.saveScale.toFixed(2)} vs ${eliteBacked.saveScale.toFixed(2)}`);
}

// ── 3. the rewritten test: a seizure leaves a permanent condition, and the grudge itself fades ─────────────────
{
  const record = recordSeizure([], 200, 1);
  const at = (y: number) => remember(record, y, 'property');
  check('the grudge itself fades, and that is right', at(300) < 0.12 && at(600) < 1e-3, `year 300 ${at(300).toFixed(3)}, year 600 ${at(600).toExponential(1)}`);
  check('the scar does not fade', propertyScarOf(record) === 1 && propertyScarOf(record) === 1, `scar ${propertyScarOf(record)}`);
  const clean = investmentTermsOf(yr({ year: 600 }), []);
  const scarred = investmentTermsOf(yr({ year: 600 }), record);
  check('four hundred years later the terms are still different', Math.abs(scarred.entryCostScale - clean.entryCostScale) > 0.3,
    `founding x${clean.entryCostScale.toFixed(2)} clean against x${scarred.entryCostScale.toFixed(2)} scarred`);
  check('and the scarred household keeps less of what it earns', scarred.saveScale < clean.saveScale,
    `x${clean.saveScale.toFixed(2)} against x${scarred.saveScale.toFixed(2)}`);
  check('the scar is capped, so more seizures stop mattering', propertyScarOf(recordSeizure(recordSeizure(record, 300), 400)) === SCAR.cap,
    `scar ${propertyScarOf(recordSeizure(recordSeizure(record, 300), 400))} at the cap ${SCAR.cap}`);
}

// ── 4. wired into a run: the same twelve seeds with politics on and off ────────────────────────────────────────
interface Row { pop: number; poorMean: number; firms: number; treasury: number; legitimacy: number; challenges: number }
function run(seed: number, politics: boolean, seizeAt = 0, years = 60): Row {
  const cfg: any = { seed, ...PRE_INDUSTRIAL_ECONOMY };
  const eco: any = new Economy(cfg, undefined, undefined, { kings: false, emergence: false } as any);
  let state = newPoliticsState(); let poorSum = 0; let challenges = 0; let last: any = null;
  for (let y = 1; y <= years; y++) {
    eco.advance(1);
    const h = eco.fullHistory(); last = h[h.length - 1]; poorSum += last.share_poor ?? 0;
    if (politics) {
      const r = politicsYear(eco, state);
      state = r.state; if (r.year.challenge) challenges++;
      if (seizeAt && y === seizeAt) state = { ...state, record: recordSeizure(state.record, y, 1) };
      eco.k.cfg = configUnderTerms(eco.k.cfg, investmentTermsOf(r.year, state.record));
    }
  }
  return { pop: eco.population, poorMean: poorSum / years, firms: last.firms, treasury: last.treasury, legitimacy: state.legitimacy, challenges };
}
const seeds = [1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11, 12];
const off = seeds.map((s) => run(s, false));
const on = seeds.map((s) => run(s, true));
console.log(`\n60 years, 12 seeds, pre-industrial band`);
console.log(`  politics off: population ${med(off.map((r) => r.pop)).toFixed(0)} | poor mean ${(med(off.map((r) => r.poorMean)) * 100).toFixed(1)}% | firms ${med(off.map((r) => r.firms)).toFixed(0)} | treasury ${med(off.map((r) => r.treasury)).toFixed(0)}`);
console.log(`  politics on:  population ${med(on.map((r) => r.pop)).toFixed(0)} | poor mean ${(med(on.map((r) => r.poorMean)) * 100).toFixed(1)}% | firms ${med(on.map((r) => r.firms)).toFixed(0)} | treasury ${med(on.map((r) => r.treasury)).toFixed(0)}`);
console.log(`  legitimacy at year 60 ${med(on.map((r) => r.legitimacy)).toFixed(2)} | challenge years ${med(on.map((r) => r.challenges)).toFixed(0)}`);
console.log(`  population per seed, off: ${off.map((r) => r.pop).join(' ')}`);
console.log(`  population per seed, on:  ${on.map((r) => r.pop).join(' ')}`);
check('politics changes the run, not only the reading', on.some((r, i) => r.pop !== off[i]!.pop), 'at least one seed moves');
const seized = seeds.map((s) => run(s, true, 20));
console.log(`  with a seizure in year 20: population ${med(seized.map((r) => r.pop)).toFixed(0)} | poor mean ${(med(seized.map((r) => r.poorMean)) * 100).toFixed(1)}% | firms ${med(seized.map((r) => r.firms)).toFixed(0)} | treasury ${med(seized.map((r) => r.treasury)).toFixed(0)}`);
console.log(`  population per seed, seizure: ${seized.map((r) => r.pop).join(' ')}`);
const scarredTerms = investmentTermsOf(yr({ year: 60 }), recordSeizure([], 20, 1));
const cleanTerms = investmentTermsOf(yr({ year: 60 }), []);
console.log(`  at year 60 the seizure still costs: founding x${scarredTerms.entryCostScale.toFixed(2)} against x${cleanTerms.entryCostScale.toFixed(2)}, keeping x${scarredTerms.saveScale.toFixed(2)} against x${cleanTerms.saveScale.toFixed(2)}`);
check('a seizure in year 20 changes the run by year 60', seized.some((r, i) => r.pop !== on[i]!.pop), 'at least one seed moves');
console.log(`\nPOLITICS FEEDBACK: ${pass} passed, ${fail} failed`);
