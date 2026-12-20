// V3.1545 — citizens carry wageSilver purses settling in
// half-silver steps to 99.5 beside whole-gold wealth, but the
// gold-ledger balance line and the stars economy line named
// citizen wealth from whole gold alone: ten citizens holding
// 99.5 silver each read "0 gold" while 9 gold 95 silver sat in
// their purses, under a face claiming exact silver.
import { readFileSync } from 'node:fs';
import { goldLedgerMovementBalanceReasonView } from '../src/game/goldLedgerView';
import { kingdomStars } from '../src/game/hudDetails';
import { createFreshGameState, gameReducer } from '../src/game/gameState';
import { GAME_VERSION } from '../src/game/updateGuard';

let pass = 0, fail = 0;
const ok = (n: string, c: boolean, d = '') => {
  c ? pass++ : fail++;
  console.log(`${c ? 'PASS' : 'FAIL'} ${n}${c ? '' : ' ' + d}`);
};

ok('version bumped', Number(GAME_VERSION.split('.')[1]) >= 1545, GAME_VERSION);
const runTests = readFileSync('scripts/run-tests.mjs', 'utf8');
ok('guard in curated list',
  runTests.includes("'tests/v31545-citizen-wealth-purse-silver-test.ts'"));

const NOW = 1_700_000_000_000;
const s: any = createFreshGameState(NOW, 4242);
for (const c of s.citizens) { c.wealth = 0; c.wageSilver = 99.5; }
s.citizenWealth = 0;
const n = s.citizens.length;
const totalSilver = n * 99.5;
const gold = Math.floor(totalSilver / 100);
const silver = totalSilver - gold * 100;
const silverText = Number.isInteger(silver) ? String(silver) : silver.toFixed(1);
const expected = gold > 0 && silver > 0
  ? `${gold} ذهب و${silverText} فضة`
  : `${silverText} فضة`;

const ledger = goldLedgerMovementBalanceReasonView(s);
ok('ledger names citizen purse silver',
  ledger.linesAr.some((l) => l === `ثروة المواطنين: ${expected}.`),
  ledger.linesAr.find((l) => l.startsWith('ثروة المواطنين')) ?? '');

const stars = kingdomStars(s);
const economy = stars.aspects.find((a) => a.id === 'economy')!;
ok('stars economy names citizen purse silver',
  economy.detailAr.startsWith(`ثروة المواطنين ${expected}،`),
  economy.detailAr);
ok('stars line under 12 words',
  economy.detailAr.split(/\s+/).filter(Boolean).length < 12,
  economy.detailAr);

// Forged purse above the fraction cap is clamped at 99.5.
const forged: any = createFreshGameState(NOW, 4242);
for (const c of forged.citizens) { c.wealth = 1; c.wageSilver = 500; }
forged.citizenWealth = forged.citizens.length;
const forgedLedger = goldLedgerMovementBalanceReasonView(forged);
const forgedTotal = forged.citizens.length * 199.5;
const fGold = Math.floor(forgedTotal / 100);
const fSilver = forgedTotal - fGold * 100;
const fSilverText = Number.isInteger(fSilver) ? String(fSilver) : fSilver.toFixed(1);
ok('forged purse clamped at 99.5',
  forgedLedger.linesAr.some(
    (l) => l === `ثروة المواطنين: ${fGold} ذهب و${fSilverText} فضة.`),
  forgedLedger.linesAr.find((l) => l.startsWith('ثروة المواطنين')) ?? '');

// Whole-gold wealth with empty purses reads as before.
const whole: any = createFreshGameState(NOW, 4242);
for (const c of whole.citizens) { c.wealth = 2; c.wageSilver = 0; }
whole.citizenWealth = whole.citizens.length * 2;
const wholeLedger = goldLedgerMovementBalanceReasonView(whole);
ok('whole wealth unchanged',
  wholeLedger.linesAr.some(
    (l) => l === `ثروة المواطنين: ${whole.citizens.length * 2} ذهب.`),
  wholeLedger.linesAr.find((l) => l.startsWith('ثروة المواطنين')) ?? '');

let t: any = createFreshGameState(NOW, 4242);
for (let i = 0; i < 60; i++) t = gameReducer(t, { type: 'TICK' } as any);
ok('60-tick simulation sound', !!t && Number.isFinite(t.gold));

console.log(`\n==== V31545 RESULT: ${pass} passed, ${fail} failed ====`);
if (fail > 0) process.exit(1);
