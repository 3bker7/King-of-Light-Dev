// V3.1620 — the bank request/source/repayment view (shown at the
// top of BankOverlay) added palace and People's Bank silver raw:
// a forged 9000 silver read as +90 gold of invented money, NaN
// silver poisoned the line, and negative silver subtracted gold
// that was never there. Other faces of the same wallets already
// clamp through treasuryExactGold (V3.1613/V3.1617); this view now
// does too. Display only; no gate or frozen-economy number changes.
import { readFileSync } from 'node:fs';
import { createFreshGameState, gameReducer } from '../src/game/gameState';
import { bankRequestSourceRepaymentView } from '../src/game/bankView';
import { GAME_VERSION } from '../src/game/updateGuard';

let pass = 0, fail = 0;
const ok = (n: string, c: boolean, d = '') => {
  c ? pass++ : fail++;
  console.log(`${c ? 'PASS' : 'FAIL'} ${n}${c ? '' : ' ' + d}`);
};
const words = (s: string) => s.trim().split(/\s+/).filter(Boolean).length;

ok('version bumped', Number(GAME_VERSION.split('.')[1]) >= 1620, GAME_VERSION);
const runTests = readFileSync('scripts/run-tests.mjs', 'utf8');
ok('guard in curated list',
  runTests.includes("'tests/v31620-bankview-palace-bank-silver-test.ts'"));

const src = readFileSync('src/game/bankView.ts', 'utf8');
ok('no raw palace silver', !src.includes('(state.palaceOfPeople.silver ?? 0) / 100'));
ok('no raw bank silver', !src.includes('(state.peoplesBank.silver ?? 0) / 100'));
ok('exact helper used', src.includes('treasuryExactGold'));

const lineFor = (mutate: (s: any) => void, prefix: string) => {
  const s: any = createFreshGameState(1_700_000_000_000, 4242);
  mutate(s);
  const view = bankRequestSourceRepaymentView(s);
  return view.linesAr.find((l) => l.startsWith(prefix)) ?? 'MISSING';
};

// Real half silver kept and named gold/silver on both lines.
ok('palace half silver named',
  lineFor((s) => { s.palaceOfPeople.gold = 19; s.palaceOfPeople.silver = 99.5; },
    'ذهب قصر الشعب') === 'ذهب قصر الشعب 19 ذهب و99.5 فضة',
  lineFor((s) => { s.palaceOfPeople.gold = 19; s.palaceOfPeople.silver = 99.5; },
    'ذهب قصر الشعب'));
ok('bank half silver named',
  lineFor((s) => { s.peoplesBank.gold = 19; s.peoplesBank.silver = 99.5; },
    'ذهب بنك الشعب') === 'ذهب بنك الشعب 19 ذهب و99.5 فضة',
  lineFor((s) => { s.peoplesBank.gold = 19; s.peoplesBank.silver = 99.5; },
    'ذهب بنك الشعب'));
ok('palace silver only named silver',
  lineFor((s) => { s.palaceOfPeople.gold = 0; s.palaceOfPeople.silver = 99.5; },
    'ذهب قصر الشعب') === 'ذهب قصر الشعب 99.5 فضة');

// Forged silver never invents or destroys money on the face.
ok('forged palace silver clamped',
  lineFor((s) => { s.palaceOfPeople.gold = 19; s.palaceOfPeople.silver = 9000; },
    'ذهب قصر الشعب') === 'ذهب قصر الشعب 19 ذهب و99.5 فضة',
  lineFor((s) => { s.palaceOfPeople.gold = 19; s.palaceOfPeople.silver = 9000; },
    'ذهب قصر الشعب'));
ok('forged bank silver clamped',
  lineFor((s) => { s.peoplesBank.gold = 19; s.peoplesBank.silver = 9000; },
    'ذهب بنك الشعب') === 'ذهب بنك الشعب 19 ذهب و99.5 فضة',
  lineFor((s) => { s.peoplesBank.gold = 19; s.peoplesBank.silver = 9000; },
    'ذهب بنك الشعب'));
ok('nan palace silver zero',
  lineFor((s) => { s.palaceOfPeople.gold = 19; s.palaceOfPeople.silver = NaN; },
    'ذهب قصر الشعب') === 'ذهب قصر الشعب 19 ذهب',
  lineFor((s) => { s.palaceOfPeople.gold = 19; s.palaceOfPeople.silver = NaN; },
    'ذهب قصر الشعب'));
ok('nan bank silver zero',
  lineFor((s) => { s.peoplesBank.gold = 19; s.peoplesBank.silver = NaN; },
    'ذهب بنك الشعب') === 'ذهب بنك الشعب 19 ذهب',
  lineFor((s) => { s.peoplesBank.gold = 19; s.peoplesBank.silver = NaN; },
    'ذهب بنك الشعب'));
ok('negative palace silver zero',
  lineFor((s) => { s.palaceOfPeople.gold = 19; s.palaceOfPeople.silver = -5000; },
    'ذهب قصر الشعب') === 'ذهب قصر الشعب 19 ذهب',
  lineFor((s) => { s.palaceOfPeople.gold = 19; s.palaceOfPeople.silver = -5000; },
    'ذهب قصر الشعب'));
ok('negative bank silver zero',
  lineFor((s) => { s.peoplesBank.gold = 19; s.peoplesBank.silver = -5000; },
    'ذهب بنك الشعب') === 'ذهب بنك الشعب 19 ذهب',
  lineFor((s) => { s.peoplesBank.gold = 19; s.peoplesBank.silver = -5000; },
    'ذهب بنك الشعب'));

ok('lines under 12 words',
  words('ذهب قصر الشعب 19 ذهب و99.5 فضة') < 12 &&
  words('ذهب بنك الشعب 19 ذهب و99.5 فضة') < 12);

let sim: any = createFreshGameState(1_700_000_000_000, 4242);
for (let i = 0; i < 60; i++) sim = gameReducer(sim, { type: 'TICK' });
ok('60-tick simulation sound',
  sim.satisfaction >= 0 && sim.satisfaction <= 100);

console.log(`\n==== V31620 RESULT: ${pass} passed, ${fail} failed ====`);
if (fail > 0) process.exit(1);
