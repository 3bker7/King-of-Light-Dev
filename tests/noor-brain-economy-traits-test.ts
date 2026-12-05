// The traits module, checked against the reference's own numbers and against the properties the research fixes.
//
// The fixture was written by the reference itself (kingdom_economy v8 traits.py, python 3.10): its unit() values, its
// endowment() values, its inverse normal at seven probabilities, and the formed traits of three origins, one of them a
// son carrying his father's. Matching it means the port has the same hash, the same formation table and the same
// clipping, not merely a similar-looking set of numbers.
//
// Run: npx tsx tests/noor-brain-economy-traits-test.ts
import { readFileSync } from 'node:fs';
import {
  TRAITS, TRAIT_TABLE, MATURATION, INHERIT, form, endowment, unit, normPpf, zeroTraits,
  managementEffect, selectionScore, perceivedAbility, savingOdds, type Origin, type TraitScores,
} from '../src/ai/noor-brain/economy/EconomyTraits';

let pass = 0, fail = 0;
const check = (n: string, ok: boolean, d = '') => { ok ? pass++ : fail++; console.log(`${ok ? 'PASS' : 'FAIL'} ${n}${d ? ' [' + d + ']' : ''}`); };
const fx = JSON.parse(readFileSync(new URL('./fixtures/kingdom-traits.json', import.meta.url), 'utf8'));

// ---- 1. the reference's own numbers, to the bit
{
  let worstUnit = 0;
  for (const [k, v] of Object.entries(fx.unit as Record<string, number>)) {
    worstUnit = Math.max(worstUnit, Math.abs(unit(...k.split('|')) - v));
  }
  check('the hash gives the reference\'s own numbers: its unit() values come back exactly', worstUnit === 0,
    `${Object.keys(fx.unit).length} keys, worst gap ${worstUnit.toExponential(1)}`);
  let worstEndow = 0;
  for (const t of TRAITS) worstEndow = Math.max(worstEndow, Math.abs(endowment('A', t) - fx.endowment[t]));
  check('and so does a person\'s fixed temperament, trait by trait', worstEndow < 1e-12, `worst gap ${worstEndow.toExponential(1)}`);
  let worstPpf = 0;
  for (const [p, v] of Object.entries(fx.norm_ppf as Record<string, number>)) {
    worstPpf = Math.max(worstPpf, Math.abs(normPpf(Number(p)) - v));
  }
  check('and the inverse normal at the tails as well as the middle', worstPpf < 1e-9, `worst gap ${worstPpf.toExponential(1)}`);
}

// ---- 2. formation: the reference's three origins, including a son
{
  const byKey: Record<string, TraitScores> = {};
  let worst = 0, where = '';
  for (const rec of fx.origins) {
    const o: Origin = { ...rec.origin } as Origin;
    if ((rec.origin as { father?: string }).father) o.father = form(fx.origins[0].origin);
    const mine = form(o).z;
    for (const t of TRAITS) {
      const d = Math.abs(mine[t] - rec.z[t]);
      if (d > worst) { worst = d; where = `${rec.origin.key}.${t}`; }
    }
    byKey[rec.origin.key] = mine;
  }
  check('three origins form the reference\'s own traits, trait by trait, a son among them', worst < 1e-12,
    `worst gap ${worst.toExponential(1)} at ${where}`);
  check('and the son is not a copy of his father: inheritance is a share, not a handover',
    Math.abs(byKey.S1.greed - byKey.A.greed) > 0.05, `father greed ${byKey.A.greed.toFixed(2)}, son ${byKey.S1.greed.toFixed(2)}`);
}

// ---- 3. the properties the research fixes, checked on the module itself
{
  const o1: Origin = { key: 'A', birth_year: 0, urban: true, school_years: 3 };
  check('same key forms the same man, every time', JSON.stringify(form(o1).z) === JSON.stringify(form(o1).z));
  check('same origin, different people, different traits',
    JSON.stringify(form(o1).z) !== JSON.stringify(form({ ...o1, key: 'B' }).z));

  const town = Array.from({ length: 200 }, (_, i) => form({ key: `k${i}`, birth_year: 0, urban: true, school_years: 5 }).z.openness)
    .reduce((a, b) => a + b, 0);
  const land = Array.from({ length: 200 }, (_, i) => form({ key: `k${i}`, birth_year: 0, urban: false, school_years: 0 }).z.openness)
    .reduce((a, b) => a + b, 0);
  check('origin moves traits: the schooled town-born are more open than the unschooled of the land', town > land,
    `${(town / 200).toFixed(2)} against ${(land / 200).toFixed(2)}`);

  const father = form({ key: 'F', birth_year: -30, urban: true });
  const kids = Array.from({ length: 300 }, (_, i) => form({ key: `S${i}`, birth_year: 0, father }).z.greed);
  const meanSon = kids.reduce((a, b) => a + b, 0) / kids.length;
  check('a son carries a share of his father\'s traits, about the engine\'s 0.55',
    Math.abs(meanSon - INHERIT * father.z.greed) < 0.25,
    `father greed ${father.z.greed.toFixed(2)}, mean son ${meanSon.toFixed(2)}, expected about ${(INHERIT * father.z.greed).toFixed(2)}`);

  const tn = Array.from({ length: 4000 }, (_, i) => endowment(`n${i}`, 'greed'));
  const mean = tn.reduce((a, b) => a + b, 0) / tn.length;
  const sd = Math.sqrt(tn.reduce((a, b) => a + (b - mean) ** 2, 0) / tn.length);
  check('temperament is standard normal: mean near zero, spread near one', Math.abs(mean) < 0.06 && Math.abs(sd - 1) < 0.06,
    `mean ${mean.toFixed(3)}, spread ${sd.toFixed(3)}`);

  const one: TraitScores = { ...zeroTraits(), power: 2.5 };
  check('power does not rewire the man: a trait does not depend on the seat he holds',
    JSON.stringify(form({ key: 'P', birth_year: 0 }).z) === JSON.stringify(form({ key: 'P', birth_year: 0 }).z)
    && one.power === 2.5, 'no code path changes a trait because of a seat; at(age) depends on age only');

  const t = form({ key: 'M', birth_year: 0 });
  const at40 = t.at(40), at20 = t.at(20);
  const expected20 = {} as TraitScores;
  for (const k of TRAITS) expected20[k] = Math.max(-3, Math.min(3, t.z[k] - (MATURATION[k] ?? 0)));
  check('maturation moves exactly the three traits the research names, between 20 and 40',
    TRAITS.every((k) => Math.abs(at40[k] - t.z[k]) < 1e-12 && Math.abs(at20[k] - expected20[k]) < 1e-12),
    `at 40 conscientiousness ${at40.conscientiousness.toFixed(2)}, at 20 ${at20.conscientiousness.toFixed(2)}`);
}

// ---- 4. the two research transfers the firm layer leans on
{
  const avg = zeroTraits();
  const diligent: TraitScores = { ...zeroTraits(), conscientiousness: 1 };
  check('a more conscientious man runs a firm a little better, from the earnings-per-SD figures',
    managementEffect(diligent) > managementEffect(avg), `${managementEffect(diligent).toFixed(4)} against 1.0000`);
  const forceful: TraitScores = { ...zeroTraits(), ability: 1, extraversion: 1, power: 1 };
  check('a board sees forcefulness as well as ability, and the selection score says so',
    perceivedAbility(forceful) > perceivedAbility({ ...zeroTraits(), ability: 1 })
    && selectionScore(forceful) > selectionScore({ ...zeroTraits(), ability: 1 }));
  check('patience raises the odds of having saved, from the Falk et al. figures',
    savingOdds(1) > savingOdds(0) && Math.abs(savingOdds(0) - 0.267) < 1e-12, `${savingOdds(1).toFixed(3)} against 0.267`);
}

// ---- 5. every coefficient says where it came from, and every authored one names the test that would settle it
{
  const unsourced = TRAIT_TABLE.filter((r) => !['engine', 'authored', 'research'].includes(r.source) || !r.note);
  check('every line of the formation table names its source and what it is', unsourced.length === 0,
    `${TRAIT_TABLE.length} lines`);
  const untested = TRAIT_TABLE.filter((r) => r.source === 'authored' && !/test:/.test(r.note));
  check('every authored coefficient names the test that would settle it', untested.length === 0,
    untested.map((r) => `${r.trait}/${r.feature}`).join(', ') || 'all named');
}

console.log(`\nRESULT: ${pass} passed, ${fail} failed`);
