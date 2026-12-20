// V3.1621 — three player faces still added palace silver raw:
// the bourse palace-fund chip, the bank loan block reason total,
// and the palace upkeep warning comparison. Forged 9000 silver
// invented +90 gold on the chip, NaN hid real gold, negative
// subtracted gold, and forged silver could hide the upkeep
// warning. Sibling wallet faces already clamp through
// treasuryExactGold (V3.1613/V3.1617/V3.1620); these now do too.
// Display/warning only; no gate or frozen-economy number changes.
import { readFileSync } from 'node:fs';
import { createFreshGameState, gameReducer } from '../src/game/gameState';
import { formatGoldAmountAr, treasuryExactGold } from '../src/game/silver';
import { GAME_VERSION } from '../src/game/updateGuard';

let pass = 0, fail = 0;
const ok = (n: string, c: boolean, d = '') => {
  c ? pass++ : fail++;
  console.log(`${c ? 'PASS' : 'FAIL'} ${n}${c ? '' : ' ' + d}`);
};
const words = (s: string) => s.trim().split(/\s+/).filter(Boolean).length;

ok('version bumped', Number(GAME_VERSION.split('.')[1]) >= 1621, GAME_VERSION);
const runTests = readFileSync('scripts/run-tests.mjs', 'utf8');
ok('guard in curated list',
  runTests.includes("'tests/v31621-palace-silver-faces-test.ts'"));

for (const f of ['src/components/BoursePanel.tsx',
                 'src/components/BankOverlay.tsx',
                 'src/components/Inspector.tsx']) {
  const src = readFileSync(f, 'utf8');
  ok(`no raw palace silver in ${f}`,
    !src.includes('(state.palaceOfPeople.silver ?? 0) / 100'));
  ok(`exact helper in ${f}`, src.includes('treasuryExactGold'));
}
const inspector = readFileSync('src/components/Inspector.tsx', 'utf8');
ok('upkeep treasury silver exact',
  !inspector.includes('state.gold + (state.treasurySilver ?? 0) / 100 +\n              state.palaceOfPeople.gold'));

// The chip line the player reads, via the exact helper.
const chip = (gold: number, silver: number) =>
  `صندوق قصر الشعب: ${formatGoldAmountAr(treasuryExactGold(gold, silver))}`;
ok('half silver named', chip(19, 99.5) === 'صندوق قصر الشعب: 19 ذهب و99.5 فضة', chip(19, 99.5));
ok('silver only named silver', chip(0, 99.5) === 'صندوق قصر الشعب: 99.5 فضة', chip(0, 99.5));
ok('forged silver clamped', chip(19, 9000) === 'صندوق قصر الشعب: 19 ذهب و99.5 فضة', chip(19, 9000));
ok('nan silver zero', chip(19, NaN) === 'صندوق قصر الشعب: 19 ذهب', chip(19, NaN));
ok('negative silver zero', chip(19, -5000) === 'صندوق قصر الشعب: 19 ذهب', chip(19, -5000));
ok('chip under 12 words', words(chip(19, 99.5)) < 12);

let sim: any = createFreshGameState(1_700_000_000_000, 4242);
for (let i = 0; i < 60; i++) sim = gameReducer(sim, { type: 'TICK' });
ok('60-tick simulation sound',
  sim.satisfaction >= 0 && sim.satisfaction <= 100);

console.log(`\n==== V31621 RESULT: ${pass} passed, ${fail} failed ====`);
if (fail > 0) process.exit(1);
