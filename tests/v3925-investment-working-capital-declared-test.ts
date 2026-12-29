// V3.925 — citizen-investment working capital declared on the face.
// Claim checked by execution: working capital is not prefunded and
// forms from sales; financing covers only the land+project deficit,
// never the founder's reserve. Disproven as a face defect: the
// advisor/inspector investment lines already declare this literally,
// and investmentFundingView caps financing at the asset value even
// when the ask exceeds it. No economy numbers changed.
import { readFileSync } from 'node:fs';
import { investmentFundingView } from '../src/game/investmentFinance';
import { citizenInvestmentFinancingProjectContractView } from '../src/game/citizenInvestmentView';
import { createFreshGameState } from '../src/game/gameState';
import { GAME_VERSION } from '../src/game/updateGuard';

let failures = 0;
function ok(cond: boolean, label: string, extra?: unknown): void {
  if (cond) console.log(`  ok — ${label}`);
  else { failures++; console.error(`  FAIL — ${label}`, extra ?? ''); }
}
const wordCount = (line: string) =>
  line.split(/\s+/).filter((w) => /[\p{L}\p{N}]/u.test(w)).length;

ok(Number(GAME_VERSION.replace('V3.', '')) >= 925, `version at least V3.925 (${GAME_VERSION})`);

// Execution: an ask above the asset value is capped at land+project;
// reserve and working capital never enter the financed amount.
const view = investmentFundingView({
  landPrice: 100, projectCost: 200, workingCapitalGold: 90,
  reserveGold: 60, planTotal: 450, selfContribution: 0, grantAsk: 999,
});
ok(view.assetGold === 300, 'asset is land+project only', view);
ok(view.financingGold === 300, 'financing capped at asset, reserve/working capital excluded', view);
ok(view.reserveGold === 60 && view.workingCapitalGold === 90, 'reserve and working capital kept separate', view);
ok(view.linesAr.includes('مال التشغيل 90 ذهب مش مموّل مقدمًا'), 'funding view declares working capital not prefunded', view.linesAr);
ok(view.linesAr.includes('ينتظر مبيعات كل شهر'), 'funding view declares it waits for monthly sales', view.linesAr);
ok(view.linesAr.includes('احتياطيه 60 ذهب من ماله، مش للبناء'), 'funding view declares reserve is founder money', view.linesAr);

// Face: advisor/inspector investment lines declare the same limits.
const T0 = 1_700_000_000_000;
const fresh = createFreshGameState(T0, T0, undefined, true, undefined, true);
const face = citizenInvestmentFinancingProjectContractView(fresh as never);
for (const line of [
  'التمويل يغطي عجز الأرض والمشروع بس',
  'الاحتياطي ما بيتموّلش، من مال المؤسس',
  'مال التشغيل مش مموّل مقدمًا؛ من المبيعات',
]) ok(face.linesAr.includes(line), `face declares: ${line}`, face.linesAr);
ok(!face.linesAr.some((l) => l.includes('سيولة تشغيل كاملة')), 'face promises no full operating liquidity');
ok(face.linesAr.every((l) => wordCount(l) < 12), 'all investment face lines under 12 words',
  face.linesAr.filter((l) => wordCount(l) >= 12));

// Rendered line-by-line in both homes, not assembled into one block.
for (const file of ['src/components/AdvisorOverlay.tsx', 'src/components/Inspector.tsx']) {
  const src = readFileSync(file, 'utf8');
  ok(src.includes('investmentView.linesAr.map'), `${file} renders investment lines individually`);
}

if (failures) { console.error(`v3925: ${failures} failure(s)`); process.exit(1); }
console.log('v3925: all ok');
