// V3.1479 — a financed land request's approve button is the
// qard-hasan form, and it disables when that form is ineligible.
// The inspector card already lists founder approval blockers, but
// treasury-short / treasury-cap qard blockers lived only in the
// advisor alternatives, so this card could show a disabled
// «قبول بقرض حسن» with no reason. Name those real blockers here,
// without repeating founder blockers already on the card.
import { readFileSync } from 'node:fs';
import { createFreshGameState, gameReducer } from '../src/game/gameState';
import * as investmentView from '../src/game/citizenInvestmentView';
import { GAME_VERSION } from '../src/game/updateGuard';

let pass = 0, fail = 0;
const ok = (n: string, c: boolean, d = '') => {
  c ? pass++ : fail++;
  console.log(`${c ? 'PASS' : 'FAIL'} ${n}${c ? '' : ' ' + d}`);
};
const words = (s: unknown) =>
  typeof s === 'string'
    ? s.trim().split(/\s+/).filter(Boolean).length
    : 99;

ok('version bumped', Number(GAME_VERSION.split('.')[1]) >= 1479, GAME_VERSION);
const runTests = readFileSync('scripts/run-tests.mjs', 'utf8');
ok('guard in curated list',
  runTests.includes("'tests/v31479-land-request-qard-block-lines-test.ts'"));

const lines = (investmentView as any).landRequestQardBlockedLinesAr as
  | ((input: {
      financingGold: number;
      approvalBlockersAr: string[];
      qard: { eligible: boolean; blockedAr: string } | null;
    }) => string[])
  | undefined;
ok('qard blocked lines helper exists', typeof lines === 'function');

if (lines) {
  const founderBlocker = 'عنده أرض خاصة؛ واحدة لكل مواطن';
  const treasuryBlocker = 'الخزينة (40) لا تكفي التمويل (75 ذهب)';
  const capBlocker = 'التمويل 75 فوق سقف فائض الخزينة 60';
  const got = lines({
    financingGold: 75,
    approvalBlockersAr: [founderBlocker],
    qard: {
      eligible: false,
      blockedAr: [founderBlocker, treasuryBlocker, capBlocker].join('؛ '),
    },
  });
  console.log('LINES', JSON.stringify(got));
  ok('treasury blocker named', got.includes(treasuryBlocker), JSON.stringify(got));
  ok('treasury-cap blocker named', got.includes(capBlocker), JSON.stringify(got));
  ok('founder blocker not repeated',
    got.length === 2 && !got.some((line) => founderBlocker.includes(line)),
    JSON.stringify(got));
  ok('every line under 12 words', got.every((line) => words(line) < 12), JSON.stringify(got));

  ok('eligible qard stays silent', lines({
    financingGold: 75,
    approvalBlockersAr: [],
    qard: { eligible: true, blockedAr: '' },
  }).length === 0);
  ok('self-financed request stays silent', lines({
    financingGold: 0,
    approvalBlockersAr: [],
    qard: null,
  }).length === 0);
  ok('founder-only block stays with existing card lines', lines({
    financingGold: 75,
    approvalBlockersAr: [founderBlocker],
    qard: { eligible: false, blockedAr: founderBlocker },
  }).length === 0);
}

const inspector = readFileSync('src/components/Inspector.tsx', 'utf8');
ok('inspector renders qard blocked lines',
  inspector.includes('landRequestQardBlockedLinesAr(') &&
  inspector.includes('qardBlockedLines.map'));

function lcg(seed: number): () => number {
  let s = seed >>> 0;
  return () => { s = (s * 1664525 + 1013904223) >>> 0; return s / 4294967296; };
}
let sim: any = createFreshGameState(1_700_000_000_000, 4242, lcg(777));
for (let i = 0; i < 60; i++) sim = gameReducer(sim, { type: 'TICK' });
ok('60-tick simulation sound',
  sim && Number.isFinite(sim.gold) && sim.population >= 0,
  `gold=${sim?.gold} pop=${sim?.population}`);

console.log(`\n${pass} pass, ${fail} fail`);
if (fail > 0) process.exit(1);
