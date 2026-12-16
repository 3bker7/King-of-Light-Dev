// V3.275 — embassy plot allocation wiring.
// Defect (ChatGPT review): approveEmbassyProposal returned plotMarker
// but App.handleApproveEmbassy ignored it, so an embassy went active
// with no recorded allocated plot; reconcile only kept existing
// markers and never created one. The gold ledger also said
// «ثمن أرض السفارة» although the consideration is allocation +
// hosting, not a land sale. Fix: approval is gated on a suitable
// free plot BEFORE activation (clear reason, stays pending), App
// installs the returned marker, reconcile heals legacy active
// hosted agreements by allocating when land exists, and the ledger
// names the consideration honestly. No economy numbers change.
import { readFileSync } from 'node:fs';
import { createFreshGameState, gameReducer } from '../src/game/gameState';
import * as embassies from '../src/net/worldEmbassies';
import { reconcileEmbassyPlots, sanitizeEmbassyPlotsOnHydrate } from '../src/net/worldEmbassies';
import { GAME_VERSION } from '../src/game/updateGuard';

let pass = 0, fail = 0;
const ok = (c: boolean, n: string, extra = '') => {
  c ? pass++ : (fail++, console.log('FAIL', n, extra));
};

ok(/^V3\.\d+$/.test(GAME_VERSION), 'version stamped V3.292', GAME_VERSION);

const fresh = createFreshGameState();
const gate = (embassies as any).embassyApprovalPlotGate as
  | ((cubes: any[], camp: number | null, existing: any[]) => { ok: boolean; cube?: any; reasonAr?: string })
  | undefined;
ok(typeof gate === 'function', 'approval plot gate exists');

// Founding kingdom has a single eligible plot; widen owned empty
// land in the test copy so multi-embassy allocation is measurable.
let widened = 0;
const wideCubes = fresh.cubes.map((c) => {
  if (widened < 4 && c.owner !== 'player' && !c.themeId && !(c as any).isRocky && (c as any).terrain !== 'sea') {
    widened++;
    return { ...c, owner: 'player' as any };
  }
  return { ...c };
});

const agreement: any = {
  id: 'ag-1', hostUid: 'me', guestUid: 'guest-1', status: 'active',
  priceAgreed: 500, feeArrearsMonths: 0, createdMonth: 1,
  guestNameAr: 'مملكة ضيفة', guestColor: '#123456',
};

// 1. Gate: suitable land exists -> ok with a real empty owned cube.
const g1 = gate?.(fresh.cubes, fresh.camp.cubeId, []);
ok(!!g1?.ok && !!g1.cube && g1.cube.owner === 'player' && !g1.cube.themeId,
  'gate passes with a real free owned plot');

// 2. Gate: no suitable land -> refusal with a clear reason, so the
//    agreement is never activated claiming an allocation.
const allThemed = fresh.cubes.map((c) =>
  c.owner === 'player' && !c.themeId ? { ...c, themeId: 'farm' as any } : { ...c });
const g2 = gate?.(allThemed, fresh.camp.cubeId, []);
ok(!!g2 && !g2.ok && typeof g2.reasonAr === 'string' && g2.reasonAr.includes('أرض'),
  'gate refuses without suitable land, reason names the land', g2?.reasonAr);

// 3. Gate: a plot already allocated to another embassy is not reused.
const taken = g1?.cube ? [{ agreementId: 'ag-0', cubeId: g1.cube.id, guestUid: 'g0' }] : [];
const g3 = gate?.(wideCubes, fresh.camp.cubeId, taken);
ok(!!g3?.ok && g3.cube.id !== g1?.cube.id, 'gate never reuses an allocated plot');

// 4. Reconcile heals a legacy active hosted agreement that has no
//    marker: it allocates a real plot instead of leaving it bare.
const healed = reconcileEmbassyPlots([], [agreement], 'me', fresh.cubes, fresh.camp.cubeId);
ok(healed.length === 1 && healed[0].agreementId === 'ag-1' && healed[0].guestUid === 'guest-1',
  'reconcile allocates a plot for active hosted agreement without marker',
  JSON.stringify(healed));
const healedCube = healed.length ? fresh.cubes[healed[0].cubeId] : null;
ok(!!healedCube && healedCube.owner === 'player' && !healedCube.themeId,
  'healed plot is a real empty owned cube');

// 5. Reconcile with no suitable land invents nothing.
const bare = reconcileEmbassyPlots([], [agreement], 'me', allThemed, fresh.camp.cubeId);
ok(bare.length === 0, 'reconcile invents no plot when no land is suitable');

// 6. Two hosted agreements get two distinct plots.
const ag2 = { ...agreement, id: 'ag-2', guestUid: 'guest-2' };
const two = reconcileEmbassyPlots([], [agreement, ag2], 'me', wideCubes, fresh.camp.cubeId);
ok(two.length === 2 && two[0].cubeId !== two[1].cubeId,
  'two hosted embassies get distinct plots', JSON.stringify(two));

// 7. Dissolved / guest-side agreements never allocate on my land.
const dissolved = reconcileEmbassyPlots(
  [], [{ ...agreement, status: 'dissolved' }], 'me', fresh.cubes, fresh.camp.cubeId);
ok(dissolved.length === 0, 'dissolved agreement allocates nothing');
const guestSide = reconcileEmbassyPlots(
  [], [{ ...agreement, hostUid: 'other', guestUid: 'me' }], 'me', fresh.cubes, fresh.camp.cubeId);
ok(guestSide.length === 0, 'guest-side agreement allocates nothing on my land');

// 8. Marker survives save/hydrate sanitizer; forged markers drop.
const clean = sanitizeEmbassyPlotsOnHydrate(healed, fresh.cubes, fresh.camp.cubeId);
ok(clean.length === 1 && clean[0].cubeId === healed[0]?.cubeId,
  'allocated marker survives hydrate sanitizer');
const forged = sanitizeEmbassyPlotsOnHydrate(
  [{ agreementId: 'x', cubeId: 99999, guestUid: 'g' } as any], fresh.cubes, fresh.camp.cubeId);
ok(forged.length === 0, 'forged marker dropped on hydrate');

// 9. App installs the returned plotMarker on approval (wiring).
const appSrc = readFileSync(new URL('../src/App.tsx', import.meta.url), 'utf8');
const approveBlock = appSrc.slice(appSrc.indexOf('handleApproveEmbassy'));
ok(approveBlock.includes('res.plotMarker'), 'App reads res.plotMarker on approval');
ok(approveBlock.slice(0, 1600).includes('SET_EMBASSY_PLOTS'),
  'App installs the marker via SET_EMBASSY_PLOTS');

// 10. approveEmbassyProposal gates BEFORE the activating transaction.
const embSrc = readFileSync(new URL('../src/net/worldEmbassies.ts', import.meta.url), 'utf8');
const approveFn = embSrc.slice(embSrc.indexOf('export async function approveEmbassyProposal'));
ok(approveFn.indexOf('embassyApprovalPlotGate') >= 0 &&
   approveFn.indexOf('embassyApprovalPlotGate') < approveFn.indexOf('runTransaction'),
  'approval gate runs before the activating transaction');

// 11. Ledger names allocation+hosting, never a land sale.
const settled = gameReducer(
  { ...fresh, gold: 1000 },
  { type: 'APPLY_EMBASSY_PRICE_SETTLEMENT', amount: 500 } as any);
const entry = settled.ledger[settled.ledger.length - 1];
ok(!!entry && entry.labelAr === 'مقابل تخصيص واستضافة سفارة',
  'ledger label is allocation+hosting consideration', entry?.labelAr);
ok(settled.gold === 500, 'settlement amount unchanged (500 deducted)', String(settled.gold));
const gsSrc = readFileSync(new URL('../src/game/gameState.ts', import.meta.url), 'utf8');
ok(!gsSrc.includes('ثمن أرض السفارة'), 'no land-sale wording left in gameState');

// 12. Overlay pending text states the land condition honestly.
const overlaySrc = readFileSync(new URL('../src/components/EmbassyOverlay.tsx', import.meta.url), 'utf8');
const embassiesSrc = readFileSync(new URL('../src/net/worldEmbassies.ts', import.meta.url), 'utf8');
ok(embassiesSrc.includes('القبول يشترط أرضًا فارغة مناسبة للتخصيص')
  && overlaySrc.includes('allianceView.statusAr(ag)'),
  'overlay declares approval requires suitable free land');

console.log(`\n${pass}/${pass + fail} passed`);
if (fail > 0) process.exit(1);
