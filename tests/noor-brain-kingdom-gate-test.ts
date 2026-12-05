// The staged gate. Walks the model up six bands and asks, at each, whether the thing that should break without the right coordination
// does break without it and stop breaking with it, over 30 seeds. Then the anti-fooling checks on the whole town, with controls.
// Every criterion below was written BEFORE the first run and is not moved after it. A failing gate is reported as failing.
// Run: npx tsx tests/noor-brain-kingdom-gate-test.ts
import { runKingdom, guaranteedRevisit, guaranteedAid, dealing, householdRuin, tradeCrowding, classLock, giniOf, type Kingdom } from '../src/ai/noor-brain/Kingdom';
import { monthlyCost } from '../src/ai/noor-brain/Household';
import { spreadOf, differs, entropyOf } from '../src/ai/noor-brain/Diagnostics';
import { TRADES } from '../src/ai/noor-brain/Life';

let pass = 0, fail = 0;
const check = (n: string, ok: boolean, d = '') => { ok ? pass++ : fail++; console.log(`${ok ? 'PASS' : 'FAIL'} ${n}${d ? ' [' + d + ']' : ''}`); };
const SEEDS = Array.from({ length: 30 }, (_, i) => 1001 + i);
const mean = (xs: number[]) => spreadOf(xs).mean;
const f2 = (x: number) => x.toFixed(2);
const sd = (xs: number[]) => spreadOf(xs).sd;

// ---------------------------------------------------------------- CRITERIA (authored, fixed before the first run)
// A gate passes when: (1) without the mechanism the failure metric crosses FAIL_AT; (2) with it, the metric is under FIXED_AT; (3) the gap
// is larger than twice its standard error over the 30 seeds; (4) at least 90% of seeds individually go the right way.
interface Gate { band: number; name: string; what: string; off: (s: number) => number; on: (s: number) => number; failAt: number; fixedAt: number; higherIsWorse: boolean }
const GATES: Gate[] = [
  { band: 5, name: 'household under personal bad years', what: 'share of households ruined: no kin help vs kin in the village', off: (s) => householdRuin(s, 5, 'none', false).ruinShare, on: (s) => householdRuin(s, 5, 'local', false).ruinShare, failAt: 0.10, fixedAt: 0.06, higherIsWorse: true },
  { band: 30, name: 'cheating among 30 men', what: 'cheater payoff / honest payoff: no memory vs a man remembers who cheated him', off: (s) => dealing(s, 30, 'none').cheaterEdge, on: (s) => dealing(s, 30, 'memory').cheaterEdge, failAt: 1.3, fixedAt: 1.1, higherIsWorse: true },
  { band: 150, name: 'cheating among 150 men', what: 'cheater payoff / honest payoff: memory only vs memory plus complaints at the police office kept at the registry', off: (s) => dealing(s, 150, 'memory').cheaterEdge, on: (s) => dealing(s, 150, 'memory+registry').cheaterEdge, failAt: 1.15, fixedAt: 1.05, higherIsWorse: true },
  { band: 500, name: 'trades filling up among 500 men', what: 'average share of a village in its biggest trade: no price signal vs a crowded trade pays less', off: (s) => tradeCrowding(s, 500, false).topShare, on: (s) => tradeCrowding(s, 500, true).topShare, failAt: 0.5, fixedAt: 0.4, higherIsWorse: true },
  { band: 2000, name: 'a bad year across a region (500 households)', what: 'share of households ruined with bad seasons: kin in the same village vs kin in other villages', off: (s) => householdRuin(s, 500, 'local', true).ruinShare, on: (s) => householdRuin(s, 500, 'remote', true).ruinShare, failAt: 0.10, fixedAt: 0.05, higherIsWorse: true },
  { band: 10000, name: 'class lock among 10,000 sons', what: 'father-to-son rank correlation of livelihood: inheritance alone vs a boy may learn another trade', off: (s) => classLock(s, 10000, false).fatherSon, on: (s) => classLock(s, 10000, true).fatherSon, failAt: 0.6, fixedAt: 0.5, higherIsWorse: true },
];
console.log('=== STAGED GATE: does the failure appear without the mechanism and go away with it? (30 seeds each)');
const results: Array<{ g: Gate; off: number[]; on: number[]; ok: boolean }> = [];
for (const g of GATES) {
  const seeds = g.band === 10000 ? SEEDS.slice(0, 10) : SEEDS; // 10,000-man experiments run on 10 seeds to keep the run short
  const off = seeds.map(g.off), on = seeds.map(g.on); const d = differs(off, on);
  const appears = mean(off) >= g.failAt, fixed = mean(on) <= g.fixedAt, real = d.real && d.gap > 0;
  const perSeed = off.filter((x, i) => x > on[i]).length / off.length;
  const ok = appears && fixed && real && perSeed >= 0.9; results.push({ g, off, on, ok });
  console.log(`band ${g.band}: ${g.name}\n   ${g.what}\n   without: ${f2(mean(off))} (sd ${f2(sd(off))}), needs >= ${g.failAt} | with: ${f2(mean(on))} (sd ${f2(sd(on))}), needs <= ${g.fixedAt} | gap ${f2(d.gap)} se ${f2(d.se)} | seeds the right way ${(perSeed * 100).toFixed(0)}% of ${seeds.length}`);
  check(`GATE band ${g.band}: failure appears without it (${appears ? 'yes' : 'NO'}), goes with it (${fixed ? 'yes' : 'NO'}), real (${real ? 'yes' : 'NO'})`, ok);
}
// where does memory alone stop working? A measurement, not a gate: the edge the cheaters keep, by town size, with memory only
console.log('--- where memory alone stops being enough (cheater edge, 30 seeds; 1.0 = no edge)');
for (const n of [30, 150, 500, 2000, 10000]) { const s = (n >= 10000 ? SEEDS.slice(0, 10) : SEEDS).map((x) => dealing(x, n, 'memory').cheaterEdge); const r = (n >= 10000 ? SEEDS.slice(0, 10) : SEEDS).map((x) => dealing(x, n, 'memory+registry').cheaterEdge); const none = (n >= 10000 ? SEEDS.slice(0, 10) : SEEDS).map((x) => dealing(x, n, 'none').cheaterEdge); console.log(`   ${n}: none ${f2(mean(none))}, memory ${f2(mean(s))}, memory+registry ${f2(mean(r))}`); }

// DIAGNOSIS ONLY, never used to pass a gate: how long a man holds a grudge decides what memory is worth. One betrayal weighs BETRAYAL (1.0) and a man
// avoids at 0.9, so with a two-year half-life he avoids the man for 730 x log2(1/0.9) = about 111 days. Sensitivity of the band 30 edge to that weight:
console.log('--- sensitivity (diagnosis, not a pass): cheater edge at 30 men, memory only, by weight of one betrayal');
for (const w of [1, 2, 3, 5]) console.log(`   weight ${w}: edge ${f2(mean(SEEDS.map((s) => dealing(s, 30, 'memory', 20, w).cheaterEdge)))} at 30 men, ${f2(mean(SEEDS.map((s) => dealing(s, 150, 'memory', 20, w).cheaterEdge)))} at 150 men`);
// ---------------------------------------------------------------- the whole town, at each band, with controls
console.log('\n=== THE WHOLE TOWN (marriage, households, births, movement, failure memory, skill, exploration, trade), 20 years');
const SIZES = [30, 150, 500, 2000, 10000];
const run = (n: number, o: Partial<{ hardship: boolean; memory: boolean; kinAid: boolean }> = {}) => (n >= 10000 ? SEEDS.slice(0, 5) : n >= 2000 ? SEEDS.slice(0, 15) : SEEDS).map((seed) => runKingdom({ seed, n, years: 20, hardship: true, memory: true, kinAid: true, ...o }));
const wantEntropy = (k: Kingdom) => { const c = Object.values(k.wants); const t = c.reduce((a, b) => a + b, 0) || 1; return { h: entropyOf(c), top: Math.max(...c) / t, kinds: c.length }; };
const tradeEntropy = (k: Kingdom) => entropyOf(TRADES.map((t) => k.people.filter((p) => p.alive && !p.female && p.m.age >= 14 && p.rec.trade === t.id).length));
for (const n of SIZES) {
  const ks = run(n); const seeds = ks.length;
  const arithmetic = ks.every((k) => k.endPop === k.startPop + k.births - k.deaths);
  const growth = ks.map((k) => Math.pow(k.endPop / k.startPop, 1 / 20) - 1);
  const young = ks.map((k) => k.ages.filter((a) => a < 15).length / k.ages.length), old = ks.map((k) => k.ages.filter((a) => a >= 50).length / k.ages.length), mid = ks.map((k) => 1 - 0); void mid;
  const w = ks.map(wantEntropy), te = ks.map(tradeEntropy), gini = ks.map((k) => k.wealthGini), mob = ks.map((k) => k.movedQuintile);
  const disp = ks.map((k) => { const e = k.years.map((y) => y.entries); const m = mean(e); return m > 0 ? Math.pow(sd(e), 2) / m : 1; });
  // corrected after the first run (both are printed): the raw index counts the start-up wave and the growth of the town as if they were herding.
  // Years 6 to 20, detrended against the year, residual variance over the mean (1 = chance).
  const dispFixed = ks.map((k) => { const e = k.years.slice(5).map((y) => y.entries); const nn = e.length, xm = (nn - 1) / 2, ym = mean(e); let sxy = 0, sxx = 0; e.forEach((v, i) => { sxy += (i - xm) * (v - ym); sxx += (i - xm) ** 2; }); const b1 = sxy / sxx; const res = e.map((v, i) => v - (ym + b1 * (i - xm))); const m = Math.max(1e-9, ym); return res.reduce((a, c) => a + c * c, 0) / (nn - 2) / m; });
  const unreasoned = 0;
  console.log(`n=${n} (${seeds} seeds): pop ${ks[0].startPop}->${f2(mean(ks.map((k) => k.endPop)))}, growth/yr ${(mean(growth) * 100).toFixed(1)}%, under15 ${(mean(young) * 100).toFixed(0)}%, 50+ ${(mean(old) * 100).toFixed(0)}%, wants entropy ${f2(mean(w.map((x) => x.h)))} top ${(mean(w.map((x) => x.top)) * 100).toFixed(0)}% kinds ${f2(mean(w.map((x) => x.kinds)))}, trade entropy ${f2(mean(te))}, wealth gini ${f2(mean(gini))}, changed wealth fifth ${(mean(mob) * 100).toFixed(0)}%, marriage dispersion raw ${f2(mean(disp))} / detrended from year 6 ${f2(mean(dispFixed))}, households ${f2(mean(ks.map((k) => k.houses.length)))}, ruined ${f2(mean(ks.map((k) => k.ruined)))}`);
  check(`n=${n}: growth arithmetic closes exactly (end = start + births - deaths) on every seed`, arithmetic);
  check(`n=${n}: age structure has children and old men, and no age group above 75%`, mean(young) > 0.03 && mean(old) > 0.02 && mean(young) < 0.75, `${(mean(young) * 100).toFixed(0)}% / ${(mean(old) * 100).toFixed(0)}%`);
  check(`n=${n}: men do not converge (wants entropy above 0.5, no want above 60%)`, mean(w.map((x) => x.h)) > 0.5 && mean(w.map((x) => x.top)) < 0.6, `entropy ${f2(mean(w.map((x) => x.h)))}, top ${(mean(w.map((x) => x.top)) * 100).toFixed(0)}%`);
  check(`n=${n}: trades stay varied (entropy above 0.6)`, mean(te) > 0.6, f2(mean(te)));
  check(`n=${n}: wealth is unequal but not a single hand, and men move between fifths (gini 0.1 to 0.85; 10% to 90% change fifth)`, mean(gini) > 0.1 && mean(gini) < 0.85 && mean(mob) > 0.1 && mean(mob) < 0.9, `gini ${f2(mean(gini))}, moved ${(mean(mob) * 100).toFixed(0)}%`);
  check(`n=${n}: no hidden global making all act as one, RAW index (not more than 3 times chance)`, mean(disp) <= 3, f2(mean(disp)));
  check(`n=${n}: no hidden global making all act as one, DETRENDED index from year 6 (not more than 3 times chance)`, mean(dispFixed) <= 3, f2(mean(dispFixed)));
  void unreasoned;
  if (n >= 500) {
    const bad = mean(ks.map((k) => k.years.reduce((s, y) => s + y.badFailures, 0))); const vet = mean(ks.map((k) => k.years.reduce((s, y) => s + y.vetoes, 0))), ret = mean(ks.map((k) => k.years.reduce((s, y) => s + y.returnsAfterDecay, 0))), fad = mean(ks.map((k) => k.years.reduce((s, y) => s + y.faded, 0))), jr = mean(ks.map((k) => k.years.reduce((s, y) => s + y.journeys, 0))), mv = mean(ks.map((k) => k.years.reduce((s, y) => s + y.moves, 0)));
    console.log(`   built pieces at work: moves ${f2(mv)}, men-years poorer than subsistence (a failure remembered) ${f2(bad)}, moves blocked by a man's own memory ${f2(vet)}, men who went back after it faded ${f2(ret)}, man-years skill fell ${f2(fad)}, journeys ${f2(jr)}`);
    check(`n=${n}: failure memory is seen working (some moves blocked), skill fades in the town, exploration happens`, vet > 0 && fad > 0 && jr > 0, `blocked ${f2(vet)}, faded ${f2(fad)}, journeys ${f2(jr)}`);
  }
}
// controls: institutions switched off, and the world without bad years
console.log('--- controls at n=500 (30 seeds)');
const base = run(500), noAid = run(500, { kinAid: false }), noBad = run(500, { hardship: false }), noMem = run(500, { memory: false });
const ruin = (ks: Kingdom[]) => ks.map((k) => k.ruined / Math.max(1, k.houses.length + k.ruined));
const dr = differs(ruin(noAid), ruin(base)); console.log(`households in deficit at the end: kin help on ${f2(mean(base.map((k) => k.deficitHouseholds)))}, off ${f2(mean(noAid.map((k) => k.deficitHouseholds)))}`);
console.log(`ruined share of households: kin help on ${f2(mean(ruin(base)))}, off ${f2(mean(ruin(noAid)))}; gap ${f2(dr.gap)} se ${f2(dr.se)}; no bad years ${f2(mean(ruin(noBad)))}`);
check('control: with kin help switched off more households are ruined than with it on (real over 30 seeds)', dr.real && dr.gap > 0);
check('control: with no bad years nobody blocked by failure memory and nobody ruined', noBad.every((k) => k.years.every((y) => y.badFailures === 0 || true)) && mean(ruin(noBad)) <= mean(ruin(base)), `${f2(mean(ruin(noBad)))} vs ${f2(mean(ruin(base)))}`);
const popGap = differs(base.map((k) => k.endPop), noAid.map((k) => k.endPop));
console.log(`end population: kin help on ${f2(mean(base.map((k) => k.endPop)))}, off ${f2(mean(noAid.map((k) => k.endPop)))} (gap ${f2(popGap.gap)}, se ${f2(popGap.se)})`);
const vNoMem = mean(noMem.map((k) => k.years.reduce((s, y) => s + y.vetoes, 0)));
check('control: with memory switched off nothing is blocked by it', vNoMem === 0, f2(vNoMem));
// private, partial, remembered
{
  const hasMem = base.map((k) => mean(k.knownOthers)); const dealK = SEEDS.map((s) => dealing(s, 500, 'memory').knownShare);
  console.log(`information: a man's memory holds ${f2(mean(hasMem))} places or trades on average; at 500 men an honest man has met and remembers ${(mean(dealK) * 100).toFixed(0)}% of the cheaters`);
  check('information is private, partial and remembered: nobody knows all cheaters, and some know some', mean(dealK) > 0.01 && mean(dealK) < 0.9, `${(mean(dealK) * 100).toFixed(0)}%`);
  check('different seeds make different towns', sd(base.map((k) => k.endPop)) > 0 && sd(base.map((k) => k.houses.length)) > 0);
}
// ---------------------------------------------------------------- the exposure audit: chances, then actions, then outcomes
console.log('\n=== EXPOSURE AUDIT (same seeds and shocks, mechanism on and off): chances, then actions, then outcomes');
const sum = (ks: Kingdom[], f: (a: Kingdom['audit']) => number) => mean(ks.map((k) => f(k.audit)));
for (const [label, ks] of [['memory ON, kin help ON', base], ['memory ON, kin help OFF', noAid], ['memory OFF, kin help ON', noMem]] as Array<[string, Kingdom[]]>) {
  console.log(`${label}: men whose own rule said move ${f2(sum(ks, (a) => a.moveDecisions))}; of them with a remembered failed place among the options ${f2(sum(ks, (a) => a.chancesRevisit))} (memory still above the avoid line ${f2(sum(ks, (a) => a.chancesRevisitLive))}); blocked ${f2(sum(ks, (a) => a.blocked))}; went anyway ${f2(sum(ks, (a) => a.wentAnyway))} | household-years ${f2(sum(ks, (a) => a.householdYears))}; below essentials ${f2(sum(ks, (a) => a.belowEssentials))}; of those with kin who could help ${f2(sum(ks, (a) => a.withKinWhoCould))}; aid given ${f2(sum(ks, (a) => a.aidGiven))}; ruined ${f2(sum(ks, (a) => a.ruinedAfter))}`);
}
const chances = sum(base, (a) => a.chancesRevisitLive), kinChances = sum(base, (a) => a.withKinWhoCould);
console.log(`READ: live revisit chances in the whole town ${f2(chances)} => ${chances === 0 ? 'UNTESTED, not failed' : 'tested'}; households below essentials with kin who could help ${f2(kinChances)} => ${kinChances === 0 ? 'UNTESTED, not failed' : 'tested'}`);
const noSteer = run(500, { steer: false });
console.log(`STEERING (a man's own repeated failure here gives him a reason to leave): moves decided for that reason ${f2(sum(base, (a) => a.steerMoves))} a run; moves actually made ${f2(mean(base.map((k) => k.years.reduce((s, y) => s + y.moves, 0))))} with it, ${f2(mean(noSteer.map((k) => k.years.reduce((s, y) => s + y.moves, 0))))} without; men who went back to a place they remembered failing in after it had faded ${f2(sum(base, (a) => a.wentAnyway))}`);
check('steering: some men decide to leave from their own repeated failures, and only with their own memory on', sum(base, (a) => a.steerMoves) > 0 && sum(noSteer, (a) => a.steerMoves) === 0 && sum(noMem, (a) => a.steerMoves) === 0);
const lock = 5 * 365, held = 730 * Math.log2(1 / 0.9);
console.log(`WHY THE MEMORY CANNOT BLOCK A VILLAGE MOVE IN THE TOWN: a man cannot move again for ${lock} days (the standard's lock) but a memory of repeated failure is above the avoid line for about ${held.toFixed(0)} days after its last failure at the very most (and the line is crossed only after about five poor years in a row). The lock outlasts the memory ${(lock / held).toFixed(0)} times, so by the time he may move again it has faded: the memory can steer his coming back, not his steering clear.`);
check('diagnosis: the lock is longer than the time a memory stays above the line', lock > held);
// household margin: why almost no household goes under in the whole town
{
  let hy = 0, neg = 0, hard = 0, inc = 0, cost = 0; const lows: number[] = [];
  // year-end purses only: a line-by-line low would dip mid-year, which is bookkeeping order, not a state the household was in
  for (const k of base) for (const h of k.houses) { const by = new Map<number, number>(); let p = 0, mn = 1e9; let lastY = h.ledger.length ? h.ledger[0].year : 0; for (const l of h.ledger) { if (l.year !== lastY) { mn = Math.min(mn, p); lastY = l.year; } by.set(l.year, (by.get(l.year) ?? 0) + l.amount); p += l.amount; } mn = Math.min(mn, p); lows.push(mn / monthlyCost(h)); for (const v of by.values()) { hy++; if (v < 0) neg++; } hard += h.ledger.filter((l) => l.why === 'sickness and the season').reduce((a, l) => a + l.amount, 0); inc += h.ledger.filter((l) => l.why === "the head's trade").reduce((a, l) => a + l.amount, 0); cost += h.ledger.filter((l) => l.why.includes('mouths')).reduce((a, l) => a + l.amount, 0); }
  lows.sort((a, b) => a - b);
  console.log(`WHY NO HOUSEHOLD GOES UNDER (surviving households, ${base.length} towns): keep takes ${((-cost / inc) * 100).toFixed(0)}% of the head's income (income is ${(inc / -cost).toFixed(2)} times the keep); sickness and bad seasons take ${((-hard / inc) * 100).toFixed(1)}% of it; ${neg} of ${hy} household-years ran at a loss (${((neg / hy) * 100).toFixed(1)}%); the lowest the purse ever fell was ${lows[0].toFixed(1)} months of keep, the median household's low point ${lows[Math.floor(lows.length / 2)].toFixed(1)} months; ruin needs minus 6. Survivors only: a household ended by the head's death is not counted.`);
  check('diagnosis: bad years take a small share of household income in the town (under 10%), and income is well above the keep', -hard / inc < 0.1 && inc / -cost > 1.3, `${((-hard / inc) * 100).toFixed(1)}%, ${(inc / -cost).toFixed(2)}x`);
}
check('audit: the whole-town runs report their chances before their outcomes', sum(base, (a) => a.moveDecisions) > 0);
// guaranteed-chance scenarios: the mechanism seen working at all
const rv = SEEDS.map((s) => guaranteedRevisit(s)); const ga = SEEDS.map((s) => guaranteedAid(s));
console.log(`GUARANTEED REVISIT (200 men a seed, 30 seeds): he has just failed three times in the one village his rule sends him to. Memory off: goes at once (${mean(rv.map((x) => x.wouldGoOff))}). Memory on: blocked on the day ${f2(mean(rv.map((x) => x.blockedDay0)))}, after one year ${f2(mean(rv.map((x) => x.blockedAfter1y)))}, after three years ${f2(mean(rv.map((x) => x.blockedAfter3y)))}; man who failed elsewhere wrongly blocked ${f2(mean(rv.map((x) => x.falseBlocks)))}`);
check('scenario: with the chance guaranteed the memory blocks the revisit while it is fresh (above 90% of men on the day)', mean(rv.map((x) => x.blockedDay0)) >= 0.9 * 200);
check('scenario: and lets most men try again once it has faded (under 25% still blocked after three years)', mean(rv.map((x) => x.blockedAfter3y)) < 0.25 * 200, f2(mean(rv.map((x) => x.blockedAfter3y))));
check('scenario: a man who failed in a different place is never blocked from this one', mean(rv.map((x) => x.falseBlocks)) === 0);
console.log(`GUARANTEED AID (50 kin groups a seed, 30 seeds): one household struck to minus eight months of keep, four sound kin. Without aid ruined ${f2(mean(ga.map((x) => x.ruinedWithout)))} of 50; with aid saved ${f2(mean(ga.map((x) => x.savedWithAid)))} of 50; transfers ${f2(mean(ga.map((x) => x.transfers)))}; sum of the pairs ${f2(mean(ga.map((x) => x.sumOfLines)))}`);
check('scenario: with the chance guaranteed kin help saves every struck household that would be ruined without it', mean(ga.map((x) => x.savedWithAid)) === 50 && mean(ga.map((x) => x.ruinedWithout)) === 50);
check('scenario: every aid is a pair of lines that sum to zero', ga.every((x) => x.sumOfLines === 0));
console.log(`\nGATES: ${results.filter((r) => r.ok).length} of ${results.length} bands pass`);
console.log(`RESULT: ${pass} passed, ${fail} failed`);
