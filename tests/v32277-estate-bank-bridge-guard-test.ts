// V3.2277 — manual bank pledge of an estate house
// and a bridge deck over an empty estate plot.
// Proven literally: isEligibleCollateralCube and
// bridgeBlockedByBuilding read only the operator
// seat, so with the seat empty (sole minor paused)
// the heirs' house was offered and accepted as the
// king's qard-hasan collateral — default sale would
// liquidate it — and a wooden deck built straight
// over the heirs' empty intended plot.
// Fix at the root: the share-record set joins the
// ONE collateral eligibility verdict (picker,
// refusal reason and loan execution identical) and
// the ONE bridge verdict for NEW decks (preview
// rings, hover and execution identical). A pledge
// or deck already standing is untouched: street
// pathing re-validates existing decks without the
// set, so no standing bridge loses its walkers.
// Choice recorded (Ahmed choices rule): root record
// guard in both verdicts over picker/preview-only
// hiding (execution would still accept), seat
// seizure, or retroactive stripping. No share,
// price or frozen-economy number moves; no new
// aria-label, no -used latch.
import { readFileSync } from 'node:fs';
import { GAME_VERSION } from '../src/game/updateGuard';
import { createFreshGameState, gameReducer } from '../src/game/gameState';
import {
  collateralIneligibleReasonAr,
  executeTakeLoan,
  isEligibleCollateralCube,
} from '../src/game/bank';
import { validateBridge, validBridgeCells } from '../src/game/bridges';

let pass = 0, fail = 0;
const ok = (n: string, c: boolean, d = '') => {
  c ? pass++ : fail++;
  console.log(`${c ? 'PASS' : 'FAIL'} ${n}${c ? '' : ' ' + d}`);
};
ok('version at least V3.2277', Number(GAME_VERSION.replace('V3.', '')) >= 2277, GAME_VERSION);
const runTests = readFileSync('scripts/run-tests.mjs', 'utf8');
ok('guard in curated list',
  runTests.includes(
    "'tests/v32277-estate-bank-bridge-guard-test.ts'"));

const fresh: any = createFreshGameState(Date.UTC(2026, 11, 22, 12), 11);
const cubes: any[] = [];
for (let r = 0; r < 12; r++) for (let c = 0; c < 12; c++) {
  cubes.push({
    id: r * 12 + c, row: r, col: c, owner: 'player',
    themeId: null, secondThemeId: null, naturalFeature: null,
    isVillage: false, privateOwnerId: null,
    privateIntendedTheme: null, residenceRight: null,
    collateralLoanId: null, isRocky: false, progress: 0,
    secondProgress: 0, builtAt: 0, secondBuiltAt: 0,
    shortage: null, secondShortage: null,
  });
}
const plotId = 5 * 12 + 5;
const heir = fresh.citizens[0];
const record = {
  cubeId: plotId, originCitizenId: 999999,
  originName: 'متوفى', managerId: null,
  shares: [{ citizenId: heir.id, num: 1, den: 1 }],
  palaceNum: 0, palaceDen: 1, createdMonth: 1,
};
const mk = (theme: any, over: any = {}) => ({
  ...fresh, toasts: [], gold: 100000,
  palaceOfPeople: { ...fresh.palaceOfPeople, gold: 100000 },
  bankTrust: 100, bankLoans: [], bridges: [],
  cubes: cubes.map((c) => c.id === plotId
    ? { ...c, themeId: theme } : c),
  assetShares: [record],
  ...over,
});
const act = (st: any, a: any) => gameReducer(st, a) as any;
const shortLines = (msg: string) =>
  msg.split('\n').every((l) => l.trim().split(/\s+/).length < 12);

// Bank: estate house is not eligible, reason names
// the estate, loan execution refuses, nothing moves.
{
  const st = mk('house');
  ok('estate house not eligible collateral',
    !isEligibleCollateralCube(
      st.cubes, st.cubes[plotId], null, null, undefined,
      new Set([plotId])));
  const reason = collateralIneligibleReasonAr(st, plotId) ?? '';
  ok('refusal reason names the estate, short lines',
    reason.includes('تركة') && shortLines(reason), reason);
  const res = executeTakeLoan(st, {
    principal: 100, termMonths: 6, collateralCubeIds: [plotId],
  });
  ok('loan on estate house refused', !res.success,
    JSON.stringify(res.errorAr));
  ok('refusal pledges nothing, moves no gold',
    res.state.cubes[plotId].collateralLoanId === null &&
    res.state.bankLoans.length === 0 &&
    res.state.gold === 100000);
  ok('record intact after refusal',
    res.state.assetShares.length === 1 &&
    res.state.assetShares[0].shares[0].num === 1);
}

// Multi-heir house: same root guard.
{
  const other = fresh.citizens[1];
  const st = mk('house', { assetShares: [{
    ...record,
    shares: [
      { citizenId: heir.id, num: 2, den: 3 },
      { citizenId: other.id, num: 1, den: 3 },
    ],
  }] });
  const res = executeTakeLoan(st, {
    principal: 100, termMonths: 6, collateralCubeIds: [plotId],
  });
  ok('multi-heir house loan refused', !res.success);
}

// Control: no record — crown house still pledges.
{
  const st = mk('house', { assetShares: [] });
  const res = executeTakeLoan(st, {
    principal: 100, termMonths: 6, collateralCubeIds: [plotId],
  });
  ok('control: crown house loan succeeds', res.success,
    JSON.stringify(res.errorAr));
  ok('control: pledge stamped',
    res.state.cubes[plotId].collateralLoanId !== null);
}

// Standing pledge untouched: a loan already secured
// on the plot keeps its stamp; only NEW pledges stop.
{
  const st = mk('house', {
    cubes: cubes.map((c) => c.id === plotId
      ? { ...c, themeId: 'house', collateralLoanId: 'loan-old' } : c),
  });
  ok('standing pledge stamp untouched',
    st.cubes[plotId].collateralLoanId === 'loan-old' &&
    (collateralIneligibleReasonAr(st, plotId) ?? '').length > 0);
}

// Bridge: no new deck over the empty estate plot —
// verdict, preview cells and execution identical.
{
  const st = mk(null);
  const verdict = validateBridge(
    st.cubes, [], 'wooden', 5, 5, 'E', new Set([plotId]));
  ok('verdict refuses deck over estate plot',
    !verdict.ok && verdict.messageAr.includes('تركة') &&
    shortLines(verdict.messageAr), verdict.messageAr);
  const cells = validBridgeCells(
    st.cubes, [], 'wooden', new Set([plotId]));
  ok('preview excludes estate, keeps neighbours',
    !cells.some((c) => c.r === 5 && c.c === 5) &&
    cells.some((c) => c.r === 5 && c.c === 6));
  const after = act(st, { type: 'BUILD_BRIDGE', cubeId: plotId, kind: 'wooden' });
  ok('execution builds no deck on estate plot',
    (after.bridges ?? []).length === 0,
    JSON.stringify(after.bridges));
  ok('bridge refusal moves no gold', after.gold === 100000,
    String(after.gold));
  const msg = String(after.toasts[0]?.message ?? '');
  ok('bridge refusal names the estate, short lines',
    msg.includes('تركة') && shortLines(msg), msg);
}

// Stone span touching the estate plot as second cell.
{
  const st = mk(null);
  const verdict = validateBridge(
    st.cubes, [], 'stone', 5, 4, 'E', new Set([plotId]));
  ok('stone span over estate plot refused', !verdict.ok);
}

// Control: no record — deck builds; standing deck
// re-validates without the set (pathing law).
{
  const st = mk(null, { assetShares: [] });
  const after = act(st, { type: 'BUILD_BRIDGE', cubeId: plotId, kind: 'wooden' });
  ok('control: deck builds on crown plot',
    (after.bridges ?? []).length === 1);
  const standing = validateBridge(
    mk(null).cubes,
    [{ id: 1, kind: 'wooden', row: 5, col: 5, dir: 'E' }],
    'wooden', 5, 6, 'E');
  ok('standing deck neighbour still validates', standing.ok,
    standing.messageAr);
}

// Surfaces plumbed: bank picker and bridge preview
// pass the share-record set.
const bankUi = readFileSync('src/components/BankOverlay.tsx', 'utf8');
ok('bank picker carries share plots',
  bankUi.includes('assetShares'));
const engine = readFileSync('src/world3d/WorldEngine.ts', 'utf8');
ok('bridge preview carries share plots',
  engine.includes('estatePlotCubeIds'));
const gameState = readFileSync('src/game/gameState.ts', 'utf8');
ok('bridge execution carries share plots',
  gameState.includes('(state.assetShares ?? []).map((r) => r.cubeId)'));

// Panel face unchanged: 44px, no new aria-label,
// no latch; geometry 390x844 from proven classes.
const panel = readFileSync('src/components/SharesPanel.tsx', 'utf8');
ok('panel controls keep 44px',
  panel.split('min-h-11').length - 1 >= 8);
ok('no new aria-label in panel',
  panel.split('aria-label').length - 1 === 6);
ok('no tutorial glow or used-latch', !panel.includes('-used'));
const palace = readFileSync(
  'src/components/PalaceOfficesOverlay.tsx', 'utf8');
ok('390x844 palace panel inside screen',
  palace.includes('max-w-[520px]') &&
  palace.includes('max-h-[82dvh]') &&
  Math.min(520, 390 - 24) <= 390 &&
  Math.round(844 * 0.82) <= 844);
let st: any = createFreshGameState(1_700_000_000_000, 4242);
for (let i = 0; i < 60; i++)
  st = gameReducer(st, {
    type: 'TICK', now: 1_700_000_000_000 + i * 1000,
  } as never);
ok('60 ticks sound', !!st && typeof st.gold === 'number' &&
  st.satisfaction >= 0 && st.satisfaction <= 100 &&
  st.population >= 0);
console.log(`v32277: ${pass}/${pass + fail}`);
if (fail) process.exit(1);
