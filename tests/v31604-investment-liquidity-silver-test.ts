// V3.1604 — investment-request finance lines floored the
// founder's purse to whole gold: the purse line named
// «19 ذهب و99.5 فضة» (V3.1546), while the liquidity and
// net-worth lines directly below named only «19 ذهب» because
// AdvisorOverlay passed whole-gold purseGold and
// citizenFinanceView / the finance lines floored again.
import { readFileSync } from 'node:fs';
import { createFreshGameState, gameReducer } from '../src/game/gameState';
import * as investmentFinance from '../src/game/investmentFinance';
import { investmentRequestFinanceLinesAr } from '../src/game/citizenInvestmentView';
import { checkGrammar } from '../src/game/grammarGate';
import { GAME_VERSION } from '../src/game/updateGuard';

let pass = 0, fail = 0;
const ok = (n: string, c: boolean, d = '') => {
  c ? pass++ : fail++;
  console.log(`${c ? 'PASS' : 'FAIL'} ${n}${c ? '' : ' ' + d}`);
};

ok('version bumped', Number(GAME_VERSION.split('.')[1]) >= 1604, GAME_VERSION);
const runTests = readFileSync('scripts/run-tests.mjs', 'utf8');
ok('guard in curated list',
  runTests.includes("'tests/v31604-investment-liquidity-silver-test.ts'"));

const purseExactGold = (investmentFinance as any).purseExactGold;
ok('exact purse keeps half silver',
  typeof purseExactGold === 'function' &&
    Math.abs(purseExactGold({ wealth: 19, wageSilver: 99.5 }) - 19.995) < 1e-9,
  String(purseExactGold?.({ wealth: 19, wageSilver: 99.5 })));
ok('forged purse silver clamped at fraction cap',
  typeof purseExactGold === 'function' &&
    Math.abs(purseExactGold({ wealth: 19, wageSilver: 5000 }) - 19.995) < 1e-9,
  String(purseExactGold?.({ wealth: 19, wageSilver: 5000 })));
ok('silver-only purse stays silver',
  typeof purseExactGold === 'function' &&
    Math.abs(purseExactGold({ wealth: 0, wageSilver: 99.5 }) - 0.995) < 1e-9,
  String(purseExactGold?.({ wealth: 0, wageSilver: 99.5 })));

const contract: any = {
  id: 'fin-silver', kind: 'qard_hasan', founderId: 7,
  partnerCitizenId: null, cubeId: 1, amountGold: 5,
  outstandingGold: 5, paidGold: 0, sharePct: 0, marginGold: 0,
  startMonth: 0, deferredMonths: 0, status: 'active',
};
const view = investmentFinance.citizenFinanceView({
  citizenId: 7, liquidityGold: 19.995, capitalGold: 0,
  contracts: [contract],
});
ok('finance view keeps exact liquidity',
  Math.abs(view.liquidityGold - 19.995) < 1e-9, JSON.stringify(view));
ok('finance view keeps exact net worth',
  Math.abs(view.netWorthGold - 14.995) < 1e-9, JSON.stringify(view));

const lines = investmentRequestFinanceLinesAr(view);
ok('liquidity line names gold and silver',
  lines.some((l) => l.includes('معاه الآن 19 ذهب و99.5 فضة')),
  JSON.stringify(lines));
ok('net worth line names gold and silver',
  lines.some((l) => l.includes('كل ما يملكه 14 ذهب و99.5 فضة')),
  JSON.stringify(lines));
ok('debt line still named',
  lines.some((l) => l.includes('عليه تمويل 5 ذهب')),
  JSON.stringify(lines));

const silverOnly = investmentRequestFinanceLinesAr({
  liquidityGold: 0.995, netWorthGold: 0.995, outstandingGold: 0,
});
ok('silver-only liquidity not zero gold',
  silverOnly.some((l) => l.includes('معاه الآن 99.5 فضة')) &&
    !silverOnly.some((l) => l.includes('0 ذهب')),
  JSON.stringify(silverOnly));

const advisor = readFileSync('src/components/AdvisorOverlay.tsx', 'utf8');
ok('advisor passes exact purse to finance view',
  advisor.includes('purseExactGold(applicant)'));
ok('advisor fallback keeps row purse silver',
  advisor.includes('row.purseGold + row.purseSilver / 100'));

for (const line of [...lines, ...silverOnly]) {
  ok('finance line under 12 words',
    line.split(/\s+/).filter(Boolean).length < 12, line);
  ok('finance line grammar gate passes', checkGrammar(line).pass, line);
}

let sim: any = createFreshGameState(1_700_000_000_000, 4242);
for (let i = 0; i < 60; i++) sim = gameReducer(sim, { type: 'TICK' });
ok('60-tick simulation sound',
  sim.satisfaction >= 0 && sim.satisfaction <= 100);

console.log(`\n==== V31604 RESULT: ${pass} passed, ${fail} failed ====`);
if (fail > 0) process.exit(1);
