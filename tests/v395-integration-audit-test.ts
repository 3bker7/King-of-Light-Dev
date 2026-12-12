// V3.95 integration audit — existing systems only, read-only home.
// Run: npx tsx tests/v395-integration-audit-test.ts
import { readFileSync } from 'node:fs';
import { createFreshGameState, hydrateGameState } from '../src/game/gameState';
import { serializeGameState } from '../src/game/save';
import { deriveBuildingAlerts } from '../src/game/buildingAlerts';
import {
  auditSaveSlices, buildLaunchManifest, decideCitizenInvestment,
  extractionGate, measureKingdom, observatorySnapshot, policyChain,
  selfPurchaseLessonAr,
} from '../src/game/integrationAudit';

let pass = 0, fail = 0;
const check = (n: string, c: boolean, d = '') => { c ? pass++ : fail++; console.log(`${c ? 'PASS' : 'FAIL'}  ${n} ${c ? '' : d}`); };

const s: any = createFreshGameState(7);
const m = measureKingdom(s);
check('denominators explicit', m.poverty.denominator === m.households &&
  m.unemployment.denominator === m.adults && m.rich.denominator === m.citizens,
  JSON.stringify(m));
check('shares null-safe, never NaN', [m.poverty, m.rich, m.unemployment]
  .every((x) => x.share === null || Number.isFinite(x.share)));
const empty = measureKingdom({ ...s, citizens: [], landRequests: [] });
check('empty kingdom declares unmeasured, not 0%',
  empty.poverty.share === null && empty.unemployment.share === null &&
  empty.linesAr.join(' ').includes('غير مقاس'));

check('extraction blocked at zero projects under take',
  extractionGate({ mode: 'take', percent: 10 }, 0, 0).blocked);
check('extraction blocked at zero projects with arrears',
  extractionGate({ mode: 'none', percent: 0 }, 50, 0).blocked);
check('extraction open with a project base',
  !extractionGate({ mode: 'take', percent: 10 }, 0, 1).blocked);
check('extraction open with no take/arrears',
  !extractionGate({ mode: 'none', percent: 0 }, 0, 0).blocked);

const base = { selfContributionGold: 100, stakeGateGold: 50, grantAskGold: 30,
  grantCapGold: 50, grantSlotFree: true, reserveShortfallGold: 0,
  richPartnerCovers: false };
check('decision proceed', decideCitizenInvestment(base).kind === 'proceed');
check('decision partner beyond cap', decideCitizenInvestment(
  { ...base, grantAskGold: 90, richPartnerCovers: true }).kind === 'partner');
check('decision smaller fits cap', decideCitizenInvestment(
  { ...base, grantAskGold: 90, smallerPlanGrantAskGold: 40 }).kind === 'smaller');
check('decision wait on reserve gap', decideCitizenInvestment(
  { ...base, reserveShortfallGold: 5 }).kind === 'wait');
check('decision wait on slot', decideCitizenInvestment(
  { ...base, grantSlotFree: false }).kind === 'wait');
check('decision decline below stake gate', decideCitizenInvestment(
  { ...base, selfContributionGold: 10 }).kind === 'decline');

const chain = policyChain({ ...s, taxPolicy: { mode: 'take', percent: 20 }, arrears: 100 });
check('policy chain causal line', chain.taxMoodDelta < 0 &&
  chain.lineAr.includes('انشقاق') && chain.lineAr.includes('لا بالمستويات'), chain.lineAr);

// Yellow ! on a NEUTRAL plot request (owner defect class).
{
  const neutral = s.cubes.find((c: any) => c.owner !== 'player' && !c.themeId);
  const req = { id: 'r1', citizenId: s.citizens[0].id, cubeId: neutral.id,
    price: 60, month: 0, businessThemeId: 'bakery', signal: 'food',
    source: 'legacy', reasonAr: 'نقص خبز', selfContribution: 80,
    totalCost: 140, crewNeeded: 2, grantAsk: 20, reserveGold: 20, projectCost: 80 };
  const alerts = deriveBuildingAlerts({ cubes: s.cubes, citizens: s.citizens,
    landRequests: [req as any], gold: s.gold });
  check('exclamation stands on neutral request plot',
    alerts.some((a) => a.cubeId === neutral.id && a.kind === 'land_request' &&
      a.detailAr.includes('20')), JSON.stringify(alerts.slice(0, 3)));
}

// Observatory read-only: frozen state in, same state out, no mutation.
{
  const frozen = Object.freeze({ ...s, citizens: Object.freeze([...s.citizens]) });
  const before = JSON.stringify({ g: s.gold, r: s.reputation, n: s.citizens.length });
  const snap = observatorySnapshot(frozen as any);
  check('observatory read-only on frozen input', snap.measurement.citizens === s.citizens.length &&
    JSON.stringify({ g: s.gold, r: s.reputation, n: s.citizens.length }) === before);
}

// Save round-trip: batches/receipts/requests/contracts survive together.
{
  const withSlices: any = { ...s,
    appliedMarketReceiptIds: ['rcpt-1', 'rcpt-2'],
    materialLedger: { batches: { b1: { id: 'b1' } }, movements: [],
      movementKeys: {}, runs: {}, reservations: {},
      nextBatchNumber: 2, nextMovementNumber: 1 } };
  const restored: any = hydrateGameState(
    JSON.parse(JSON.stringify(serializeGameState(withSlices, Date.now()))));
  check('save round-trip keeps receipts + requests',
    restored.appliedMarketReceiptIds.includes('rcpt-1') &&
    restored.landRequests.length === s.landRequests.length,
    JSON.stringify(restored.appliedMarketReceiptIds));
  check('forged material ledger dropped, never invented',
    !restored.materialLedger || auditSaveSlices(restored).materialBatches !== null);
}
const audit = auditSaveSlices(s);
check('save slices audit reads batches/receipts/requests together',
  audit.appliedMarketReceipts >= 0 && audit.landRequests === s.landRequests.length &&
  Array.isArray(audit.gapsAr));

check('self-purchase teaches, never bans',
  selfPurchaseLessonAr({ buyerNameAr: 'سالم', dueSilver: 100, palaceFeeSilver: 30 })
    .includes('لا يُحظر'));

check('manifest seals only all-green with valid version/commit',
  buildLaunchManifest({ version: 'V3.95', commit: '1b84771',
    gates: [{ id: 'g', labelAr: 'x', green: true, evidenceAr: 't' }] }).sealed);
check('manifest refuses a red gate',
  !buildLaunchManifest({ version: 'V3.95', commit: '1b84771',
    gates: [{ id: 'g', labelAr: 'x', green: false, evidenceAr: '' }] }).sealed);

// Formal level grants no reputation (source fence).
{
  const src = readFileSync(new URL('../src/game/gameState.ts', import.meta.url), 'utf8');
  check('no reputation+1 anywhere in gameState', !/reputation:\s*Math\.min\(100,\s*out\.reputation \+ 1\)/.test(src));
  const auditSrc = readFileSync(new URL('../src/game/integrationAudit.ts', import.meta.url), 'utf8');
  check('observatory imports no writer',
    !/transferGold|transferSilver|saveGame|localStorage|fetch\(/.test(auditSrc));
}

console.log(`\n${pass}/${pass + fail} PASS`);
if (fail) process.exit(1);
