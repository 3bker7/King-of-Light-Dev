// V3.1637 — investment financing alternatives left gold bare:
// crown block «الخزينة ({treasury}) لا تكفي التمويل ({amount}
// ذهب)» named only the amount; the cap line «التمويل {amount}
// فوق سقف فائض الخزينة {cap}» named neither; istisna cost
// «هامش بيع {margin} ثابت» and rich-partner/syndicate cost
// «يدفع {amount} مقابل» left the gold unnamed while sibling
// alternatives name «ذهب». Name gold on all five. Display
// only, no economy number changed.
import { readFileSync } from 'node:fs';
import { computeFinancingAlternatives } from '../src/game/investmentFinance';
import { createFreshGameState, gameReducer } from '../src/game/gameState';
import { GAME_VERSION } from '../src/game/updateGuard';

let pass = 0, fail = 0;
const ok = (n: string, c: boolean, d = '') => {
  c ? pass++ : fail++;
  console.log(`${c ? 'PASS' : 'FAIL'} ${n}${c ? '' : ' ' + d}`);
};

ok('version bumped', Number(GAME_VERSION.split('.')[1]) >= 1637, GAME_VERSION);
const runTests = readFileSync('scripts/run-tests.mjs', 'utf8');
ok('guard in curated list',
  runTests.includes("'tests/v31637-investment-finance-currency-test.ts'"));

const plan = {
  landPrice: 10, projectCost: 90, workingCapitalGold: 30,
  reserveGold: 20, planTotal: 150, selfContribution: 100, grantAsk: 50,
};
const founder: any = { id: 1, name: 'مؤسس', wealth: 100, wealthClass: 'middle' };
const rich: any = { id: 2, name: 'غني', wealth: 400, wealthClass: 'rich' };

const thin = computeFinancingAlternatives({
  plan, treasuryGold: 10, treasuryCapGold: 30,
  citizens: [founder, rich], founderId: 1, reserveGold: 20,
});
const thinBy = Object.fromEntries(thin.map((a: any) => [a.kind, a]));
ok('crown block names treasury gold',
  thinBy.qard_hasan.blockedAr.includes('الخزينة 10 ذهب لا تكفي التمويل 50 ذهب'),
  thinBy.qard_hasan.blockedAr);
ok('cap line names gold on amount and cap',
  thinBy.qard_hasan.blockedAr.includes('التمويل 50 ذهب فوق سقف فائض الخزينة 30 ذهب'),
  thinBy.qard_hasan.blockedAr);
ok('istisna cost names margin gold',
  /هامش بيع \d+ ذهب ثابت/.test(thinBy.istisna.costAr), thinBy.istisna.costAr);
ok('rich partner cost names gold',
  thinBy.rich_musharaka.costAr.includes('يدفع 50 ذهب مقابل'),
  thinBy.rich_musharaka.costAr);

const synd = computeFinancingAlternatives({
  plan, treasuryGold: 500,
  citizens: [founder,
    { id: 3, name: 'أ', wealth: 60, wealthClass: 'rich' } as any,
    { id: 4, name: 'ب', wealth: 60, wealthClass: 'rich' } as any],
  founderId: 1, reserveGold: 20,
});
const syndRich = synd.find((a: any) => a.kind === 'rich_musharaka') as any;
ok('syndicate cost names gold',
  syndRich.costAr.includes('يدفعان 50 ذهب مقابل'), syndRich.costAr);

for (const line of [
  thinBy.qard_hasan.blockedAr, thinBy.istisna.costAr,
  thinBy.rich_musharaka.costAr, syndRich.costAr,
]) for (const part of line.split(/[؛\n]/))
  ok(`line under 12 words: ${part.trim()}`,
    part.trim().split(/\s+/).length < 12, part);

let s = createFreshGameState(Date.UTC(2026, 11, 20, 12), 4242);
for (let i = 0; i < 60; i++) s = gameReducer(s, { type: 'TICK' } as never);
ok('60 ticks sound', Number.isFinite(s.gold) && s.population >= 0,
  `${s.gold}/${s.population}`);

console.log(`\n${pass} pass, ${fail} fail`);
if (fail > 0) process.exit(1);
