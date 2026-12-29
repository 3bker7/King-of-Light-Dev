// V3.920 — bank source/istisna terms declared, claim disproven.
// Qard hasan source is the People's Palace, not the People's Bank;
// istisna is construction finance with 25% self-contribution and
// collateral above 500 gold. Face already declares all of it; pin by
// execution so no face ever promises a bank loan or full financing.
// No economy numbers changed.
import { readFileSync } from 'node:fs';
import { bankRequestSourceRepaymentView } from '../src/game/bankView';
import {
  ISTISNA_COLLATERAL_THRESHOLD_GOLD,
  ISTISNA_SELF_CONTRIBUTION_PERCENT,
} from '../src/game/constants';
import { GAME_VERSION } from '../src/game/updateGuard';

let failures = 0;
function ok(cond: boolean, label: string, extra?: unknown): void {
  if (cond) console.log(`  ok — ${label}`);
  else { failures++; console.error(`  FAIL — ${label}`, extra ?? ''); }
}

ok(Number(GAME_VERSION.replace('V3.', '')) >= 920, `version at least V3.920 (${GAME_VERSION})`);

// Execution: constants are the declared terms.
ok(ISTISNA_SELF_CONTRIBUTION_PERCENT === 25, 'istisna self-contribution 25%');
ok(ISTISNA_COLLATERAL_THRESHOLD_GOLD === 500, 'istisna collateral above 500');

// Execution: the bank view lines declare source and terms.
const view = bankRequestSourceRepaymentView({
  bankTrust: 50,
  palaceOfPeople: { gold: 1000 },
  peoplesBank: { gold: 2000, portfolio: {}, silver: 0 },
  bankLoans: [],
  constructionIstisna: { status: 'none', repayable: 0, paidSoFar: 0, deferredDue: 0, monthsElapsed: 0 },
  inflationIndex: 1,
  cubes: [],
  prices: {},
  totalMonths: 1,
  lastMonthStats: null,
} as never);
const lines = view.linesAr.join('\n');
ok(lines.includes('القرض من القصر، مش البنك'), 'face: loan from palace, not bank');
ok(lines.includes('مش بنك الشعب ومش ذهب من العدم'), 'face: not bank, not minted');
ok(lines.includes('تدفع 25٪ من مالك الأول'), 'face: 25% self first');
ok(lines.includes('فوق 500 ذهب يرهن أصل'), 'face: collateral above 500');
ok(lines.includes('تمويل بناء بس، مش نقد'), 'face: construction finance, not cash');
ok(!lines.includes('تمويل كامل'), 'face: never promises full financing');

// Execution source: loan refusal names the palace as lender.
const bankSrc = readFileSync(new URL('../src/game/bank.ts', import.meta.url), 'utf8');
ok(bankSrc.includes('أقل قرض حسن بقصر الشعب'), 'engine: qard hasan at the palace');
ok(!bankSrc.includes('قرض حسن ببنك الشعب'), 'engine: never qard hasan at the bank');

// Face wiring: overlay renders this view.
const overlay = readFileSync(
  new URL('../src/components/BankOverlay.tsx', import.meta.url), 'utf8');
ok(overlay.includes('bankRequestSourceRepaymentView(state)'),
  'face: bank overlay renders the declared view');

if (failures) { console.error(`${failures} failure(s)`); process.exit(1); }
console.log('v3920 bank source/istisna terms pin: all ok');
