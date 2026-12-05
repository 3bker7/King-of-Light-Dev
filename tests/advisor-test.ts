// Noor Al-Shaab — Prompt 6 (advisor / taxes / decrees) verification harness
// Run: bun tests/advisor-test.ts
import { createFreshGameState, gameReducer } from '../repo/src/game/gameState';
import {
  applyWageTaxTransform,
  computeTaxMoodDelta,
  normalizeTaxPolicy,
  projectTaxPolicyMonthlyImpact,
} from '../repo/src/game/taxPolicy';
import {
  LONG_TERM_ACTUAL_AR,
  logDecree,
  measureDecreeActuals,
  trimDecrees,
} from '../repo/src/game/decrees';
import { adviseFax, appendOrMergeFaxes, computeAdvisorBriefing } from '../repo/src/game/advisor';
import type { GameState } from '../repo/src/game/types';

let pass = 0;
let fail = 0;
function check(name: string, cond: boolean, detail = '') {
  if (cond) { pass++; console.log(`PASS  ${name}`); }
  else { fail++; console.log(`FAIL  ${name} ${detail}`); }
}

// 1. Policy normalization (reducer-level clamping)
check('forged 500% take clamps to 50', normalizeTaxPolicy('take', 500).percent === 50);
check('percent steps to 5 (23 -> 25)', normalizeTaxPolicy('take', 23).percent === 25);
check("mode 'none' zeroes percent", normalizeTaxPolicy('none', 40).percent === 0);
check('invalid mode falls back to none', normalizeTaxPolicy('steal' as any, 50).mode === 'none');

// 2. Per-holder transform math + conservation
{
  const t = applyWageTaxTransform(20, { mode: 'take', percent: 25 });
  check('wage 20 take 25% -> credit 15, withheld 5', t.credit === 15 && t.withheld === 5);
  const t2 = applyWageTaxTransform(14, { mode: 'take', percent: 25 });
  check('wage 14 take 25% -> credit 11, withheld 3 (exact under rounding)', t2.credit === 11 && t2.withheld === 3);
  const g = applyWageTaxTransform(20, { mode: 'grant', percent: 20 });
  check('wage 20 grant 20% -> credit 24, bonus 4', g.credit === 24 && g.bonus === 4);
  const n = applyWageTaxTransform(20, { mode: 'none', percent: 0 });
  check("mode 'none' -> credit = wage", n.credit === 20 && n.withheld === 0 && n.bonus === 0);
  let conserved = true;
  for (let w = 1; w <= 60 && conserved; w++) {
    for (const p of [5, 10, 15, 20, 25, 30, 35, 40, 45, 50]) {
      const tk = applyWageTaxTransform(w, { mode: 'take', percent: p });
      if (tk.credit + tk.withheld !== w || tk.withheld < 0) conserved = false;
      const gr = applyWageTaxTransform(w, { mode: 'grant', percent: p });
      if (gr.credit - gr.bonus !== w || gr.bonus < 0) conserved = false;
    }
  }
  check('conservation fuzz: 60 wages x 10 percents, take+grant exact', conserved);
}

// 3. Mood delta
check('take 50% poor realm -> -25', computeTaxMoodDelta({ mode: 'take', percent: 50 }, 0, 10) === -25);
check('take 50% rich realm (avg>=100) -> -18', computeTaxMoodDelta({ mode: 'take', percent: 50 }, 1000, 10) === -18);
check('grant 20% -> +10 (cap)', computeTaxMoodDelta({ mode: 'grant', percent: 20 }, 0, 10) === 10);
check('grant 10% -> +5', computeTaxMoodDelta({ mode: 'grant', percent: 10 }, 0, 10) === 5);
check("mode 'none' -> 0", computeTaxMoodDelta({ mode: 'none', percent: 0 }, 0, 10) === 0);
check('projection: take 20% of gross 500 = +100', projectTaxPolicyMonthlyImpact({ mode: 'take', percent: 20 }, 500) === 100);
check('projection: grant 20% of gross 500 = -100', projectTaxPolicyMonthlyImpact({ mode: 'grant', percent: 20 }, 500) === -100);

// 4. Reducer integration: SET_TAX_POLICY clamps + logs a decree
{
  const s0 = createFreshGameState();
  check('fresh satisfaction = 85 with no policy (regression)', s0.satisfaction === 85, `sat=${s0.satisfaction}`);
  const s1 = gameReducer(s0, { type: 'SET_TAX_POLICY', mode: 'take', percent: 500 } as any);
  check('reducer clamps forged 500% to 50', s1.taxPolicy.percent === 50 && s1.taxPolicy.mode === 'take');
  const dec = s1.decrees.filter((d) => d.kind === 'tax_policy');
  check('tax policy change logged as a decree', dec.length === 1, `decrees=${s1.decrees.length}`);
  check('decree projection is a number frozen at decision time', dec.length === 1 && typeof dec[0].projectedValue === 'number');
  check('decree actual starts unmeasured', dec.length === 1 && dec[0].actualAr === null);
  // Satisfaction now reflects the mood delta on the next tick recompute
  const s2 = gameReducer(s1, { type: 'TICK' } as any);
  check('stored satisfaction drops by mood delta (85 -> 60)', s2.satisfaction === 60, `sat=${s2.satisfaction}`);
}

// 5. Decree actuals: written exactly once, projections never rewritten
{
  let decrees = logDecree([], { month: 2, kind: 'tax_policy', labelAr: 'ضريبة 20%', projectedAr: 'متوقع 100', projectedValue: 100, taxMode: 'take' } as any);
  const stats: any = { taxWithheld: 100, grantsPaid: 0 };
  decrees = measureDecreeActuals(decrees, 2, stats, 73);
  check('actual written at month boundary (=100)', decrees[0].actualValue === 100, `actual=${decrees[0].actualValue}`);
  const again = measureDecreeActuals(decrees, 2, { taxWithheld: 999, grantsPaid: 0 } as any, 40);
  check('actual never rewritten (still 100, mood text frozen)', again[0].actualValue === 100 && again[0].actualAr === decrees[0].actualAr);
  check('projection untouched by measurement', again[0].projectedValue === 100);
  let other = logDecree([], { month: 2, kind: 'loan_taken', labelAr: 'تمويل', projectedAr: 'سيولة', projectedValue: 500 } as any);
  other = measureDecreeActuals(other, 2, stats, 73);
  check('non-measurable kind gets honest long-term text', other[0].actualValue === null && other[0].actualAr === LONG_TERM_ACTUAL_AR);
  let many: any[] = [];
  for (let i = 0; i < 45; i++) many = logDecree(many, { month: 0, kind: 'advisor_action', labelAr: `قرار ${i}`, projectedAr: '', projectedValue: null } as any);
  check('decree log capped at 40', trimDecrees(many).length === 40);
}

// 6. Advisor truth: recommendations die when their problem dies
{
  const s = createFreshGameState();
  const housingFax: any = { id: 'fx1', month: 0, office: 'housing', textAr: 'طابور إسكان', status: 'unread' };
  const advice = adviseFax(housingFax, s);
  check('housing fax on a housed kingdom -> resolved', advice.resolved === true, JSON.stringify(advice));
  const bankFax: any = { id: 'fx2', month: 0, office: 'bank', textAr: 'قسط متعثر', status: 'unread' };
  const bankAdvice = adviseFax(bankFax, s);
  check('bank fax with no active loan -> resolved', bankAdvice.resolved === true, JSON.stringify(bankAdvice));
}

// 7. Briefing: severity rules + determinism
{
  const s = createFreshGameState();
  const input: any = {
    month: 1, arrears: 120, bankLoans: [], inflationIndex: 100,
    lastMonthStats: s.lastMonthStats, citizens: s.citizens, totalMonths: 1,
    peoplesBank: s.peoplesBank, cubes: s.cubes, prices: {}, gold: s.gold,
    citizenWealth: s.citizenWealth, population: s.population, satisfaction: s.satisfaction,
  };
  const b1 = computeAdvisorBriefing(input);
  check('arrears -> first briefing line is critical', b1.lines.length > 0 && b1.lines[0].severity === 'critical', JSON.stringify(b1.lines[0]));
  const b2 = computeAdvisorBriefing(input);
  check('briefing is deterministic (same state, same words)', JSON.stringify(b1) === JSON.stringify(b2));
  const clean = computeAdvisorBriefing({ ...input, arrears: 0 });
  check('no arrears -> no critical arrears line', !clean.lines.some((l) => l.severity === 'critical' && l.textAr.includes('متأخرات')));
}

// 8. Offline fax flood control: merge unread faxes of the same issue
{
  const f1: any = { id: 'a', month: 0, office: 'housing', textAr: 'طابور 3', status: 'unread' };
  const f2: any = { id: 'b', month: 1, office: 'housing', textAr: 'طابور 5', status: 'unread' };
  const merged = appendOrMergeFaxes([f1], [f2], true);
  check('second unread housing fax merges (still 1 waiting)', merged.length === 1, `len=${merged.length}`);
  const read: any = { ...f1, status: 'read' };
  const kept = appendOrMergeFaxes([read], [f2], true);
  check('a READ fax is never merged away (history kept)', kept.length === 2, `len=${kept.length}`);
}

console.log(`\n==== ADVISOR RESULT: ${pass} passed, ${fail} failed ====`);
