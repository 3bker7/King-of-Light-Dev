// V3.193 — material chip four routes (احمد, screenshot 2026-12-13):
// build producer / buy from bourse (existing real actions) /
// publish a buy request in the market / request from the alliance
// (friends — alliance — embassies). The two request routes live
// here: real escrow silver leaves the treasury at publish, cancel
// refunds it whole, and a market request fulfils only from a real
// private store's stock (goods -> warehouse, escrow -> owner).
// An alliance request records only when a real ally exists; the
// caller passes the live allied count and zero refuses honestly.
// V3.268: an open market request is rematched periodically (every
// TICK) when real local private stock arrives later, through the
// same settlement below. An alliance request is only a recorded
// request awaiting the ally — no server sends it and no delivery
// is guaranteed, and player text says exactly that.
// V3.343: settlement into the central warehouse respects the same
// per-good storage capacity every other inflow respects. Publish
// refuses before escrow when the headroom cannot hold the whole
// quantity, and fulfilment (publish-time or rematch) never adds
// past the cap: the request stays open with its escrow held and
// the private store untouched until space frees or it is cancelled.
import type { GameState, MaterialRequest, TradedResourceKey } from './types';
import { getStorageHeadroom } from './constants';
import { getEffectiveBuyPrice } from './economy';
import { formatSilverAr, purseValueSilver, roundToCopperStep } from './silver';
import { unitsCountAr } from './countNounAr';

export interface MaterialRequestResult {
  state: GameState;
  ok: boolean;
  messageAr: string;
}

// V3.1916: refusal/success faces name quantities in units via
// unitsCountAr — bare counts hid what was counted.
// V3.1555: publish/cancel messages name the escrow gold and
// silver through formatSilverAr — quantity x price routinely
// passes one gold and the raw silver count hid the gold part.
// V3.1542: purses settle in half-silver steps to 99.5 — request
// money reads the exact half, forged clamped at 99.5, so publish,
// cancel and fulfilment never destroy a half silver.
const treasurySilverTotal = (s: GameState) =>
  purseValueSilver({ gold: s.gold, silver: s.treasurySilver ?? 0 });
const withTreasurySilver = (s: GameState, total: number) => {
  const t = Math.max(0, roundToCopperStep(total));
  return { gold: Math.floor(t / 100), treasurySilver: t % 100 };
};

export function openMaterialRequest(
  state: GameState,
  channel: 'market' | 'alliance',
  resource: TradedResourceKey
): MaterialRequest | undefined {
  return (state.materialRequests ?? []).find(
    (r) => r.channel === channel && r.resource === resource && r.status === 'open'
  );
}

export function publishMaterialRequest(
  state: GameState,
  channel: 'market' | 'alliance',
  resource: TradedResourceKey,
  quantity: number,
  alliedCount: number
): MaterialRequestResult {
  const qty = Math.floor(quantity);
  if (!Number.isFinite(qty) || qty < 1) {
    return { state, ok: false, messageAr: 'الكمية لازم تكون واحدة على الأقل' };
  }
  if (channel === 'alliance' && alliedCount < 1) {
    return {
      state,
      ok: false,
      messageAr: 'لا يوجد حليف أو سفارة بعد — الطلب\nلا يُسجَّل على فراغ',
    };
  }
  if (openMaterialRequest(state, channel, resource)) {
    return { state, ok: false, messageAr: 'يوجد طلب مفتوح لنفس الخامة في نفس الجهة' };
  }
  if (channel === 'market') {
    const headroom = getStorageHeadroom(state.cubes, state.warehouse, resource);
    if (headroom < qty) {
      return {
        state,
        ok: false,
        messageAr: `مساحة تخزين الخامة ما تكفيش الطلب\nفاضي ${unitsCountAr(headroom)} والمطلوب ${unitsCountAr(qty)}\nالطلب ما اتنشرش ولا اتحجز ضمان`,
      };
    }
  }
  const unitPriceSilver = Math.max(
    1,
    Math.round(getEffectiveBuyPrice(state.prices[resource], state.cubes, state.citizens))
  );
  const escrowSilver = unitPriceSilver * qty;
  const treasury = treasurySilverTotal(state);
  if (treasury < escrowSilver) {
    return { state, ok: false, messageAr: 'الخزنة لا تكفي ضمان الطلب' };
  }
  const request: MaterialRequest = {
    id: `matreq:${channel}:${resource}:${state.day}:${(state.materialRequests ?? []).length}`,
    channel,
    resource,
    quantity: qty,
    unitPriceSilver,
    escrowSilver,
    createdDay: state.day,
    status: 'open',
  };
  const published: GameState = {
    ...state,
    ...withTreasurySilver(state, treasury - escrowSilver),
    materialRequests: [...(state.materialRequests ?? []), request],
  };
  // A market request meets real local supply at once when a private
  // store actually holds the goods; otherwise it stays open (and
  // cancellable) — never fulfilled from thin air.
  if (channel === 'market') {
    const fulfilled = tryFulfillFromPrivateStore(published, request.id);
    if (fulfilled.ok) return fulfilled;
  }
  return {
    state: published,
    ok: true,
    messageAr:
      channel === 'market'
        ? `نُشر طلب الشراء في السوق بضمان ${formatSilverAr(escrowSilver)}\n— هيتنفذ لما يتوفر مخزون خاص يكفي ومساحة\nتخزين تستوعبه`
        : `اتسجل طلب الحليف بضمان ${formatSilverAr(escrowSilver)} — مستني\nتنفيذ الحليف، مش تسليم مضمون`,
  };
}

export function tryFulfillFromPrivateStore(
  state: GameState,
  requestId: string
): MaterialRequestResult {
  const request = (state.materialRequests ?? []).find((r) => r.id === requestId);
  if (!request || request.status !== 'open' || request.channel !== 'market') {
    return { state, ok: false, messageAr: 'لا طلب سوق مفتوح بهذا الرقم' };
  }
  const headroom = getStorageHeadroom(
    state.cubes, state.warehouse, request.resource);
  if (headroom < request.quantity) {
    return {
      state,
      ok: false,
      messageAr: `مساحة تخزين الخامة ما تكفيش تنفيذ الطلب\nفاضي ${unitsCountAr(headroom)} والمطلوب ${unitsCountAr(request.quantity)}\nالطلب لسه مفتوح بضمانه لحد ما تفضى مساحة أو تلغيه`,
    };
  }
  for (const cube of state.cubes) {
    if (typeof cube.privateOwnerId !== 'number') continue;
    for (const slot of [0, 1] as const) {
      const key = `${cube.id}:${slot}`;
      const store = state.chains.stores[key];
      const stock = store?.[request.resource as keyof typeof store] as number | undefined;
      if (!store || !stock || stock < request.quantity) continue;
      const owner = state.citizens.find((c) => c.id === cube.privateOwnerId);
      if (!owner) continue;
      const ownerSilver =
        purseValueSilver({ gold: owner.wealth, silver: owner.wageSilver ?? 0 }) +
        request.escrowSilver;
      return {
        ok: true,
        messageAr: `نُفّذ طلب السوق من مخزون خاص حقيقي\nوصل المخزن: ${unitsCountAr(request.quantity)}`,
        state: {
          ...state,
          warehouse: {
            ...state.warehouse,
            [request.resource]: (state.warehouse[request.resource] ?? 0) + request.quantity,
          },
          citizens: state.citizens.map((c) =>
            c.id === owner.id
              ? { ...c, wealth: Math.floor(ownerSilver / 100), wageSilver: ownerSilver % 100 }
              : c
          ),
          chains: {
            ...state.chains,
            stores: {
              ...state.chains.stores,
              [key]: { ...store, [request.resource]: stock - request.quantity },
            },
          },
          materialRequests: (state.materialRequests ?? []).map((r) =>
            r.id === request.id
              ? { ...r, status: 'fulfilled' as const, fulfilledByCitizenId: owner.id }
              : r
          ),
        },
      };
    }
  }
  return { state, ok: false, messageAr: 'لا مخزون خاص يكفي الطلب بعد' };
}

export interface MaterialRematchResult {
  state: GameState;
  fulfilled: MaterialRequest[];
  messagesAr: string[];
}

/**
 * V3.268 periodic rematch: every open MARKET request is retried
 * against real local private stock that may have arrived after
 * publish, oldest first, through the exact same settlement as at
 * publish (goods -> warehouse, escrow -> owner). Alliance requests
 * are never settled here — local stock is not the ally delivering.
 * No open market request returns the state untouched.
 */
export function rematchOpenMaterialRequests(
  state: GameState
): MaterialRematchResult {
  const open = (state.materialRequests ?? [])
    .filter((r) => r.channel === 'market' && r.status === 'open')
    .sort((a, b) => a.createdDay - b.createdDay);
  if (open.length === 0) return { state, fulfilled: [], messagesAr: [] };
  let next = state;
  const fulfilled: MaterialRequest[] = [];
  const messagesAr: string[] = [];
  for (const request of open) {
    const res = tryFulfillFromPrivateStore(next, request.id);
    if (!res.ok) continue;
    next = res.state;
    const done = (next.materialRequests ?? []).find((r) => r.id === request.id);
    if (done) fulfilled.push(done);
    messagesAr.push(res.messageAr);
  }
  return { state: next, fulfilled, messagesAr };
}

export function cancelMaterialRequest(
  state: GameState,
  requestId: string
): MaterialRequestResult {
  const request = (state.materialRequests ?? []).find((r) => r.id === requestId);
  if (!request || request.status !== 'open') {
    return { state, ok: false, messageAr: 'لا طلب مفتوح بهذا الرقم' };
  }
  return {
    ok: true,
    messageAr: `أُلغي الطلب ورجع الضمان ${formatSilverAr(request.escrowSilver)} للخزنة`,
    state: {
      ...state,
      ...withTreasurySilver(state, treasurySilverTotal(state) + request.escrowSilver),
      materialRequests: (state.materialRequests ?? []).map((r) =>
        r.id === request.id ? { ...r, status: 'cancelled' as const } : r
      ),
    },
  };
}

export function sanitizeMaterialRequestsOnHydrate(
  raw: unknown
): MaterialRequest[] | undefined {
  if (!Array.isArray(raw)) return undefined;
  const out: MaterialRequest[] = [];
  for (const r of raw as Array<Partial<MaterialRequest>>) {
    if (
      !r || typeof r.id !== 'string' ||
      (r.channel !== 'market' && r.channel !== 'alliance') ||
      typeof r.resource !== 'string' ||
      !Number.isFinite(r.quantity) || (r.quantity as number) < 1 ||
      !Number.isFinite(r.escrowSilver) || (r.escrowSilver as number) < 0 ||
      (r.status !== 'open' && r.status !== 'fulfilled' && r.status !== 'cancelled')
    ) continue;
    out.push({
      id: r.id,
      channel: r.channel,
      resource: r.resource as TradedResourceKey,
      quantity: Math.floor(r.quantity as number),
      unitPriceSilver: Math.max(1, Math.floor(r.unitPriceSilver ?? 1)),
      escrowSilver: Math.floor(r.escrowSilver as number),
      createdDay: Math.floor(r.createdDay ?? 0),
      status: r.status,
      ...(typeof r.fulfilledByCitizenId === 'number'
        ? { fulfilledByCitizenId: r.fulfilledByCitizenId }
        : {}),
    });
  }
  return out.length ? out : undefined;
}
