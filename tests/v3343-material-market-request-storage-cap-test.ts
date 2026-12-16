// V3.343 — a market material request must never settle past the
// central warehouse per-good storage capacity. Proven defect
// (2026-12-16): publish-time fulfilment took glass 2999 -> 3001 and
// the periodic rematch took it 3000 -> 3002 against a 3000 cap,
// because tryFulfillFromPrivateStore added to the warehouse with
// no headroom check and the publish button never locked on space.
// Fix: publish refuses before escrow when headroom < quantity,
// fulfilment stays open with escrow held and the private store
// untouched until space frees, and both publish buttons lock with
// the reason named. No numbers or economy logic changed.
import { readFileSync } from 'node:fs';
import { createFreshGameState, gameReducer } from '../src/game/gameState';
import {
  cancelMaterialRequest,
  publishMaterialRequest,
  rematchOpenMaterialRequests,
} from '../src/game/materialRequests';
import {
  getStorageCapacityPerGood,
  getStorageHeadroom,
} from '../src/game/constants';
import type { GameState } from '../src/game/types';
import { GAME_VERSION } from '../src/game/updateGuard';

let pass = 0, fail = 0;
const check = (n: string, ok: boolean, d = '') => {
  if (ok) { pass++; console.log('ok -', n); }
  else { fail++; console.log('FAIL -', n, d); }
};
const silver = (wealth: number, wageSilver?: number) =>
  Math.max(0, Math.floor(wealth) * 100 + Math.floor(wageSilver ?? 0));

check('version stamped V3.343', GAME_VERSION === 'V3.351', GAME_VERSION);

function withPrivateStock(state: GameState, glass: number): GameState {
  const cube = state.cubes.find((c) => c.owner === 'player' && !c.themeId)!;
  const owner = state.citizens[0];
  return {
    ...state,
    cubes: state.cubes.map((c) => c.id === cube.id
      ? { ...c, themeId: 'glass_furnace' as const, privateOwnerId: owner.id }
      : c),
    chains: {
      ...state.chains,
      stores: {
        ...state.chains.stores,
        [`${cube.id}:0`]: { ...state.chains.stores[`${cube.id}:0`], glass },
      },
    },
  };
}
const privateStoreGlass = (state: GameState) => {
  const cube = state.cubes.find((c) => typeof c.privateOwnerId === 'number')!;
  return state.chains.stores[`${cube.id}:0`].glass;
};

const fresh = createFreshGameState(0, 11);
const cap = getStorageCapacityPerGood(fresh.cubes);
const treasury0 = silver(fresh.gold, fresh.treasurySilver);

// Publish refused before escrow when headroom cannot hold the whole
// quantity — even though private stock could fulfil it at once.
{
  const nearFull: GameState = {
    ...withPrivateStock(fresh, 5),
    warehouse: { ...fresh.warehouse, glass: cap - 1 },
  };
  const res = publishMaterialRequest(nearFull, 'market', 'glass', 2, 0);
  check('publish refused when headroom < quantity', !res.ok, res.messageAr);
  check('refusal names free space and quantity',
    res.messageAr.includes('فاضي 1') && res.messageAr.includes('المطلوب 2'),
    res.messageAr);
  check('refusal holds no escrow and opens no request',
    silver(res.state.gold, res.state.treasurySilver) === treasury0 &&
    (res.state.materialRequests ?? []).length === 0);
  check('refusal leaves warehouse and private store untouched',
    res.state.warehouse.glass === cap - 1 && privateStoreGlass(res.state) === 5);
}

// Exactly-enough headroom still fulfils, landing exactly on the cap.
{
  const exact: GameState = {
    ...withPrivateStock(fresh, 5),
    warehouse: { ...fresh.warehouse, glass: cap - 2 },
  };
  const res = publishMaterialRequest(exact, 'market', 'glass', 2, 0);
  check('exact headroom fulfils to the cap, never past it',
    res.ok && res.state.warehouse.glass === cap &&
    res.state.materialRequests?.[0]?.status === 'fulfilled', res.messageAr);
  check('exact fulfilment decrements the private store once',
    privateStoreGlass(res.state) === 3);
}

// Warehouse fills after publish: rematch must not settle past the
// cap. Request stays open, escrow held, store and owner untouched.
{
  const published = publishMaterialRequest(fresh, 'market', 'glass', 2, 0);
  const escrow = published.state.materialRequests![0].escrowSilver;
  const full: GameState = {
    ...withPrivateStock(published.state, 5),
    warehouse: { ...published.state.warehouse, glass: cap },
  };
  const owner0 = silver(full.citizens[0].wealth, full.citizens[0].wageSilver);
  const blocked = rematchOpenMaterialRequests(full);
  check('rematch does not fulfil past the cap',
    blocked.fulfilled.length === 0 &&
    blocked.state.warehouse.glass === cap &&
    blocked.state.materialRequests?.[0]?.status === 'open');
  check('blocked rematch leaves store and owner untouched',
    privateStoreGlass(blocked.state) === 5 &&
    silver(blocked.state.citizens[0].wealth,
      blocked.state.citizens[0].wageSilver) === owner0);
  check('blocked rematch keeps the escrow held',
    silver(blocked.state.gold, blocked.state.treasurySilver) ===
      treasury0 - escrow);

  // The live TICK path is bound by the same cap.
  const ticked = gameReducer(full, { type: 'TICK' });
  check('TICK rematch does not fulfil past the cap',
    ticked.materialRequests?.[0]?.status === 'open' &&
    (ticked.warehouse.glass ?? 0) <= cap,
    `glass=${ticked.warehouse.glass}`);

  // Space frees: the same open request settles normally.
  const freed: GameState = {
    ...blocked.state,
    warehouse: { ...blocked.state.warehouse, glass: cap - 2 },
  };
  const settled = rematchOpenMaterialRequests(freed);
  check('request settles once space frees, exactly to the cap',
    settled.fulfilled.length === 1 &&
    settled.state.warehouse.glass === cap &&
    privateStoreGlass(settled.state) === 3);
  const ownerAfter = settled.state.citizens[0];
  check('escrow reaches the owner exactly on settlement',
    silver(ownerAfter.wealth, ownerAfter.wageSilver) === owner0 + escrow);

  // Cancelling a space-blocked request refunds the escrow whole.
  const cancelled = cancelMaterialRequest(
    blocked.state, blocked.state.materialRequests![0].id);
  check('cancel of a space-blocked request refunds escrow whole',
    cancelled.ok &&
    silver(cancelled.state.gold, cancelled.state.treasurySilver) === treasury0);
}

// Normal case with ample space still fulfils at publish.
{
  const stocked = withPrivateStock(fresh, 5);
  const headroom = getStorageHeadroom(stocked.cubes, stocked.warehouse, 'glass');
  const res = publishMaterialRequest(stocked, 'market', 'glass', 2, 0);
  check('ample space still fulfils at publish',
    headroom >= 2 && res.ok &&
    res.state.materialRequests?.[0]?.status === 'fulfilled' &&
    res.state.warehouse.glass === (fresh.warehouse.glass ?? 0) + 2,
    res.messageAr);
}

// Alliance requests record only and deliver nothing locally, so a
// full warehouse does not block recording them.
{
  const full: GameState = {
    ...fresh,
    warehouse: { ...fresh.warehouse, glass: cap },
  };
  const res = publishMaterialRequest(full, 'alliance', 'glass', 2, 2);
  check('alliance recording is not blocked by warehouse space',
    res.ok && res.state.materialRequests?.[0]?.status === 'open' &&
    res.state.warehouse.glass === cap, res.messageAr);
}

// Player-facing wiring: both publish buttons lock on space with the
// reason named, and the honesty texts declare the space condition.
const card = readFileSync(
  new URL('../src/components/MaterialRequirementsCard.tsx', import.meta.url), 'utf8');
const inspector = readFileSync(
  new URL('../src/components/Inspector.tsx', import.meta.url), 'utf8');
const view = readFileSync(
  new URL('../src/game/materialRequirements.ts', import.meta.url), 'utf8');
check('card market button locks when storage cannot hold the missing quantity',
  card.includes('!entry?.fitsStorage') &&
  card.includes("entry?.fitsStorage ? `ضمان ${entry?.requestSilver} فضة` : 'مساحة التخزين ما تكفيش'"));
check('card open-request text declares the space condition',
  card.includes('هيتنفذ لما يتوفر مخزون خاص يكفي ومساحة تخزين تستوعبه'));
check('inspector alert market button locks on headroom with the reason',
  inspector.includes('getStorageHeadroom(state.cubes, state.warehouse, requestRoute.resource!)') &&
  inspector.includes('مساحة التخزين ما تكفيش'));
check('materials honesty line declares publish refusal and waiting open',
  view.includes('النشر بيترفض قبل حجز الضمان لو المساحة ما تكفيش') &&
  view.includes('من غير تنفيذ فوق السعة'));

console.log(`v3343-material-market-request-storage-cap: ${pass} pass, ${fail} fail`);
if (fail) process.exit(1);
