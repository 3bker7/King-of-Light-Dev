// V3.99 — interdependence contracts (احمد: players/citizens must
// genuinely depend on each other, not only bourse/light buying).
// One law, five tasks: specialization (derived from settled
// deliveries), supply contracts, alliance rescue, state supply and
// labor-shift agreements. Promise -> execution -> settlement are
// separate; escrow is real silver; no double pay/deliver; reputation
// is a delivered/breached record, never granted points. No fake
// rewards: every daily line names a real shortage, surplus, due
// contract or filled/vacant seat. A real player counterparty rides
// counterpartyUid when network play exists; until then the named
// citizen owner/worker is the counterparty and that limit is declared.
import type {
  ChainResourceKey, Citizen, GameState, SupplyContract, SupplyContractKind,
} from './types';
import { STRINGS, nameOrFallbackAr } from './strings';
import { formatSilverAr, purseValueSilver, roundToCopperStep } from './silver';
import {
  citizensCountAr, contractsCountAr, contractsObjectCountAr,
  countedVerbAr, unitsCountAr, unitsObjectCountAr,
} from './countNounAr';

export interface SupplyOffer {
  id: string; kind: SupplyContractKind; counterpartyCitizenId: number;
  cubeId: number; slot: 0 | 1; adId?: string; workerCitizenId?: number;
  resource: ChainResourceKey; quantity: number; unitPriceSilver: number;
  escrowSilver: number; compensationCapSilver: number; reasonAr: string;
  lineAr: string;
}

const RESOURCES: ChainResourceKey[] = [
  'crops', 'fish', 'flour', 'bread', 'clothes', 'shoes', 'tools', 'meal', 'drink', 'wheat',
  // V3.149 production wheel: specialist goods are recurring inputs,
  // contracted with real escrow, never unguaranteed luxuries.
  'dates', 'honey', 'tea', 'wool', 'brick', 'glass', 'coal', 'steel', 'rubber', 'gears', 'lamb',
];
const FOOD: ChainResourceKey[] = ['bread', 'crops', 'fish', 'meal'];
const NEED_BY_THEME: Record<string, ChainResourceKey[]> = {
  bakery: ['flour'], mill: ['wheat'], shop: ['crops', 'fish', 'bread'],
  grand_market: ['crops', 'fish'], clothing_shop: ['clothes', 'shoes'],
  restaurant: ['bread', 'crops', 'lamb'], cafe: ['crops', 'drink', 'tea', 'honey', 'dates'],
  steel_furnace: ['coal'], gear_workshop: ['steel'], blacksmith: ['steel', 'coal'],
  carpenter: ['gears'], shoe_workshop: ['rubber'], weaver: ['wool'],
  brick_kiln: ['coal'], glass_furnace: ['coal'],
};
const storeKey = (cubeId: number, slot: number) => `${cubeId}:${slot}`;
// V3.1541: purses settle in half-silver steps to 99.5 — contract
// money reads the exact half, forged clamped at 99.5, so settling
// never destroys a citizen's or the treasury's half silver.
const citizenSilver = (c: Citizen) =>
  purseValueSilver({ gold: c.wealth, silver: c.wageSilver ?? 0 });
const withCitizenSilver = (c: Citizen, total: number): Citizen => {
  const t = Math.max(0, roundToCopperStep(total));
  return { ...c, wealth: Math.floor(t / 100), wageSilver: t % 100 };
};
const treasurySilverTotal = (s: GameState) =>
  purseValueSilver({ gold: s.gold, silver: s.treasurySilver ?? 0 });
const withTreasurySilver = (s: GameState, total: number) => {
  const t = Math.max(0, roundToCopperStep(total));
  return { gold: Math.floor(t / 100), treasurySilver: t % 100 };
};

/** V3.829: the good's Arabic name for the player's face. meal/drink
 * are chain goods with no STRINGS.resources entry; an unknown key is
 * declared, never shown raw (احمد Arabic-face rule). */
export function supplyResourceNameAr(resource: ChainResourceKey): string {
  if (resource === 'meal') return 'وجبة';
  if (resource === 'drink') return 'مشروب';
  return STRINGS.resources[resource as keyof typeof STRINGS.resources]
    ?? 'سلعة غير معروفة';
}

/** V3.829: rebuild an old saved contract reason (raw English key,
 * facts joined past 12 words) into short Arabic lines from its own
 * stored facts; unrecognized text only loses the raw key. */
function rebuildSupplyReasonAr(reasonAr: string, resource: ChainResourceKey): string {
  const name = supplyResourceNameAr(resource);
  let m = /^عقد توريد: (.+) يحتاج \S+ \(عنده (\d+)\) والمخزن فيه (\d+)$/.exec(reasonAr);
  if (m) return `عقد توريد: ${m[1]}\nيحتاج ${name}، عنده ${unitsCountAr(Number(m[2]))}\nالمخزن فيه ${unitsCountAr(Number(m[3]))}`;
  m = /^إنقاذ تحالف: غذاء غير ملبّى الشهر الماضي (\d+)\nوفائض \S+ عند (.+)$/.exec(reasonAr);
  if (m) return `إنقاذ جوع: غذاء غير ملبّى\nالشهر الماضي ${citizensCountAr(Number(m[1]))}\nفائض ${name} عند ${m[2]}`;
  m = /^توريد دولة: مخزون \S+ (\d+) أقل من حاجة\nالمملكة وفائض عند (.+)$/.exec(reasonAr);
  if (m) return `توريد دولة: مخزون ${name} ${unitsCountAr(Number(m[1]))}\nأقل من حاجة المملكة\nفائض عند ${m[2]}`;
  m = /^اتفاق عمل: علاوة بقاء مقعد (.+) عند (.+) \(أجر (\d+) ذهب\)$/.exec(reasonAr);
  if (m) return `اتفاق عمل: علاوة بقاء مقعد\n${m[1]} عند ${m[2]}\nأجر ${m[3]} ذهب`;
  return reasonAr.replace(new RegExp(`\\b${resource}\\b`, 'g'), name);
}

export function deriveSupplyOffers(state: GameState): SupplyOffer[] {
  const offers: SupplyOffer[] = [];
  const active = new Set((state.supplyContracts ?? [])
    .filter((c) => c.status === 'promised' || c.status === 'delivered')
    .map((c) => `${c.kind}:${c.cubeId}:${c.resource}:${c.adId ?? ''}`));
  const citizenById = new Map(state.citizens.map((c) => [c.id, c]));
  const push = (o: Omit<SupplyOffer, 'id' | 'escrowSilver' | 'compensationCapSilver' | 'lineAr'>) => {
    const key = `${o.kind}:${o.cubeId}:${o.resource}:${o.adId ?? ''}`;
    if (active.has(key) || o.quantity <= 0) return;
    const escrowSilver = o.quantity * o.unitPriceSilver;
    offers.push({
      ...o, escrowSilver,
      compensationCapSilver: Math.floor(escrowSilver * 0.2),
      id: `${key}:${state.totalMonths}`,
      // V3.829: each fact its own short visual line (احمد law
      // 2026-12-17); joined with the reason it passed 12 words.
      // V3.1556: escrow/cap are silver counts past a gold —
      // name gold and silver, never the raw count.
      // V3.1677: contract counts name their unit («وحدة»/«عقدًا»),
      // never a naked number on the player's face.
      // V3.1577: the unit price itself can pass a gold (labor
      // premium at wage 25 = 250 silver) — name it the same way.
      lineAr: `${o.reasonAr}\n${unitsCountAr(o.quantity)} × ${formatSilverAr(o.unitPriceSilver)}\nضمان ${formatSilverAr(escrowSilver)}\nتعويض مثبت بسقف ${formatSilverAr(Math.floor(escrowSilver * 0.2))}`,
    });
  };

  for (const cube of state.cubes) {
    if (typeof cube.privateOwnerId !== 'number') continue;
    const owner = citizenById.get(cube.privateOwnerId);
    if (!owner) continue;
    for (const slot of [0, 1] as const) {
      const theme = slot === 0 ? cube.themeId : cube.secondThemeId;
      if (!theme) continue;
      const store = state.chains.stores[storeKey(cube.id, slot)];
      if (!store) continue;
      // 1) Supply: a real private business is short of an input the
      // kingdom warehouse really holds. Owner escrows his own silver.
      for (const resource of NEED_BY_THEME[theme] ?? []) {
        if (!RESOURCES.includes(resource)) continue;
        const have = Math.floor(store[resource] ?? 0);
        const warehouseHave = Math.floor(state.warehouse[resource as keyof typeof state.warehouse] ?? 0);
        if (have < 10 && warehouseHave > 0) {
          const quantity = Math.min(20, 10 - have, warehouseHave);
          const unitPriceSilver = Math.max(1, Math.round(state.prices[resource as keyof typeof state.prices] ?? 5));
          if (citizenSilver(owner) >= quantity * unitPriceSilver) {
            push({
              kind: 'supply', counterpartyCitizenId: owner.id, cubeId: cube.id, slot,
              resource, quantity, unitPriceSilver,
              reasonAr: `عقد توريد: ${owner.name}\nيحتاج ${supplyResourceNameAr(resource)}، عنده ${unitsCountAr(have)}\nالمخزن فيه ${unitsCountAr(warehouseHave)}`,
            });
          }
        }
      }
      // 2) State supply + 3) rescue: a private surplus meets a
      // measured kingdom shortage / hunger. Treasury escrows.
      for (const resource of RESOURCES) {
        const surplus = Math.floor(store[resource] ?? 0) - 10;
        if (surplus <= 0) continue;
        const warehouseHave = Math.floor(state.warehouse[resource as keyof typeof state.warehouse] ?? 0);
        const unitPriceSilver = Math.max(1, Math.round(state.prices[resource as keyof typeof state.prices] ?? 5));
        const rescue = FOOD.includes(resource)
          && (state.hungerFlag || (state.lastMonthStats.unmetFood ?? 0) > 0);
        const stateNeed = warehouseHave < Math.max(10, state.population * 2);
        if (!rescue && !stateNeed) continue;
        const quantity = Math.min(20, surplus);
        if (treasurySilverTotal(state) < quantity * unitPriceSilver) continue;
        push({
          kind: rescue ? 'rescue' : 'state_supply',
          counterpartyCitizenId: owner.id, cubeId: cube.id, slot,
          resource, quantity, unitPriceSilver,
          reasonAr: rescue
            ? `إنقاذ جوع: غذاء غير ملبّى\nالشهر الماضي ${citizensCountAr(state.lastMonthStats.unmetFood ?? 0)}\nفائض ${supplyResourceNameAr(resource)} عند ${owner.name}`
            : `توريد دولة: مخزون ${supplyResourceNameAr(resource)} ${unitsCountAr(warehouseHave)}\nأقل من حاجة المملكة\nفائض عند ${owner.name}`,
        });
      }
    }
  }

  // 4) Labor shift: premium escrowed by the owner, released to the
  // worker only if the seat is still filled by him at settlement.
  for (const ad of state.privateAds) {
    if (ad.filledBy === null) continue;
    const owner = citizenById.get(ad.ownerId);
    const worker = citizenById.get(ad.filledBy);
    if (!owner || !worker) continue;
    const premium = Math.max(10, Math.round(ad.wage * 10)); // 10% of monthly wage, in silver
    if (citizenSilver(owner) < premium) continue;
    push({
      kind: 'labor_shift', counterpartyCitizenId: owner.id, cubeId: ad.cubeId,
      slot: 0, adId: ad.id, workerCitizenId: worker.id,
      resource: 'bread', quantity: 1, unitPriceSilver: premium,
      reasonAr: `اتفاق عمل: علاوة بقاء مقعد\n${worker.name} عند ${owner.name}\nأجر ${ad.wage} ذهب`,
    });
  }
  return offers.slice(0, 12);
}

export interface ContractResult {
  state: GameState; ok: boolean; toastAr: string;
}
const fail = (state: GameState, toastAr: string): ContractResult => ({ state, ok: false, toastAr });

export function acceptSupplyOffer(state: GameState, offerId: string): ContractResult {
  const offer = deriveSupplyOffers(state).find((o) => o.id === offerId);
  if (!offer) return fail(state, 'العرض لم يعد قائمًا — تغير المخزون أو الحاجة الحقيقية');
  if ((state.supplyContracts ?? []).some((c) => c.id === offerId)) {
    return fail(state, 'العقد موجود بالفعل — لا وعد مزدوج');
  }
  let citizens = state.citizens;
  let treasury = { gold: state.gold, treasurySilver: state.treasurySilver ?? 0 };
  if (offer.kind === 'state_supply' || offer.kind === 'rescue') {
    if (treasurySilverTotal(state) < offer.escrowSilver) return fail(state, 'الخزينة لا تكفي ضمان العقد');
    treasury = withTreasurySilver(state, treasurySilverTotal(state) - offer.escrowSilver);
  } else {
    const owner = citizens.find((c) => c.id === offer.counterpartyCitizenId);
    if (!owner || citizenSilver(owner) < offer.escrowSilver) return fail(state, 'المالك لا تكفي سيولته ضمان العقد');
    citizens = citizens.map((c) => c.id === owner.id
      ? withCitizenSilver(c, citizenSilver(c) - offer.escrowSilver) : c);
  }
  const contract: SupplyContract = {
    id: offer.id, kind: offer.kind,
    counterpartyCitizenId: offer.counterpartyCitizenId,
    cubeId: offer.cubeId, slot: offer.slot, adId: offer.adId,
    workerCitizenId: offer.workerCitizenId, resource: offer.resource,
    quantity: offer.quantity, deliveredQuantity: 0,
    unitPriceSilver: offer.unitPriceSilver, escrowSilver: offer.escrowSilver,
    compensationCapSilver: offer.compensationCapSilver,
    createdMonth: state.totalMonths, dueMonth: state.totalMonths + 1,
    status: 'promised', reasonAr: offer.reasonAr,
  };
  return {
    ok: true,
    toastAr: `وُعد بالعقد وحُجز الضمان ${formatSilverAr(offer.escrowSilver)} — التنفيذ\nثم الدفع، لا دفع قبل التسليم`,
    state: {
      ...state, citizens, ...treasury,
      citizenWealth: citizens.reduce((a, c) => a + Math.floor(c.wealth), 0),
      supplyContracts: [...(state.supplyContracts ?? []), contract],
    },
  };
}

export function deliverSupplyContract(state: GameState, contractId: string): ContractResult {
  const contract = (state.supplyContracts ?? []).find((c) => c.id === contractId);
  if (!contract || contract.status !== 'promised') return fail(state, 'لا تنفيذ مكرر — العقد ليس في حالة وعد');
  const remaining = contract.quantity - contract.deliveredQuantity;
  if (contract.kind === 'labor_shift') {
    const ad = state.privateAds.find((a) => a.id === contract.adId);
    if (!ad || ad.filledBy !== contract.workerCitizenId) {
      return fail(state, 'المقعد لم يعد ممتلئًا بالعامل نفسه — الحساب\nهيبقى إخلالًا/ردًا لا علاوة');
    }
    return {
      ok: true, toastAr: 'المقعد ما زال ممتلئًا بالعامل — جاهز لدفع العلاوة',
      state: { ...state, supplyContracts: replace(state, { ...contract, deliveredQuantity: 1, status: 'delivered' }) },
    };
  }
  const warehouse = { ...state.warehouse };
  const stores = { ...state.chains.stores };
  const key = storeKey(contract.cubeId, contract.slot);
  const store = stores[key] ? { ...stores[key] } : null;
  if (!store) return fail(state, 'مخزن المنشأة غير موجود — لا تسليم وهمي');
  let moved = 0;
  if (contract.kind === 'supply') {
    moved = Math.min(remaining, Math.floor(warehouse[contract.resource as keyof typeof warehouse] ?? 0));
    if (moved <= 0) return fail(state, 'المخزن المركزي لا يحمل الكمية — لا تسليم من لا شيء');
    warehouse[contract.resource as keyof typeof warehouse] -= moved;
    store[contract.resource] = (store[contract.resource] ?? 0) + moved;
  } else {
    moved = Math.min(remaining, Math.floor(store[contract.resource] ?? 0));
    if (moved <= 0) return fail(state, 'فائض المالك اختفى — لا تسليم وهمي');
    store[contract.resource] -= moved;
    warehouse[contract.resource as keyof typeof warehouse] =
      (warehouse[contract.resource as keyof typeof warehouse] ?? 0) + moved;
  }
  stores[key] = store;
  const deliveredQuantity = contract.deliveredQuantity + moved;
  return {
    ok: true,
    toastAr: `نُفّذ التسليم ${unitsCountAr(moved)} من ${unitsObjectCountAr(contract.quantity)}\n${supplyResourceNameAr(contract.resource)} — الدفع يحرر الضمان\nمرة واحدة`,
    state: {
      ...state, warehouse, chains: { ...state.chains, stores },
      supplyContracts: replace(state, {
        ...contract, deliveredQuantity,
        status: deliveredQuantity >= contract.quantity ? 'delivered' : 'promised',
      }),
    },
  };
}

function replace(state: GameState, next: SupplyContract): SupplyContract[] {
  return (state.supplyContracts ?? []).map((c) => (c.id === next.id ? next : c));
}

export function settleSupplyContract(state: GameState, contractId: string): ContractResult {
  const contract = (state.supplyContracts ?? []).find((c) => c.id === contractId);
  if (!contract || contract.status === 'settled' || contract.status === 'breached') {
    return fail(state, 'العقد خلص خلاص — لا دفع مرتين');
  }
  const full = contract.deliveredQuantity >= contract.quantity;
  if (!full && state.totalMonths < contract.dueMonth && contract.deliveredQuantity === 0) {
    return fail(state, 'لم يحن الموعد ولا تسليم بعد — نفّذ\nأولًا أو انتظر الموعد');
  }
  const deliveredValue = contract.deliveredQuantity * contract.unitPriceSilver;
  const undelivered = contract.quantity - contract.deliveredQuantity;
  const refund = Math.max(0, contract.escrowSilver - deliveredValue);
  // Proven direct loss only: replacement premium at today's real
  // price over the locked price, capped. No hypothetical profit.
  const currentPrice = Math.max(1, Math.round(
    state.prices[contract.resource as keyof typeof state.prices] ?? contract.unitPriceSilver));
  const provenLoss = full || contract.kind === 'labor_shift' ? 0
    : Math.min(contract.compensationCapSilver,
      undelivered * Math.max(0, currentPrice - contract.unitPriceSilver));

  let citizens = state.citizens;
  let treasuryTotal = treasurySilverTotal(state);
  const creditCitizen = (id: number | undefined, silver: number) => {
    if (!id || silver <= 0) return;
    citizens = citizens.map((c) => c.id === id
      ? withCitizenSilver(c, citizenSilver(c) + silver) : c);
  };
  const debitCitizen = (id: number, silver: number): number => {
    const c = citizens.find((x) => x.id === id);
    if (!c || silver <= 0) return 0;
    const paid = Math.min(silver, citizenSilver(c));
    citizens = citizens.map((x) => x.id === id
      ? withCitizenSilver(x, citizenSilver(x) - paid) : x);
    return paid;
  };

  if (contract.kind === 'supply') {
    treasuryTotal += deliveredValue; // owner escrow -> treasury
    creditCitizen(contract.counterpartyCitizenId, refund);
    const paidCompensation = Math.min(provenLoss, treasuryTotal);
    treasuryTotal -= paidCompensation;
    creditCitizen(contract.counterpartyCitizenId, paidCompensation);
  } else if (contract.kind === 'labor_shift') {
    if (full) creditCitizen(contract.workerCitizenId, deliveredValue);
    else creditCitizen(contract.counterpartyCitizenId, refund);
  } else {
    creditCitizen(contract.counterpartyCitizenId, deliveredValue);
    treasuryTotal += refund;
    const paid = debitCitizen(contract.counterpartyCitizenId, provenLoss);
    treasuryTotal += paid;
  }
  const treasury = withTreasurySilver(state, treasuryTotal);
  return {
    ok: true,
    toastAr: full
      ? `سُوّي العقد: ${formatSilverAr(deliveredValue)} مقابل تسليم كامل —\nسجل سمعة حقيقي لا نقاط`
      : `إخلال جزئي: دُفع ${formatSilverAr(deliveredValue)}\nرُد ${formatSilverAr(refund)}\nتعويض خسارة مثبتة بسقف ${formatSilverAr(contract.compensationCapSilver)}`,
    state: {
      ...state, citizens, ...treasury,
      citizenWealth: citizens.reduce((a, c) => a + Math.floor(c.wealth), 0),
      supplyContracts: replace(state, {
        ...contract, escrowSilver: 0,
        status: full ? 'settled' : 'breached', settledMonth: state.totalMonths,
      }),
    },
  };
}

export function sanitizeSupplyContractsOnHydrate(
  raw: unknown, citizenIds: ReadonlySet<number>,
): SupplyContract[] | undefined {
  if (!Array.isArray(raw) || raw.length === 0) return undefined;
  const seen = new Set<string>();
  const out: SupplyContract[] = [];
  for (const r of raw as Array<Partial<SupplyContract>>) {
    if (!r || typeof r.id !== 'string' || seen.has(r.id)) continue;
    if (!['supply', 'state_supply', 'rescue', 'labor_shift'].includes(r.kind ?? '')) continue;
    if (typeof r.counterpartyCitizenId !== 'number' || !citizenIds.has(r.counterpartyCitizenId)) continue;
    if (!RESOURCES.includes(r.resource as ChainResourceKey)) continue;
    const quantity = Math.max(1, Math.min(20, Math.floor(r.quantity ?? 0)));
    const unitPriceSilver = Math.max(1, Math.floor(r.unitPriceSilver ?? 0));
    const deliveredQuantity = Math.max(0, Math.min(quantity, Math.floor(r.deliveredQuantity ?? 0)));
    const status = ['promised', 'delivered', 'settled', 'breached'].includes(r.status ?? '')
      ? r.status! : 'promised';
    seen.add(r.id);
    out.push({
      id: r.id, kind: r.kind!, counterpartyCitizenId: r.counterpartyCitizenId,
      counterpartyUid: typeof r.counterpartyUid === 'string' ? r.counterpartyUid : undefined,
      cubeId: Math.floor(r.cubeId ?? -1), slot: r.slot === 1 ? 1 : 0,
      adId: typeof r.adId === 'string' ? r.adId : undefined,
      workerCitizenId: typeof r.workerCitizenId === 'number' ? r.workerCitizenId : undefined,
      resource: r.resource!, quantity, deliveredQuantity, unitPriceSilver,
      escrowSilver: status === 'settled' || status === 'breached' ? 0
        : Math.max(0, Math.min(quantity * unitPriceSilver, Math.floor(r.escrowSilver ?? 0))),
      compensationCapSilver: Math.max(0, Math.floor(r.compensationCapSilver ?? 0)),
      createdMonth: Math.floor(r.createdMonth ?? 0),
      dueMonth: Math.floor(r.dueMonth ?? 0),
      status, settledMonth: typeof r.settledMonth === 'number' ? r.settledMonth : undefined,
      reasonAr: typeof r.reasonAr === 'string'
        ? rebuildSupplyReasonAr(r.reasonAr, r.resource!) : 'عقد توريد',
    });
  }
  return out.length ? out : undefined;
}

/** Specialization + reputation derived ONLY from settled/breached
 * contract records. No record = «غير منشور», never zero/perfect. */
export function deriveInterdependenceLines(state: GameState): string[] {
  const contracts = state.supplyContracts ?? [];
  const settled = contracts.filter((c) => c.status === 'settled');
  const breached = contracts.filter((c) => c.status === 'breached');
  const byResource = new Map<string, number>();
  for (const c of settled) byResource.set(c.resource, (byResource.get(c.resource) ?? 0) + c.deliveredQuantity);
  // V3.805: Arabic resource names, each on its own visual line —
  // never the raw English key joined into one long line.
  const specLines = [...byResource.entries()].sort((a, b) => b[1] - a[1])
    .map(([r, q]) =>
      `${supplyResourceNameAr(r as ChainResourceKey)}: ${unitsCountAr(q)}`);
  const due = contracts.filter((c) => c.status === 'promised' || c.status === 'delivered');
  return [
    ...(specLines.length
      ? ['تخصصه باين من التسليم:', ...specLines]
      : ['تخصصه لسه مش باين — لا عقد خلص بعد']),
    // V3.2060 — due adjective agrees: قائم 1/11, قائمان 2,
    // قائمة kept at 0/3+ (عقود non-human plural).
    contracts.length
      ? `سمعة عقود: خلصت ${contractsObjectCountAr(settled.length)} من ${contractsObjectCountAr(settled.length + breached.length)}\nما كملتش ${contractsObjectCountAr(breached.length)}، ${countedVerbAr(due.length, 'قائم', 'قائمان', 'قائمة')} ${contractsCountAr(due.length)}`
      : 'سمعة عقود: غير منشور — لا سجل بعد',
    // V3.829: due month / reason / delivered each own short line.
    ...due.map((c) => `ميعاده شهر ${c.dueMonth + 1}:\n${c.reasonAr}\nسُلّم ${unitsCountAr(c.deliveredQuantity)} من ${unitsObjectCountAr(c.quantity)}`),
  ];
}
