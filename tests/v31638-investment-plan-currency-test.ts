// V3.1638 — investment plan lines left gold bare: funding view
// «منه {founder} من المؤسس و{financing} تمويل» named neither
// amount while sibling lines name «ذهب»; nearest-candidate lines
// «الأرض {land} + المشروع {project}» and «مال تشغيل {wc} +
// احتياطي {reserve}» named neither while plan total and grant
// below them name «ذهب». Name gold on all six. Display only,
// no economy number changed.
import { readFileSync } from 'node:fs';
import { investmentFundingView } from '../src/game/investmentFinance';
import { investmentOutlookNearestLinesAr } from '../src/game/privateLand';
import { investmentRequestInspectorLinesAr } from '../src/game/citizenInvestmentView';
import { readFileSync as readSrc } from 'node:fs';
import { createFreshGameState, gameReducer } from '../src/game/gameState';
import { GAME_VERSION } from '../src/game/updateGuard';

let pass = 0, fail = 0;
const ok = (n: string, c: boolean, d = '') => {
  c ? pass++ : fail++;
  console.log(`${c ? 'PASS' : 'FAIL'} ${n}${c ? '' : ' ' + d}`);
};

ok('version bumped', Number(GAME_VERSION.split('.')[1]) >= 1638, GAME_VERSION);
const runTests = readFileSync('scripts/run-tests.mjs', 'utf8');
ok('guard in curated list',
  runTests.includes("'tests/v31638-investment-plan-currency-test.ts'"));

const fund = investmentFundingView({
  landPrice: 10, projectCost: 90, workingCapitalGold: 30,
  reserveGold: 20, planTotal: 150, selfContribution: 100, grantAsk: 50,
} as never);
ok('funding split names founder gold',
  fund.linesAr.some((l) => l.includes('منه 50 ذهب من المؤسس')),
  fund.lineAr);
ok('funding split names financing gold',
  fund.linesAr.some((l) => l.includes('و50 ذهب تمويل')),
  fund.lineAr);

const lines = investmentOutlookNearestLinesAr({
  citizenId: 1, name: 'أ', themeId: 'bakery', wealth: 100,
  wealthExactGold: 100, gateGold: 100, remainingGold: 0,
  remainingExactGold: 0, progressPct: 100, landPrice: 10,
  projectCost: 90, reserveGold: 20, workingCapitalGold: 30,
  planTotal: 150, grantAsk: 50, practiceMonths: 12,
  eligibleNow: true, blockerAr: '', blockerLinesAr: [],
} as never);
ok('nearest names land gold',
  lines.some((l) => l.includes('الأرض 10 ذهب')), lines.join(' | '));
ok('nearest names project gold',
  lines.some((l) => l.includes('المشروع 90 ذهب')), lines.join(' | '));
ok('nearest names working capital gold',
  lines.some((l) => l.includes('مال تشغيل 30 ذهب')), lines.join(' | '));
ok('nearest names reserve gold',
  lines.some((l) => l.includes('احتياطي 20 ذهب')), lines.join(' | '));

const insp = investmentRequestInspectorLinesAr({
  purseGold: 100, purseSilver: 0, landPriceGold: 10,
  projectCostGold: 90, crewNeeded: 2,
});
ok('inspector names land gold',
  insp.some((l) => l.includes('الأرض 10 ذهب')), insp.join(' | '));
ok('inspector names project gold',
  insp.some((l) => l.includes('المشروع 90 ذهب')), insp.join(' | '));

const alertsSrc = readSrc('src/game/buildingAlerts.ts', 'utf8');
ok('applicant alert names land/project gold',
  alertsSrc.includes('الأرض ${req.price} ذهب + المشروع ${projectCost} ذهب'));
ok('applicant alert names own gold',
  alertsSrc.includes('يمتلك ${req.selfContribution} ذهب'));

for (const line of [...fund.linesAr, ...lines, ...insp])
  ok(`line under 12 words: ${line}`,
    line.trim().split(/\s+/).length < 12, line);

let s = createFreshGameState(Date.UTC(2026, 11, 20, 12), 4242);
for (let i = 0; i < 60; i++) s = gameReducer(s, { type: 'TICK' } as never);
ok('60 ticks sound', Number.isFinite(s.gold) && s.population >= 0,
  `${s.gold}/${s.population}`);

console.log(`\n${pass} pass, ${fail} fail`);
if (fail > 0) process.exit(1);
