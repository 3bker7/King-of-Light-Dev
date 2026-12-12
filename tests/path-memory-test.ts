// Kingdom path memory (احمد, 2026-12-09): every decision leaves a
// cumulative trace, so kingdoms governed differently diverge instead
// of converging to the same ratios over time.
import {
  createKingdomPathState,
  evolveKingdomPathMonth,
  pathEffects,
  recordKingdomPathDecision,
  sanitizeKingdomPathState,
  type KingdomPathEvidence,
} from '../src/game/pathMemory';

let pass = 0; let fail = 0;
function check(name: string, ok: boolean, detail = '') {
  if (ok) { pass++; console.log(`ok - ${name}`); }
  else { fail++; console.log(`FAIL - ${name} ${detail}`); }
}

const base: KingdomPathEvidence = {
  taxMode: 'none', taxPercent: 0, grantsPaidGold: 0, taxWithheldGold: 0,
  exportUnits: 0, importUnits: 0, privateBusinesses: 2, privateEmployees: 4,
  landApprovals: 0, landRejections: 0, monopolyShare: 0,
  specialization: {}, welfareBuildings: 1, coerciveBuildings: 0,
  arrearsGold: 0, satisfaction: 70, borderOpen: true,
};

function run(evidence: KingdomPathEvidence, months = 36) {
  let s = createKingdomPathState();
  for (let m = 1; m <= months; m++) s = evolveKingdomPathMonth(s, evidence, m);
  return s;
}

const investor = run({ ...base, taxMode: 'take', taxPercent: 10, exportUnits: 2600, specialization: { crops: 0.72, fish: 0.18 }, privateBusinesses: 7, privateEmployees: 18, landApprovals: 1 });
const welfare = run({ ...base, taxMode: 'grant', taxPercent: 20, grantsPaidGold: 90, welfareBuildings: 5, privateBusinesses: 4, privateEmployees: 8, satisfaction: 86 });
const extractive = run({ ...base, taxMode: 'take', taxPercent: 45, taxWithheldGold: 220, monopolyShare: 0.75, coerciveBuildings: 3, landRejections: 2, privateBusinesses: 1, privateEmployees: 1, satisfaction: 42, borderOpen: false });
const inclusive = run({ ...base, taxMode: 'take', taxPercent: 15, exportUnits: 1200, importUnits: 500, welfareBuildings: 3, privateBusinesses: 8, privateEmployees: 20, landApprovals: 1, satisfaction: 82 });

check('resource investor builds durable specialization',
  (investor.specialization.crops ?? 0) > 55 && investor.institutions.openness > inclusive.institutions.openness - 5,
  JSON.stringify(investor));
check('welfare path builds welfare capacity and solidarity',
  welfare.institutions.welfareCapacity > investor.institutions.welfareCapacity + 20 &&
  welfare.culture.solidarity > extractive.culture.solidarity + 25,
  JSON.stringify(welfare));
check('extractive path builds coercion and monopoly, erodes tax morale',
  extractive.institutions.coercion > inclusive.institutions.coercion + 35 &&
  extractive.institutions.monopoly > 55 &&
  extractive.taxMorale < inclusive.taxMorale - 20,
  JSON.stringify(extractive));
check('inclusive path builds market trust and investment climate',
  inclusive.institutions.marketTrust > extractive.institutions.marketTrust + 25 &&
  inclusive.investmentClimate > extractive.investmentClimate + 25,
  JSON.stringify(inclusive));

const ei = pathEffects(investor);
const ee = pathEffects(extractive);
const ew = pathEffects(welfare);
const en = pathEffects(inclusive);
check('effects diverge: specialized production, compliance, founding, migration',
  ei.productionMultiplier('crops') > ee.productionMultiplier('crops') + 0.05 &&
  en.taxCompliance > ee.taxCompliance + 0.15 &&
  en.founderThresholdMultiplier < ee.founderThresholdMultiplier - 0.15 &&
  ew.migrationPull > ee.migrationPull + 0.25,
  JSON.stringify({ ei: ei.productionMultiplier('crops'), ee: ee.productionMultiplier('crops'), en, ee2: ee, ew }));
check('effects are bounded (no runaway or forced class ratio)',
  [ei, ee, ew, en].every((e) => e.taxCompliance >= 0.45 && e.taxCompliance <= 1 &&
    e.founderThresholdMultiplier >= 0.7 && e.founderThresholdMultiplier <= 1.7 &&
    e.productionMultiplier('crops') >= 0.85 && e.productionMultiplier('crops') <= 1.25)); // V3.117/118 material channels, code clamp 0.85..1.3

// Reversing course is possible but slow and costly: one opposite month
// must not erase 36 months of history.
{
  const reversed = evolveKingdomPathMonth(extractive, { ...base, taxMode: 'grant', taxPercent: 20, grantsPaidGold: 90, welfareBuildings: 5, satisfaction: 86 }, 37);
  check('one opposite month does not erase history',
    reversed.institutions.coercion > extractive.institutions.coercion - 6 && // V3.118 stock cap 5/mo; 36mo history still stands
    reversed.taxMorale < inclusive.taxMorale - 10,
    JSON.stringify(reversed));
  let healed = extractive;
  for (let m = 37; m <= 72; m++) healed = evolveKingdomPathMonth(healed, { ...base, taxMode: 'take', taxPercent: 15, welfareBuildings: 3, privateBusinesses: 8, privateEmployees: 20, landApprovals: 1, satisfaction: 82 }, m);
  check('sustained reform can change the path over time',
    healed.institutions.coercion < extractive.institutions.coercion - 20 &&
    healed.taxMorale > extractive.taxMorale + 15,
    JSON.stringify(healed));
}

// Decisions record an Arabic cause immediately; identical repeated
// decisions do not spam the history in the same month.
{
  let s = createKingdomPathState();
  s = recordKingdomPathDecision(s, { month: 4, kind: 'tax_raised', labelAr: 'رفع ضريبة المرتبات إلى 45%', magnitude: 30 });
  s = recordKingdomPathDecision(s, { month: 4, kind: 'tax_raised', labelAr: 'رفع ضريبة المرتبات إلى 45%', magnitude: 30 });
  check('decision leaves one Arabic trace with a real cause',
    s.history.length === 1 && s.history[0].labelAr.includes('45%') && s.lastReasonAr.includes('ضريبة'),
    JSON.stringify(s.history));
  check('sharp reversal creates transition friction',
    s.transitionMonths > 0 && pathEffects(s).transitionFriction > 0,
    JSON.stringify(s));
}

check('forged save values are bounded',
  (() => {
    const s = sanitizeKingdomPathState({ institutions: { coercion: 1e9 }, taxMorale: -50, specialization: { crops: 999 }, history: [{ month: -1, kind: 'x', labelAr: 'x' }] });
    return s.institutions.coercion <= 100 && s.taxMorale >= 0 && (s.specialization.crops ?? 0) <= 100;
  })());

console.log(`path-memory: ${pass}/${pass + fail}`);
if (fail) process.exit(1);
