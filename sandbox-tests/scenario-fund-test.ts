// S2 — Mission Fund ledger book (scenarioFund.ts): every inflow of
// the mission fund's three declared streams (25% wage-levy share,
// 50% fee share, conditional treasury surplus) is a ledger line,
// every payout is a line, the running balance never goes negative,
// and the book reconciles to the silver with KingsCoinState's real
// mission purse. Spec: scenario-system-design-2026-12-01 §1.2 +
// scenario-first-missions-2026-12-05 §1.
import {
  createKingsCoinState,
  enqueueMissionPayment,
  kingsCoinMonthlyBoundary,
  splitLevy,
} from '../src/game/kingsCoin';
import {
  fundBalanceSilver,
  recordFeeLine,
  recordLevyLine,
  recordPayoutLines,
  recordSurplusLine,
  sanitizeScenarioFundLinesOnHydrate,
  verifyFundBook,
} from '../src/game/scenarioFund';
import { createScenarioState } from '../src/game/scenarioMissions';
import type { KingsCoinState, ScenarioState } from '../src/game/types';

let pass = 0;
let fail = 0;
const failures: string[] = [];
function check(name: string, cond: boolean, detail = '') {
  if (cond) {
    pass++;
    console.log(`PASS  ${name}`);
  } else {
    fail++;
    failures.push(name);
    console.log(`FAIL  ${name} ${detail}`);
  }
}

function unlockedCoin(over: Partial<KingsCoinState> = {}): KingsCoinState {
  return {
    ...createKingsCoinState(),
    unlocked: true,
    rankIndex: 0,
    priceSilver: 1000,
    ...over,
  };
}

// ── 1: the three inflow recorders ─────────────────────────────────
{
  let scn: ScenarioState = createScenarioState();
  check('1: a fresh book is empty and balances to zero',
    scn.fundLines.length === 0 && fundBalanceSilver(scn.fundLines) === 0);

  scn = recordLevyLine(scn, 3, 61, 300);
  const levyShare = splitLevy(300).mission;
  check('1: a levy line records exactly the 25% mission share',
    scn.fundLines.length === 1 &&
      scn.fundLines[0].kind === 'levy' &&
      scn.fundLines[0].amountSilver === levyShare &&
      levyShare === 75,
    JSON.stringify(scn.fundLines));

  const same = recordLevyLine(scn, 3, 61, 3); // share floors to 0
  check('1: a levy whose mission share floors to zero writes no line',
    same === scn);

  scn = recordFeeLine(scn, 3, 62, 40);
  scn = recordSurplusLine(scn, 3, 62, 1650);
  check('1: fee and surplus lines accumulate in order with seq 1..3',
    scn.fundLines.map((l) => l.kind).join(',') === 'levy,fees,surplus' &&
      scn.fundLines.map((l) => l.seq).join(',') === '1,2,3' &&
      fundBalanceSilver(scn.fundLines) === 75 + 40 + 1650,
    JSON.stringify(scn.fundLines.map((l) => [l.kind, l.amountSilver])));
  check('1: zero fee / zero surplus write no line',
    recordFeeLine(scn, 3, 62, 0) === scn && recordSurplusLine(scn, 3, 62, 0) === scn);
}

// ── 2: payouts + reconciliation against the real coin state ──────
{
  // Fund the mission purse through the REAL kingsCoin flows, record
  // each flow in the book, convert a queued payment at the boundary,
  // and require the book to reconcile to the silver.
  let coin = unlockedCoin();
  let scn = createScenarioState();

  coin = { ...coin, missionFundSilver: coin.missionFundSilver + splitLevy(300).mission };
  scn = recordLevyLine(scn, 1, 30, 300);
  const kb0 = kingsCoinMonthlyBoundary(coin, {
    level: 2, provinceCount: 0, meanWageGold: 12,
    treasuryValueSilver: 1500 * 100, treasuryPurseSilver: 1500 * 100,
    monthlyOutflowSilver: 75 * 100, totalMonths: 1,
  });
  coin = kb0.coin;
  check('2: the boundary moved a real surplus into the fund',
    kb0.surplusTransferSilver > 0, `surplus=${kb0.surplusTransferSilver}`);
  scn = recordSurplusLine(scn, 1, 30, kb0.surplusTransferSilver);

  let v = verifyFundBook(scn, coin);
  check('2: after inflows the book reconciles with the mission purse',
    v.ok && v.balanceSilver === coin.missionFundSilver,
    JSON.stringify(v));

  // A milestone payment: it may draw the whole fund (the earmark
  // included), so the conversion pays it in full at this scale.
  coin = enqueueMissionPayment(coin, 100, 'مهمة اختبار', true);
  const paymentId = coin.missionQueue[0]?.id ?? '';
  const kb1 = kingsCoinMonthlyBoundary(coin, {
    level: 2, provinceCount: 0, meanWageGold: 12,
    treasuryValueSilver: 0, treasuryPurseSilver: 0,
    monthlyOutflowSilver: 75 * 100, totalMonths: 2,
  });
  coin = kb1.coin;
  check('2: the boundary paid the queued mission in full',
    kb1.summary.missionPaidCents === 100 && coin.missionQueue.length === 0,
    JSON.stringify(kb1.summary));
  check('2: the conversion summary carries the exact per-payment silver',
    Array.isArray(kb1.summary.missionPayments) &&
      kb1.summary.missionPayments.length === 1 &&
      kb1.summary.missionPayments[0].id === paymentId &&
      kb1.summary.missionPayments[0].transferSilver > 0,
    JSON.stringify(kb1.summary.missionPayments));

  scn = recordPayoutLines(scn, 2, 60, kb1.summary.missionPayments, new Map());
  const payoutLine = scn.fundLines[scn.fundLines.length - 1];
  check('2: the payout line is negative silver with its payment id and coins',
    payoutLine.kind === 'payout' &&
      payoutLine.amountSilver === -kb1.summary.missionPayments[0].transferSilver &&
      payoutLine.paymentId === paymentId &&
      payoutLine.coinsCents === 100,
    JSON.stringify(payoutLine));
  v = verifyFundBook(scn, coin);
  check('2: after the payout the book still reconciles exactly',
    v.ok && v.balanceSilver === coin.missionFundSilver,
    JSON.stringify(v));
  check('2: the running balance never went negative at any prefix',
    scn.fundLines.every((_, i) => fundBalanceSilver(scn.fundLines.slice(0, i + 1)) >= 0));
}

// ── 3: tamper evidence + hydrate sanitizer ───────────────────────
{
  let scn = createScenarioState();
  scn = recordSurplusLine(scn, 1, 30, 500);
  const coin = unlockedCoin({ missionFundSilver: 500 });
  check('3: an honest book verifies', verifyFundBook(scn, coin).ok);
  const tampered: ScenarioState = { ...scn, fundLines: scn.fundLines.slice(1) };
  const v = verifyFundBook(tampered, coin);
  check('3: a dropped line breaks reconciliation and is reported',
    !v.ok && v.problems.length > 0, JSON.stringify(v));
  const negative: ScenarioState = {
    ...createScenarioState(),
    fundLines: [
      { seq: 1, month: 1, day: 1, kind: 'payout', amountSilver: -10 },
    ],
    nextLineSeq: 2,
  };
  check('3: a book whose running balance dips negative fails verification',
    !verifyFundBook(negative, unlockedCoin({ missionFundSilver: -10 })).ok);

  const cleaned = sanitizeScenarioFundLinesOnHydrate([
    { seq: 1, month: 1, day: 30, kind: 'levy', amountSilver: 75 },
    { seq: 2, month: 1, day: 30, kind: 'bogus', amountSilver: 5 },
    { seq: 3, month: 2, day: 60, kind: 'payout', amountSilver: -100, paymentId: 'kc-pay-1', coinsCents: 100 },
    'garbage',
  ]);
  check('3: hydrate keeps valid lines and drops malformed ones',
    cleaned.length === 2 && cleaned[0].kind === 'levy' && cleaned[1].kind === 'payout',
    JSON.stringify(cleaned));
  check('3: hydrate of nothing is an empty book',
    sanitizeScenarioFundLinesOnHydrate(undefined).length === 0);
}

console.log(`\nSCENARIO-FUND SUITE: pass=${pass} fail=${fail}`);
if (fail > 0) {
  console.log(`FAILURES: ${failures.join(' | ')}`);
  process.exit(1);
}
