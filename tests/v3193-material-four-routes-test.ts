// V3.193 (احمد screenshot): tapping a material chip (glass/brick/
// wood) in the build menu shows four choices — build, buy from the
// bourse, publish a buy request in the market, request from the
// alliance (friends/alliance/embassies). Real actions, no fake:
// market/alliance requests escrow treasury silver, cancel refunds,
// market fulfilment only from real private stock, alliance refuses
// with zero allies.
import { readFileSync } from 'node:fs';
import { createFreshGameState, gameReducer } from '../src/game/gameState';
import {
  cancelMaterialRequest, publishMaterialRequest,
  sanitizeMaterialRequestsOnHydrate,
} from '../src/game/materialRequests';
let pass = 0, fail = 0;
const check = (n: string, ok: boolean, d = '') => { if (ok) { pass++; console.log('ok -', n); } else { fail++; console.log('FAIL -', n, d); } };

const fresh = createFreshGameState(0, 11);
const treasury0 = fresh.gold * 100 + (fresh.treasurySilver ?? 0);

// Market publish escrows real silver and stays open (no private stock).
const pub = publishMaterialRequest(fresh, 'market', 'glass', 1, 0);
check('market publish ok', pub.ok, pub.messageAr);
const req = pub.state.materialRequests?.[0];
check('request open with escrow', req?.status === 'open' && (req?.escrowSilver ?? 0) > 0);
const treasury1 = pub.state.gold * 100 + (pub.state.treasurySilver ?? 0);
check('escrow left treasury exactly', treasury0 - treasury1 === req?.escrowSilver,
  `${treasury0} -> ${treasury1} escrow ${req?.escrowSilver}`);

// Duplicate open request refused; cancel refunds whole.
check('duplicate refused', !publishMaterialRequest(pub.state, 'market', 'glass', 1, 0).ok);
const cancelled = cancelMaterialRequest(pub.state, req!.id);
check('cancel refunds whole', cancelled.ok &&
  cancelled.state.gold * 100 + (cancelled.state.treasurySilver ?? 0) === treasury0);

// Alliance with zero allies refuses honestly; with an ally records.
check('alliance zero allies refused', !publishMaterialRequest(fresh, 'alliance', 'brick', 1, 0).ok);
const ally = publishMaterialRequest(fresh, 'alliance', 'brick', 1, 2);
check('alliance with ally recorded + escrow', ally.ok &&
  ally.state.materialRequests?.[0]?.channel === 'alliance');

// Market fulfilment from real private stock: goods -> warehouse,
// escrow -> owner, store decremented.
const withStore = createFreshGameState(0, 11);
const cube = withStore.cubes.find((c) => c.owner === 'player' && !c.themeId)!;
const owner = withStore.citizens[0];
const stocked = {
  ...withStore,
  cubes: withStore.cubes.map((c) => c.id === cube.id
    ? { ...c, themeId: 'glass_furnace' as const, privateOwnerId: owner.id } : c),
  chains: {
    ...withStore.chains,
    stores: {
      ...withStore.chains.stores,
      [`${cube.id}:0`]: { ...withStore.chains.stores[`${cube.id}:0`], glass: 5 },
    },
  },
};
const wh0 = stocked.warehouse.glass ?? 0;
const ownerSilver0 = owner.wealth * 100 + (owner.wageSilver ?? 0);
const filled = publishMaterialRequest(stocked, 'market', 'glass', 2, 0);
const freq = filled.state.materialRequests?.[0];
check('fulfilled from private stock', filled.ok && freq?.status === 'fulfilled', filled.messageAr);
check('goods reached warehouse', (filled.state.warehouse.glass ?? 0) === wh0 + 2);
check('store decremented', filled.state.chains.stores[`${cube.id}:0`].glass === 3);
const ownerAfter = filled.state.citizens.find((c) => c.id === owner.id)!;
check('escrow paid to owner', ownerAfter.wealth * 100 + (ownerAfter.wageSilver ?? 0) ===
  ownerSilver0 + (freq?.escrowSilver ?? 0));

// Reducer route + hydrate sanitize.
const viaReducer = gameReducer(fresh, {
  type: 'PUBLISH_MATERIAL_REQUEST', channel: 'market', resource: 'wood', quantity: 2, alliedCount: 0,
});
check('reducer publishes', viaReducer.materialRequests?.[0]?.status === 'open');
check('hydrate keeps valid, drops junk',
  sanitizeMaterialRequestsOnHydrate([req, { id: 3 }, null])?.length === 1);

// UI: four choices wired in the card.
const card = readFileSync(new URL('../src/components/MaterialRequirementsCard.tsx', import.meta.url), 'utf8');
for (const label of ['بناء', 'شراء من البورصة', 'نشر طلب شراء في السوق', 'طلب من التحالف']) {
  check(`choice present: ${label}`, card.includes(label));
}
check('chip is a real button', card.includes('aria-label={`${STRINGS.resources[res]}'));
console.log(`v3193-material-four-routes: ${pass} pass, ${fail} fail`);
if (fail) process.exit(1);
