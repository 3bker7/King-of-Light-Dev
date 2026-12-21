// V3.1720 — bank faces printed one fixed counted form for
// every contract/land count («دفعت 3 عقد», «مرهون له 3 أرض»,
// «عنده 2 أرض للاسترداد»), while the counted noun 3-10 takes
// the plural, 2 the dual and 11-99 the accusative singular.
// Now via countedNounAr («3 عقود», «3 أراضٍ», «2 أرضان»).
// Display only.
import { readFileSync } from 'node:fs';
import { contractsCountAr, landsCountAr } from '../src/game/countNounAr';
import { bankRequestSourceRepaymentView } from '../src/game/bankView';
import { createFreshGameState, gameReducer } from '../src/game/gameState';
import { createSeededRng } from '../src/game/rng';
import { GAME_VERSION } from '../src/game/updateGuard';

let pass = 0, fail = 0;
const ok = (n: string, c: boolean, d = '') => {
  c ? pass++ : fail++;
  console.log(`${c ? 'PASS' : 'FAIL'} ${n}${c ? '' : ' ' + d}`);
};
const words = (s: string) =>
  s.split(/\s+/).filter((w) => /[\p{L}\p{N}]/u.test(w)).length;

ok('version bumped', Number(GAME_VERSION.split('.')[1]) >= 1720, GAME_VERSION);
const runTests = readFileSync('scripts/run-tests.mjs', 'utf8');
ok('guard in curated list',
  runTests.includes("'tests/v31720-bank-counted-noun-test.ts'"));

ok('contracts 1/2/3/11',
  contractsCountAr(1) === '1 عقد' && contractsCountAr(2) === '2 عقدان'
  && contractsCountAr(3) === '3 عقود' && contractsCountAr(11) === '11 عقدًا');
ok('lands 1/2/3/11',
  landsCountAr(1) === '1 أرض' && landsCountAr(2) === '2 أرضان'
  && landsCountAr(3) === '3 أراضٍ' && landsCountAr(11) === '11 أرضًا');

const fresh = createFreshGameState(Date.UTC(2026, 11, 20, 12), 4242);
const loan = (collateral: number) => ({
  status: 'active', repayable: 100, paidSoFar: 0, deferredDue: 0,
  termMonths: 12, monthsElapsed: 0,
  collateralCubeIds: Array.from({ length: collateral }, (_, i) => `c${i}`),
} as never);
const withBank = (bankLands: number, collateral: number) => ({
  ...fresh,
  bankLoans: [loan(collateral)],
  cubes: fresh.cubes.map((c, i) =>
    i < bankLands ? { ...c, owner: 'bank' as never } : c),
});

const view3 = bankRequestSourceRepaymentView(withBank(3, 3) as never);
ok('pledged lands plural',
  view3.linesAr.includes('مرهونة له 3 أراضٍ'), view3.linesAr.join(' | '));
ok('bank lands plural',
  view3.linesAr.includes('عنده 3 أراضٍ للاسترداد'), view3.linesAr.join(' | '));

const view2 = bankRequestSourceRepaymentView(withBank(2, 2) as never);
ok('pledged lands dual',
  view2.linesAr.includes('مرهونتان له 2 أرضان'), view2.linesAr.join(' | '));
ok('bank lands dual',
  view2.linesAr.includes('عنده 2 أرضان للاسترداد'), view2.linesAr.join(' | '));

const view11 = bankRequestSourceRepaymentView(withBank(11, 11) as never);
ok('pledged lands accusative',
  view11.linesAr.includes('مرهونة له 11 أرضًا'), view11.linesAr.join(' | '));
ok('bank lands accusative',
  view11.linesAr.includes('عنده 11 أرضًا للاسترداد'), view11.linesAr.join(' | '));
ok('every bank line under 12 words',
  [...view3.linesAr, ...view2.linesAr, ...view11.linesAr]
    .every((l) => words(l) < 12));

const overlay = readFileSync('src/components/BankOverlay.tsx', 'utf8');
ok('overlay settled contracts counted',
  overlay.includes('دفعت ${contractsCountAr(ist.settledContracts)}')
  && !overlay.includes('${ist.settledContracts} عقد'));
const view = readFileSync('src/game/bankView.ts', 'utf8');
ok('no raw land forms in bank view',
  !view.includes('${loan.collateralCubeIds.length} أرض')
  && !view.includes('${bankCubes.length} أرض'));

let state = createFreshGameState(Date.UTC(2026, 11, 20, 12), 7,
  createSeededRng(7));
for (let i = 0; i < 60; i++) {
  state = gameReducer(state, { type: 'TICK' } as never);
}
ok('60 ticks sound',
  Number.isFinite(state.gold) && state.population > 0,
  `gold=${state.gold} pop=${state.population}`);

console.log(`\n${pass} pass, ${fail} fail`);
process.exit(fail ? 1 : 0);
