// V3.188: outcome-similarity impossibility proof, pinned.
// Two kingdoms that BOTH pass the economy gates (income poverty
// <=35, employment >=50) cannot reach outcomeSim <15%: max mean
// distance = (1+1+0.35+0.50+1+1)/6, so outcomeSim >= 19.17%.
// Preventive: if harness scales/caps change, this test forces the
// decision pack to be re-derived instead of silently stale.
import { readFileSync } from 'node:fs';
let pass = 0, fail = 0;
const check = (n: string, ok: boolean) => { if (ok) { pass++; console.log('ok -', n); } else { fail++; console.log('FAIL -', n); } };
const cert = readFileSync(new URL('./economy-certification-test.ts', import.meta.url), 'utf8');
const doc = readFileSync(new URL('../PLANS/similarity-metric-decision-2026-12-13.md', import.meta.url), 'utf8');
// Harness scales the proof depends on.
check('outcome scales pinned 40/100/100/100/10/100',
  cert.includes('[a.popEnd,b.popEnd,40]') && cert.includes('[a.satisfaction,b.satisfaction,100]') &&
  cert.includes('[a.adultIncomePoorPct??0,b.adultIncomePoorPct??0,100]') &&
  cert.includes('[a.adultEmploymentPct??0,b.adultEmploymentPct??0,100]') &&
  cert.includes('[a.privateBuildings,b.privateBuildings,10]') &&
  cert.includes('[a.top10WealthPct,b.top10WealthPct,100]'));
check('poverty cap 35 / employment floor 50 pinned',
  cert.includes("const poorCap = r.pattern === 'extractive' ? 65 : 35") &&
  cert.includes('adultEmploymentPct >= 50'));
// The bound itself.
const maxMeanDist = (1 + 1 + 0.35 + 0.50 + 1 + 1) / 6;
const minOutcomeSimPct = (1 - maxMeanDist) * 100;
check(`outcomeSim floor ${minOutcomeSimPct.toFixed(2)}% > 15% (impossible under own gates)`,
  minOutcomeSimPct > 15 && Math.abs(minOutcomeSimPct - 19.17) < 0.01);
// Doc honesty: decision is احمد's, raw gates stay red, no claim.
check('doc leaves decision to احمد, gates stay red until then',
  doc.includes('القرار لاحمد وحده') && doc.includes('تفضل حمرا') && doc.includes('مفيش ادعاء امتثال'));
check('doc keeps <15% identity + no impoverishing for difference',
  doc.includes('التشابه <15% في هوية القرار') && doc.includes('مفيش إجبار على الاختلاف بإفقار'));
check('doc records decisionPrivate 9.09% pass', doc.includes('9.09% < 15%'));
console.log(`v3188-similarity-decision: ${pass} pass, ${fail} fail`);
if (fail) process.exit(1);
