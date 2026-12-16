// V3.284 capped market ingress (staged): pure cap mirror + rules text.
// Emulator proof: tests/emulator/market-two-account-test.mjs ran
// 20/20 against these rules on 2026-12-15 (see
// docs/audits/2026-12-15-market-emulator-proof.md). That proves
// staged enforcement locally; it does NOT prove published
// enforcement. Client flag stays closed, marketOpen stays false.
import { readFileSync } from 'node:fs';
import {
  MARKET_DEPOSIT_SILVER_PER_DAY, MARKET_DEPOSIT_STOCK_PER_DAY,
  depositAllowance, depositFee, depositNet, depositWithinCap,
} from '../src/net/marketDepositCap';
import { SHARED_MARKET_INGRESS_CLOSED } from '../src/net/auditSecurity';
import { GAME_VERSION } from '../src/game/updateGuard';

let pass = 0, fail = 0;
const check = (name: string, ok: boolean, extra = '') => {
  if (ok) { pass++; } else { fail++; console.log('FAIL', name, extra); }
};
const rules = readFileSync(new URL('../firestore.rules', import.meta.url), 'utf8');
const manifest = JSON.parse(readFileSync(new URL('../docs/audits/firestore-rules-release.json', import.meta.url), 'utf8'));

check('version stamp', /^V3\.\d+$/.test(GAME_VERSION), GAME_VERSION);
check('client ingress open after emulator+publish (V3.290)', SHARED_MARKET_INGRESS_CLOSED === false);
check('manifest marketOpen true under published rules, candidate unpublished (V3.351)', manifest.marketOpen === true && manifest.status === 'candidate-unpublished-visa-origin+referral' && manifest.publishedRulesSha256 !== manifest.repoRulesSha256);
check('caps derived: 7500 silver, 240 stock', MARKET_DEPOSIT_SILVER_PER_DAY === 7500 && MARKET_DEPOSIT_STOCK_PER_DAY === 240);
check('fee 5%: net+fee=gross', depositNet(7500) === 7125 && depositFee(7500) === 375 && depositNet(240) === 228);

// New account: one day allowance only.
check('new account silver at cap ok', depositWithinCap(null, 'silver', 7500, 20000));
check('new account silver above cap refused', !depositWithinCap(null, 'silver', 7501, 20000));
check('new account stock at cap ok', depositWithinCap(null, 'stock', 240, 20000));
check('new account stock above cap refused', !depositWithinCap(null, 'stock', 241, 20000));
// Repeat same day cannot double.
const day1 = { firstSeenDay: 20000, lastDepositDay: 20000, daySilver: 7500, dayStock: 240, totalSilver: 7500, totalStock: 240, depositCount: 2 };
check('repeat same-day silver refused (no doubling)', !depositWithinCap(day1, 'silver', 20, 20000));
check('repeat same-day stock refused', !depositWithinCap(day1, 'stock', 20, 20000));
// Next server day: one more day of allowance, lifetime bound holds.
check('next day silver allowed again', depositWithinCap(day1, 'silver', 7500, 20001));
check('allowance grows with server age only', depositAllowance(7500, 20000, 20000) === 7500 && depositAllowance(7500, 20000, 20009) === 75000);
const forged = { ...day1, totalSilver: 75000 };
check('lifetime total above age allowance refused', !depositWithinCap(forged, 'silver', 20, 20001));

// Rules encode the same caps from server facts only.
for (const needle of [
  'match /marketDepositLedger/{uid}',
  "'firstSeenDay': serverEpochDay()",
  'd.totalSilver <= 7500 * (serverEpochDay() - d.firstSeenDay + 1)',
  'd.totalStock <= 240 * (serverEpochDay() - d.firstSeenDay + 1)',
  'isIntInRange(d.daySilver, 0, 7500)',
  'isIntInRange(d.dayStock, 0, 240)',
  "request.resource.data.kind in [\n          'depositSilver', 'depositStock',",
  'depositLedgerDeltaOk(zeroDepositLedger(uid),',
  "getAfter(depositLedgerPath(request.auth.uid)).data.get('lastReceiptId', '') == receiptId",
  "r.palaceGetsSilver == r.amountSilver - r.amountSilver * 95 / 100",
  "r.palaceGetsSilver == r.qty - r.qty * 95 / 100",
  'allow get: if isOwner(uid);',
]) check(`rules: ${needle.slice(0, 48)}`, rules.includes(needle));
check('rules: firstSeenDay immutable on update',
  rules.includes('request.resource.data.firstSeenDay == resource.data.firstSeenDay'));
check('rules: deposit ledger delete denied', /marketDepositLedger[\s\S]{0,900}allow delete: if false;/.test(rules));

console.log(`\n${pass} passed, ${fail} failed`);
if (fail > 0) process.exit(1);
