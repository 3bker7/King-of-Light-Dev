// V3.1611 — advisor investment-outlook purse face: «معاه/ينقصه»
// named whole gold only, so a citizen with 19 gold + 99.5 silver
// facing a 20-gold gate read «ينقصه 1 ذهب» while the exact
// shortfall is 0.5 silver. The outlook now carries the exact
// purse (purseExactGold, V3.1604) and names gold/silver exactly
// via formatGoldAmountAr; the whole-gold eligibility gate
// (remainingGold, pinned by v361/v3262) is untouched.
import { readFileSync } from 'node:fs';
import { createFreshGameState, gameReducer } from '../src/game/gameState';
import {
  deriveInvestmentOutlook,
  investmentOutlookNearestLinesAr,
  type InvestmentOutlookNearest,
} from '../src/game/privateLand';
import { GAME_VERSION } from '../src/game/updateGuard';

let pass = 0, fail = 0;
const ok = (n: string, c: boolean, d = '') => {
  c ? pass++ : fail++;
  console.log(`${c ? 'PASS' : 'FAIL'} ${n}${c ? '' : ' ' + d}`);
};

ok('version bumped', Number(GAME_VERSION.split('.')[1]) >= 1611, GAME_VERSION);
const runTests = readFileSync('scripts/run-tests.mjs', 'utf8');
ok('guard in curated list',
  runTests.includes("'tests/v31611-investment-outlook-purse-silver-test.ts'"));

const nearest = (over: Partial<InvestmentOutlookNearest>): InvestmentOutlookNearest => ({
  citizenId: 1, name: 'مواطن', themeId: 'wheat_farm',
  wealth: 19, wealthExactGold: 19.995,
  gateGold: 20, remainingGold: 1, remainingExactGold: 0.005,
  progressPct: 95, landPrice: 10, projectCost: 31,
  reserveGold: 20, workingCapitalGold: 42, planTotal: 103,
  grantAsk: 41, practiceMonths: 6, eligibleNow: false,
  blockerAr: '', blockerLinesAr: [], ...over,
});

// The documented defect: 19 gold + 99.5 silver, gate 20.
{
  const lines = investmentOutlookNearestLinesAr(nearest({}));
  ok('exact purse named gold/silver',
    lines.includes('معاه 19 ذهب و99.5 فضة من 20 ذهب.'), lines.join(' | '));
  ok('exact shortfall is 0.5 silver, not 1 gold',
    lines.includes('ينقصه 0.5 فضة.'), lines.join(' | '));
}
// Silver-only purse stays silver; shortfall keeps its half silver.
{
  const lines = investmentOutlookNearestLinesAr(nearest({
    wealth: 0, wealthExactGold: 0.995,
    remainingGold: 20, remainingExactGold: 19.005,
  }));
  ok('silver-only purse named silver',
    lines.includes('معاه 99.5 فضة من 20 ذهب.'), lines.join(' | '));
  ok('silver-only shortfall exact',
    lines.includes('ينقصه 19 ذهب و0.5 فضة.'), lines.join(' | '));
}
// Reached gate still reads reached, never a zero shortfall.
{
  const lines = investmentOutlookNearestLinesAr(nearest({
    wealth: 20, wealthExactGold: 20,
    remainingGold: 0, remainingExactGold: 0,
  }));
  ok('reached gate reads reached',
    lines.includes('بلغ المطلوب بنفسه.'), lines.join(' | '));
}

// Integration: seed-3 cheapest gate is 47 (reserve 20 + 65% of 41).
// 46 gold + 99.5 silver is 0.5 silver short exactly, while the
// whole-gold gate still counts 1 and eligibility stays false.
const fresh: any = createFreshGameState(3);
const outlookFor = (over: any) => deriveInvestmentOutlook({
  cubes: fresh.cubes,
  citizens: [{
    ...fresh.citizens[0], id: 777, name: 'مواطن', wealth: 46,
    wageSilver: 99.5, birthMonth: 30, skills: { shop: 6 },
    traits: { ...fresh.citizens[0].traits, ambition: 'balanced' },
    ...over,
  }],
  landRequests: [], totalMonths: 60, prices: fresh.prices,
}).nearest;
{
  const n: any = outlookFor({});
  ok('outlook gate is the real 47', n?.gateGold === 47, JSON.stringify(n));
  ok('whole-gold gate untouched (wealth 46, remaining 1, not eligible)',
    n?.wealth === 46 && n?.remainingGold === 1 && n?.eligibleNow === false,
    JSON.stringify(n));
  ok('exact purse carried (46.995)',
    Math.abs((n?.wealthExactGold ?? 0) - 46.995) < 1e-9, JSON.stringify(n));
  ok('exact remaining carried (0.005)',
    Math.abs((n?.remainingExactGold ?? 0) - 0.005) < 1e-9, JSON.stringify(n));
  const lines = n ? investmentOutlookNearestLinesAr(n) : [];
  ok('outlook line names exact purse',
    lines.includes('معاه 46 ذهب و99.5 فضة من 47 ذهب.'), lines.join(' | '));
  ok('outlook line names 0.5 silver short',
    lines.includes('ينقصه 0.5 فضة.'), lines.join(' | '));
  ok('blocker names 0.5 silver short, not 1 gold',
    (n?.blockerAr ?? '').includes('ينقصه 0.5 فضة ليبلغ'),
    n?.blockerAr);
  for (const line of [...lines, ...(n?.blockerLinesAr ?? [])]) {
    ok('line under 12 words',
      line.split(/\s+/).filter(Boolean).length < 12, line);
  }
}
// Forged silver clamps at the 99.5 fraction cap; NaN is zero.
{
  const forged: any = outlookFor({ wageSilver: 5000 });
  ok('forged wageSilver clamped to 99.5 exact',
    Math.abs((forged?.wealthExactGold ?? 0) - 46.995) < 1e-9,
    JSON.stringify(forged));
  const nan: any = outlookFor({ wageSilver: NaN });
  ok('NaN wageSilver exact purse is whole gold',
    nan?.wealthExactGold === 46 && nan?.remainingExactGold === 1,
    JSON.stringify(nan));
  const lines = nan ? investmentOutlookNearestLinesAr(nan) : [];
  ok('NaN shortfall reads 1 gold exactly',
    lines.includes('ينقصه 1 ذهب.'), lines.join(' | '));
}

let sim: any = createFreshGameState(1_700_000_000_000, 4242);
for (let i = 0; i < 60; i++) sim = gameReducer(sim, { type: 'TICK' });
ok('60-tick simulation sound',
  sim.satisfaction >= 0 && sim.satisfaction <= 100);

console.log(`\n==== V31611 RESULT: ${pass} passed, ${fail} failed ====`);
if (fail > 0) process.exit(1);
