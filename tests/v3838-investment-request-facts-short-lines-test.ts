// V3.838 — investment request cards: plan facts, founder finance and
// the inspector purse line were joined into long visual lines past
// احمد's under-12 law (2026-12-17).
import { readFileSync } from 'node:fs';
import {
  investmentRequestFactsLinesAr,
  investmentRequestFinanceLinesAr,
  investmentRequestInspectorLinesAr,
} from '../src/game/citizenInvestmentView';

let pass = 0, fail = 0;
const check = (n: string, c: boolean, d = '') => {
  c ? pass++ : fail++;
  console.log(`${c ? 'PASS' : 'FAIL'}  ${n} ${c ? '' : d}`);
};
const read = (p: string) => readFileSync(new URL(`../${p}`, import.meta.url), 'utf8');
const words = (s: string) => s.trim().split(/\s+/).filter(Boolean).length;

const facts = investmentRequestFactsLinesAr({
  landPriceGold: 14, projectCostGold: 60, workingCapitalGold: 28,
  reserveGold: 7, purseGold: 72, financingGold: 31, treasuryGold: 2145,
});
check('plan facts are separate lines', facts.length >= 7, JSON.stringify(facts));
check('every plan fact line under 12 words', facts.every((l) => words(l) < 12), JSON.stringify(facts));
check('plan parts named separately',
  facts.some((l) => l.includes('الأرض 14')) &&
  facts.some((l) => l.includes('المشروع 60')) &&
  facts.some((l) => l.includes('مال تشغيل 28')) &&
  facts.some((l) => l.includes('احتياطي 7')) &&
  facts.some((l) => l.includes('معاه 72')) &&
  facts.some((l) => l.includes('ينقصه تمويل 31')) &&
  facts.some((l) => l.includes('الخزينة 2145')),
  JSON.stringify(facts));

const financeDebt = investmentRequestFinanceLinesAr({
  liquidityGold: 72, netWorthGold: 96, outstandingGold: 12,
});
check('finance facts separate with debt', financeDebt.length === 3 &&
  financeDebt.every((l) => words(l) < 12) &&
  financeDebt.some((l) => l.includes('عليه تمويل 12')),
  JSON.stringify(financeDebt));
const financeClean = investmentRequestFinanceLinesAr({
  liquidityGold: 72, netWorthGold: 96, outstandingGold: 0,
});
check('finance facts separate without debt', financeClean.length === 3 &&
  financeClean.every((l) => words(l) < 12) &&
  financeClean.some((l) => l.includes('لا دين تمويل عليه')),
  JSON.stringify(financeClean));

const inspector = investmentRequestInspectorLinesAr({
  purseGold: 72, landPriceGold: 14, projectCostGold: 60, crewNeeded: 2,
});
check('inspector facts are separate lines', inspector.length >= 4, JSON.stringify(inspector));
check('every inspector line under 12 words', inspector.every((l) => words(l) < 12), JSON.stringify(inspector));
check('inspector parts named separately',
  inspector.some((l) => l.includes('معاه دلوقتي 72')) &&
  inspector.some((l) => l.includes('الأرض والمشروع 74')) &&
  inspector.some((l) => l.includes('الطاقم 2')),
  JSON.stringify(inspector));

const adv = read('src/components/AdvisorOverlay.tsx');
check('advisor renders request fact lines', adv.includes('investmentRequestFactsLinesAr'));
check('advisor renders finance lines', adv.includes('investmentRequestFinanceLinesAr'));
check('old joined advisor fact sentence gone', !adv.includes('ينقصه تمويل {grantAsk}'));
const insp = read('src/components/Inspector.tsx');
check('inspector renders request fact lines', insp.includes('investmentRequestInspectorLinesAr'));
check('old joined inspector sentence gone', !insp.includes('معاه دلوقتي:'));

console.log(`\n${pass} passed, ${fail} failed`);
process.exit(fail ? 1 : 0);
