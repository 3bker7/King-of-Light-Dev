// V3.2275 — sole-holder record whose asset vanished
// or whose operator seat passed to another citizen.
// Proven literally: a sole minor heir's home record
// (seat null by design, no residence right when he
// lives elsewhere) could be demolished by the crown
// — the private-property refusal only reads the seat
// — leaving a zombie 1/1 record on an empty plot
// that land generation then sold to another citizen;
// at majority the collapse died silently with the
// seat in the buyer's hand. The same empty-plot sale
// hit a paused sole-minor intended plot directly.
// Fix: an estate-record plot is the heirs' private
// property — demolish refuses it by name, and land
// generation/prune/approval/outlook exclude it.
// Choice recorded (Ahmed choices rule): root guard
// on the record over collapse-time seat seizure
// (punishes an honest buyer, asset already gone) or
// panel hiding (theft stays in the engine). No
// share, price or frozen-economy number moves; no
// new aria-label, no -used latch.
import { readFileSync } from 'node:fs';
import { GAME_VERSION } from '../src/game/updateGuard';
import { createFreshGameState, gameReducer } from '../src/game/gameState';
import {
  isEligiblePrivateTargetCube,
  resolveLandRequest,
  runMonthlyLandRequests,
} from '../src/game/privateLand';

let pass = 0, fail = 0;
const ok = (n: string, c: boolean, d = '') => {
  c ? pass++ : fail++;
  console.log(`${c ? 'PASS' : 'FAIL'} ${n}${c ? '' : ' ' + d}`);
};
ok('version at least V3.2275', Number(GAME_VERSION.replace('V3.', '')) >= 2275, GAME_VERSION);
const runTests = readFileSync('scripts/run-tests.mjs', 'utf8');
ok('guard in curated list',
  runTests.includes(
    "'tests/v32275-estate-plot-demolish-land-guard-test.ts'"));

const T = Date.UTC(2026, 11, 22, 12);
const fresh: any = createFreshGameState(T, 11);
const act = (st: any, a: any) => gameReducer(st, a) as any;
const plot = fresh.cubes.find(
  (c: any) => c.owner === 'player' && c.themeId === 'house');
const heir = fresh.citizens[0];
const soleRecord = {
  cubeId: plot.id, originCitizenId: 999999,
  originName: 'متوفى', managerId: null,
  shares: [{ citizenId: heir.id, num: 1, den: 1 }],
  palaceNum: 0, palaceDen: 1, createdMonth: 1,
};
const mk = (over: any = {}) => ({
  ...fresh, toasts: [],
  cubes: fresh.cubes.map((c: any) => c.id === plot.id
    ? { ...c, themeId: 'house', secondThemeId: null,
        privateOwnerId: null, privateIntendedTheme: null,
        residenceRight: null, collateralLoanId: null }
    : c),
  assetShares: [soleRecord],
  ...over,
});
const cubeOf = (st: any) =>
  st.cubes.find((c: any) => c.id === plot.id);

// Sole-minor home: demolish refuses, house and
// record stand, reason named under 12 words a line.
{
  const st = act(mk(), { type: 'DEMOLISH_THEME',
    cubeId: plot.id, slot: 0 });
  ok('sole-heir estate house stands',
    cubeOf(st).themeId === 'house', String(cubeOf(st).themeId));
  ok('sole record intact after refusal',
    st.assetShares.length === 1 &&
    st.assetShares[0].shares[0].num === 1);
  const msg = String(st.toasts[0]?.message ?? '');
  ok('refusal names the estate, short lines',
    msg.includes('تركة') &&
    msg.split('\n').every((l: string) =>
      l.trim().split(/\s+/).length < 12),
    JSON.stringify(st.toasts).slice(0, 200));
}

// Multi-heir home: same root guard.
{
  const other = fresh.citizens[1];
  const st = act(mk({ assetShares: [{
    ...soleRecord,
    shares: [
      { citizenId: heir.id, num: 2, den: 3 },
      { citizenId: other.id, num: 1, den: 3 },
    ],
  }] }), { type: 'DEMOLISH_THEME', cubeId: plot.id, slot: 0 });
  ok('multi-heir estate house stands',
    cubeOf(st).themeId === 'house', String(cubeOf(st).themeId));
}

// Control: no record — the house still demolishes.
{
  const st = act(mk({ assetShares: [] }),
    { type: 'DEMOLISH_THEME', cubeId: plot.id, slot: 0 });
  ok('control: unrecorded house demolishes',
    cubeOf(st).themeId === null, String(cubeOf(st).themeId));
}

// Empty intended estate plot: never a land target,
// pending request pruned, approval blocked by name
// with the seat staying empty.
{
  const cubes = fresh.cubes.map((c: any) => c.id === plot.id
    ? { ...c, themeId: null, secondThemeId: null,
        privateOwnerId: null, privateIntendedTheme: 'shop',
        naturalFeature: null, collateralLoanId: null }
    : c);
  const cube = cubes.find((c: any) => c.id === plot.id);
  const shareIds = new Set([plot.id]);
  ok('estate plot not a private land target',
    isEligiblePrivateTargetCube(
      cubes, cube, new Set(), null, null, undefined,
      shareIds) === false);
  ok('control: same plot eligible without record',
    isEligiblePrivateTargetCube(
      cubes, cube, new Set(), null, null, undefined,
      new Set()) === true);
  const buyer = fresh.citizens.find(
    (c: any) => c.id !== heir.id);
  const req = {
    id: 'req-estate', citizenId: buyer.id, cubeId: plot.id,
    businessThemeId: 'shop', price: 10, month: fresh.totalMonths,
    selfContribution: 100, grantAsk: 0,
  };
  const monthly = runMonthlyLandRequests({
    cubes, citizens: fresh.citizens, landRequests: [req],
    totalMonths: fresh.totalMonths, population: fresh.population,
    shareCubeIds: shareIds,
  } as any);
  ok('pending request on estate plot pruned',
    !monthly.landRequests.some((r: any) => r.id === req.id));
  const res = resolveLandRequest({
    cubes, citizens: fresh.citizens, landRequests: [req],
    policeRecords: [], gold: fresh.gold,
    totalMonths: fresh.totalMonths, requestId: req.id,
    approve: true, shareCubeIds: shareIds,
  } as any);
  ok('approval blocked, seat stays empty',
    res.approved === false &&
    res.cubes.find((c: any) => c.id === plot.id)
      ?.privateOwnerId == null &&
    res.landRequests.some((r: any) => r.id === req.id));
  ok('block reason names estate, short lines',
    String(res.blockedReasonAr ?? '').includes('تركة') &&
    String(res.blockedReasonAr ?? '').split('\n')
      .every((l: string) => l.trim().split(/\s+/).length < 12),
    String(res.blockedReasonAr));
}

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
console.log(`v32275: ${pass}/${pass + fail}`);
if (fail) process.exit(1);
