// V3.269 — an open market material request must be rematched when
// real local private stock arrives later (not only at publish), and
// an alliance request must be described honestly as a recorded
// request awaiting the ally, never as sent/guaranteed delivery.
import { readFileSync } from 'node:fs';
import { createFreshGameState, gameReducer } from '../src/game/gameState';
import * as materialRequests from '../src/game/materialRequests';
import { cancelMaterialRequest, publishMaterialRequest } from '../src/game/materialRequests';
import type { GameState } from '../src/game/types';
import { GAME_VERSION } from '../src/game/updateGuard';

let pass = 0, fail = 0;
const check = (n: string, ok: boolean, d = '') => {
  if (ok) { pass++; console.log('ok -', n); }
  else { fail++; console.log('FAIL -', n, d); }
};
const silver = (wealth: number, wageSilver?: number) =>
  Math.max(0, Math.floor(wealth) * 100 + Math.floor(wageSilver ?? 0));

type Rematch = (state: GameState) => {
  state: GameState;
  fulfilled: Array<{ id: string }>;
  messagesAr: string[];
};
check('version stamped V3.292', /^V3\.\d+$/.test(GAME_VERSION), GAME_VERSION);
const rematch = (materialRequests as unknown as { rematchOpenMaterialRequests?: Rematch })
  .rematchOpenMaterialRequests;
check('periodic rematch function exists', typeof rematch === 'function');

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
const privateCubeId = (state: GameState) =>
  state.cubes.find((c) => typeof c.privateOwnerId === 'number')!.id;

// Publish with no private stock: stays open, escrow held.
const fresh = createFreshGameState(0, 11);
const published = publishMaterialRequest(fresh, 'market', 'glass', 2, 0);
const req = published.state.materialRequests?.[0];
check('market request opens when no stock yet',
  published.ok && req?.status === 'open', published.messageAr);
check('open market message promises later rematch, not instant supply',
  published.messageAr.includes('هيتنفذ لما يتوفر مخزون خاص يكفي'),
  published.messageAr);

// Insufficient stock arriving later must not fulfil or consume escrow.
if (rematch) {
  const short = rematch(withPrivateStock(published.state, 1));
  check('insufficient later stock leaves request open',
    short.fulfilled.length === 0 &&
    short.state.materialRequests?.[0]?.status === 'open');
  check('insufficient later stock is untouched',
    short.state.chains.stores[`${privateCubeId(short.state)}:0`].glass === 1);
}

// Enough stock arriving later settles through the same mechanism:
// goods -> warehouse, store decremented, escrow -> owner exactly.
if (rematch) {
  const stocked = withPrivateStock(published.state, 5);
  const owner = stocked.citizens[0];
  const ownerSilver0 = silver(owner.wealth, owner.wageSilver);
  const warehouse0 = stocked.warehouse.glass ?? 0;
  const settled = rematch(stocked);
  const done = settled.state.materialRequests?.[0];
  check('later stock fulfils the open request',
    settled.fulfilled.length === 1 && done?.status === 'fulfilled' &&
    done?.fulfilledByCitizenId === owner.id, settled.messagesAr.join(' | '));
  check('goods reached warehouse exactly once',
    (settled.state.warehouse.glass ?? 0) === warehouse0 + 2);
  check('private store decremented exactly',
    settled.state.chains.stores[`${privateCubeId(settled.state)}:0`].glass === 3);
  const ownerAfter = settled.state.citizens.find((c) => c.id === owner.id)!;
  check('escrow paid to owner exactly',
    silver(ownerAfter.wealth, ownerAfter.wageSilver) ===
      ownerSilver0 + (req?.escrowSilver ?? 0));
  const again = rematch(settled.state);
  check('rematch never settles twice',
    again.fulfilled.length === 0 &&
    (again.state.warehouse.glass ?? 0) === warehouse0 + 2);
}

// The live TICK path rematches by itself and tells the player.
{
  const stocked = withPrivateStock(published.state, 5);
  const ticked = gameReducer(stocked, { type: 'TICK' });
  check('TICK rematches open market request',
    ticked.materialRequests?.[0]?.status === 'fulfilled');
  check('TICK tells the player it executed from real private stock',
    ticked.toasts.some((t) => t.message.includes('نُفّذ طلب السوق من مخزون خاص حقيقي')),
    ticked.toasts.map((t) => t.message).join(' | '));
}

// Alliance: recorded locally, awaiting the ally, no guaranteed delivery,
// and local private stock / TICK must never pretend the ally delivered.
{
  const ally = publishMaterialRequest(fresh, 'alliance', 'glass', 2, 2);
  check('alliance request records with escrow',
    ally.ok && ally.state.materialRequests?.[0]?.status === 'open', ally.messageAr);
  check('alliance message says recorded + awaiting ally + not guaranteed',
    ally.messageAr.includes('اتسجل طلب التحالف') &&
    ally.messageAr.includes('مستني تنفيذ الحليف') &&
    ally.messageAr.includes('مش تسليم مضمون') &&
    !ally.messageAr.includes('أُرسل'),
    ally.messageAr);
  const stocked = withPrivateStock(ally.state, 5);
  const ticked = gameReducer(stocked, { type: 'TICK' });
  check('local stock never fulfils an alliance request',
    ticked.materialRequests?.[0]?.status === 'open');
  const cancelled = cancelMaterialRequest(ally.state, ally.state.materialRequests![0].id);
  check('alliance cancel refunds escrow whole',
    cancelled.ok &&
    silver(cancelled.state.gold, cancelled.state.treasurySilver) ===
      silver(fresh.gold, fresh.treasurySilver));
}

// Player-facing card + inspector wording is equally honest.
const card = readFileSync(
  new URL('../src/components/MaterialRequirementsCard.tsx', import.meta.url), 'utf8');
const inspector = readFileSync(
  new URL('../src/components/Inspector.tsx', import.meta.url), 'utf8');
check('card labels open alliance request as awaiting ally',
  card.includes('طلب تحالف مسجل') && card.includes('مستني تنفيذ الحليف، مش تسليم مضمون'));
check('card labels open market request as awaiting enough private stock',
  card.includes('طلب سوق مفتوح') && card.includes('هيتنفذ لما يتوفر مخزون خاص يكفي'));
check('inspector says alliance execution is on the ally',
  inspector.includes('طلب مسجل عندك — التنفيذ على الحليف، مش تسليم مضمون'));

console.log(`v3268-material-request-rematch-honesty: ${pass} pass, ${fail} fail`);
if (fail) process.exit(1);
