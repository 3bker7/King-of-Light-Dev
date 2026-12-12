// V3.126: institutional-bundle tradeoffs (18mo seed11 pathSim
// 89-97% — every policy raised every stock), B-code suitable
// slices in TS (first-crossing, name-removal, succession gate).
// ChatGPT B-001..B-208 arrived as summaries only, no executable
// code files — errors returned via PLANS inspection file.
import { createKingdomPathState, evolveKingdomPathMonth, economicPathShares } from '../src/game/pathMemory';
import type { KingdomPathEvidence } from '../src/game/pathMemory';
import { judgeSimilarityFamilies, judgeCosmeticDifference } from '../src/game/kingdomIdentity';
import { successionCalendarGate } from '../src/game/ingobiaLore';

let pass = 0; let fail = 0;
const check = (n: string, ok: boolean, d = '') => { ok ? pass++ : fail++; console.log(`${ok ? 'ok' : 'FAIL'} - ${n} ${d}`); };

const ev = (taxMode: KingdomPathEvidence['taxMode'], taxPercent: number): KingdomPathEvidence => ({
  taxMode, taxPercent, grantsPaidGold: taxMode === 'grant' ? 40 : 0,
  taxWithheldGold: taxMode === 'take' ? 60 : 0, exportUnits: 900, importUnits: 600,
  privateBusinesses: 8, privateEmployees: 16, landApprovals: 1, landRejections: 0,
  monopolyShare: 0, marketHHI: 0.5, specialization: { wheat: 0.3, cloth: 0.2 },
  welfareBuildings: 1, coerciveBuildings: 0, arrearsGold: 0, satisfaction: 80, borderOpen: true,
});
const run = (mode: KingdomPathEvidence['taxMode'], pct: number) => {
  let s = createKingdomPathState();
  for (let m = 1; m <= 18; m++) s = evolveKingdomPathMonth(s, ev(mode, pct), m);
  return { s, shares: economicPathShares(s) };
};
const grant = run('grant', 20); const none = run('none', 0); const take = run('take', 15);
console.log('grant', grant.shares, 'none', none.shares, 'take', take.shares);
check('grant dominant sustenance', grant.shares.sustenance > grant.shares.trade && grant.shares.sustenance > grant.shares.craft);
check('no-tax dominant trade', none.shares.trade > none.shares.sustenance);
check('moderate tax craft above grant craft', take.shares.craft > grant.shares.craft);
check('bundle pays: grant openness below no-tax', grant.s.institutions.openness < none.s.institutions.openness);
check('bundle pays: no-tax welfare below grant', none.s.institutions.welfareCapacity < grant.s.institutions.welfareCapacity);
const spread = (sh: Record<string, number>) => Math.max(...Object.values(sh)) - Math.min(...Object.values(sh));
check('share spread widened grant', spread(grant.shares) > 0.08, `${spread(grant.shares)}`);
check('shares sum 1', Math.abs(Object.values(none.shares).reduce((a, b) => a + b, 0) - 1) < 1e-9);

// B-001 first crossing / rounding never decides
const v = judgeSimilarityFamilies([{ family: 'building', readingsPct: [10, 14.999, 15.0, 12] }]);
check('15.000 fails, first crossing idx2', !v.pass && v.firstCrossingByFamily.building === 2);
check('14.999 passes', judgeSimilarityFamilies([{ family: 'b', readingsPct: [14.999] }]).pass);

// R-070 name removal
check('identical outcomes cosmetic', judgeCosmeticDifference([
  { path: 'craft', adultEmploymentPct: 80, adultIncomePoorPct: 10, arrearsGold: 0 },
  { path: 'trade', adultEmploymentPct: 80, adultIncomePoorPct: 10, arrearsGold: 0 }]).cosmetic === true);
check('different outcomes not cosmetic', judgeCosmeticDifference([
  { path: 'craft', adultEmploymentPct: 80, adultIncomePoorPct: 10, arrearsGold: 0 },
  { path: 'trade', adultEmploymentPct: 70, adultIncomePoorPct: 20, arrearsGold: 0 }]).cosmetic === false);
check('missing data unpublished', judgeCosmeticDifference([
  { path: 'craft', adultEmploymentPct: null, adultIncomePoorPct: null, arrearsGold: 0 }]).cosmetic === null);

// Succession gate B-146..
check('6 exact no transition', successionCalendarGate(6).status === 'exact_no_transition');
check('7 overflow unresolved 21y', successionCalendarGate(7).status === 'overflow_unresolved' && successionCalendarGate(7).yearsNeeded === 21);
check('0 no heir unresolved', successionCalendarGate(0).status === 'no_heir_unresolved');
check('null unpublished', successionCalendarGate(null).status === 'unpublished');
check('3 fits 9y', successionCalendarGate(3).status === 'fits' && successionCalendarGate(3).yearsNeeded === 9);

console.log(`v3126 ${pass}/${pass + fail}`);
if (fail) process.exit(1);
