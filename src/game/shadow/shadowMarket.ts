/**
 * Shadow Kingdoms — Element 4: shared-economy wiring.
 *
 * Shadows are net participants in the world economy, never issuers:
 * - BOURSE: a persona's accepted bourse trades (Element 3) are
 *   mirrored into the world-bourse volume record — the same
 *   WorldBourseKingdomVolume doc shape the online layer keeps — so
 *   the bourse panel can show shadow volume by name. Prices remain
 *   each kingdom's own B22 law; there is no shadow pricing fork (D-2).
 * - MARKET: kingdoms list real surplus stock (escrowed out of the
 *   seller's warehouse — a listing is goods, not a promise) under
 *   MAX_LISTINGS_PER_KINGDOM, and other kingdoms buy with real
 *   treasury gold. Settlement moves gold treasury→treasury and goods
 *   escrow→warehouse, with a ledger entry on BOTH sides: combined
 *   world conservation is untouched.
 * - EMBASSIES: agreements under MAX_EMBASSY_AGREEMENTS_PER_KINGDOM;
 *   an embassy-only listing trades only between partners. Local
 *   acceptance is a declared deterministic rule (slots free +
 *   proposer reputation >= 50) standing in for a remote king's
 *   answer; in the online world the same record is answered by the
 *   other king himself.
 * - WASH GUARD: the same pair may not trade the same resource in
 *   opposite directions within one month — the forensic chain's
 *   local form. A persona never initiates a trade without a
 *   stock/cover cause (its decide() and the market intents below
 *   both require one), so volume here is always real.
 */
import { appendGoldLedgerEntry } from '../goldLedger';
import { purseAdd, purseValueSilver } from '../silver';
import {
  MAX_EMBASSY_AGREEMENTS_PER_KINGDOM,
  MAX_LISTINGS_PER_KINGDOM,
  makeEmbassyAgreementId,
  type MarketListing,
} from '../../net/worldTypes';
import type { TradedResourceKey } from '../types';
import { personaFoodTotal } from './shadowPersonas';
import type {
  ShadowKingdomRecord,
  ShadowWorldEvent,
  ShadowWorldState,
} from './shadowTypes';

function warehouseOf(rec: ShadowKingdomRecord): Record<string, number> {
  return rec.state.warehouse as unknown as Record<string, number>;
}

function recordMarketInteraction(
  rec: ShadowKingdomRecord,
  otherUid: string,
  month: number,
  volume: number
): void {
  const list = rec.interactions[otherUid] ?? (rec.interactions[otherUid] = []);
  const entry = list.find((e) => e.month === month);
  if (entry) entry.marketVolume += volume;
  else list.push({ month, visas: 0, marketVolume: volume });
}

/** Mirror one month of accepted bourse trades into the world
 *  volume record (one doc per kingdom per day, as online). */
export function mirrorBourseVolumes(
  world: ShadowWorldState,
  rec: ShadowKingdomRecord,
  trades: Array<{ resource: string; side: 'buy' | 'sell'; qty: number }>,
  month: number
): void {
  if (trades.length === 0) return;
  const day = month * 30;
  let doc = world.bourseVolumes.find((v) => v.uid === rec.uid && v.day === day);
  if (!doc) {
    doc = { uid: rec.uid, day, counts: {}, updatedAt: day };
    world.bourseVolumes.push(doc);
  }
  for (const t of trades) {
    const key = t.resource as TradedResourceKey;
    doc.counts[key] = (doc.counts[key] ?? 0) + t.qty;
  }
  doc.updatedAt = day;
}

export function activeListingsOf(world: ShadowWorldState, uid: string): MarketListing[] {
  return world.listings.filter((l) => l.sellerUid === uid);
}

/** List real surplus: stock leaves the seller's warehouse into
 *  escrow at creation — a listing can never sell what isn't there. */
export function createListing(
  world: ShadowWorldState,
  rec: ShadowKingdomRecord,
  resource: TradedResourceKey,
  qty: number,
  unitPrice: number,
  month: number,
  embassyOnly = false
): MarketListing | null {
  if (qty <= 0 || unitPrice <= 0) return null;
  if (activeListingsOf(world, rec.uid).length >= MAX_LISTINGS_PER_KINGDOM) return null;
  const w = warehouseOf(rec);
  if ((w[resource] ?? 0) < qty) return null;
  world.listingSeq += 1;
  const id = `lst-${rec.uid}-${world.listingSeq}`;
  const listing: MarketListing = {
    id,
    sellerUid: rec.uid,
    sellerNameAr: rec.nameAr,
    resource,
    qty,
    unitPriceSilver: unitPrice,
    unitPrice,
    currencyVersion: 2,
    createdDay: month * 30,
    expiresDay: month * 30 + 30,
    embassyOnly,
    sellerReputation: Math.round(rec.state.reputation),
  };
  rec.state = {
    ...rec.state,
    warehouse: { ...rec.state.warehouse, [resource]: (w[resource] ?? 0) - qty },
  };
  world.listingEscrow[id] = qty;
  world.listings.push(listing);
  world.events.push({
    kind: 'listing-created', month, uid: rec.uid, resource, qty, unitPrice,
  });
  return listing;
}

export function hasActiveEmbassy(
  world: ShadowWorldState,
  aUid: string,
  bUid: string
): boolean {
  return world.embassies.some(
    (e) =>
      e.status === 'active' &&
      ((e.hostUid === aUid && e.guestUid === bUid) ||
        (e.hostUid === bUid && e.guestUid === aUid))
  );
}

export function proposeEmbassy(
  world: ShadowWorldState,
  proposer: ShadowKingdomRecord,
  other: ShadowKingdomRecord,
  month: number
): boolean {
  if (proposer.uid === other.uid) return false;
  if (hasActiveEmbassy(world, proposer.uid, other.uid)) return false;
  const countFor = (uid: string) =>
    world.embassies.filter(
      (e) => e.status === 'active' && (e.hostUid === uid || e.guestUid === uid)
    ).length;
  if (countFor(proposer.uid) >= MAX_EMBASSY_AGREEMENTS_PER_KINGDOM) return false;
  if (countFor(other.uid) >= MAX_EMBASSY_AGREEMENTS_PER_KINGDOM) return false;
  // Declared local acceptance rule (see header): a known, reputable
  // proposer is accepted; an unknown or disreputable one is not.
  if (proposer.state.reputation < 50) return false;
  world.embassies.push({
    id: makeEmbassyAgreementId(proposer.uid, other.uid),
    hostUid: proposer.uid,
    guestUid: other.uid,
    status: 'active',
    priceAgreed: 0,
    feeArrearsMonths: 0,
    createdMonth: month,
    hostNameAr: proposer.nameAr,
    guestNameAr: other.nameAr,
    updatedAt: month * 30,
  });
  world.events.push({ kind: 'embassy', month, aUid: proposer.uid, bUid: other.uid });
  return true;
}

/** Buy a listing outright: gold treasury→treasury, goods
 *  escrow→buyer warehouse, ledger entries on both sides. */
export function buyListing(
  world: ShadowWorldState,
  buyer: ShadowKingdomRecord,
  listingId: string,
  month: number
): boolean {
  const idx = world.listings.findIndex((l) => l.id === listingId);
  if (idx < 0) return false;
  const listing = world.listings[idx];
  if (listing.sellerUid === buyer.uid) return false;
  if (month * 30 > listing.expiresDay) return false;
  if (listing.embassyOnly && !hasActiveEmbassy(world, buyer.uid, listing.sellerUid)) {
    return false;
  }
  const seller = world.kingdoms.find((k) => k.uid === listing.sellerUid);
  if (!seller || seller.status === 'retired') return false;
  const total = listing.qty * listing.unitPriceSilver; // silver
  if (purseValueSilver({ gold: buyer.state.gold, silver: buyer.state.treasurySilver ?? 0 }) < total) return false;
  const pairKey = [buyer.uid, listing.sellerUid].sort().join('|');
  const washKey = `${pairKey}|${listing.resource}|${month}`;
  const direction = `${listing.sellerUid}->${buyer.uid}`;
  const seen = world.washMemory[washKey];
  if (seen && seen !== direction) return false; // opposite flow, same pair+resource+month
  world.washMemory[washKey] = direction;

  const day = month * 30;
  const buyerPurse = purseAdd({ gold: buyer.state.gold, silver: buyer.state.treasurySilver ?? 0 }, -total);
  const sellerPurse = purseAdd({ gold: seller.state.gold, silver: seller.state.treasurySilver ?? 0 }, total);
  buyer.state = {
    ...buyer.state,
    gold: buyerPurse.gold,
    treasurySilver: buyerPurse.silver,
    warehouse: {
      ...buyer.state.warehouse,
      [listing.resource]:
        (warehouseOf(buyer)[listing.resource] ?? 0) + (world.listingEscrow[listing.id] ?? listing.qty),
    },
    ledger: appendGoldLedgerEntry(
      buyer.state.ledger, day, 'trade', -total / 100,
      `شراء سوق عالمي ← ${seller.nameAr} — ${listing.resource} ×${listing.qty}`
    ),
  };
  seller.state = {
    ...seller.state,
    gold: sellerPurse.gold,
    treasurySilver: sellerPurse.silver,
    ledger: appendGoldLedgerEntry(
      seller.state.ledger, day, 'trade', total / 100,
      `بيع سوق عالمي ← ${buyer.nameAr} — ${listing.resource} ×${listing.qty}`
    ),
  };
  delete world.listingEscrow[listing.id];
  world.listings.splice(idx, 1);
  recordMarketInteraction(buyer, seller.uid, month, listing.qty);
  recordMarketInteraction(seller, buyer.uid, month, listing.qty);
  world.events.push({
    kind: 'market-sale', month,
    fromUid: seller.uid, toUid: buyer.uid,
    resource: listing.resource, qty: listing.qty, gold: total / 100,
  });
  return true;
}

/** Expire stale listings: escrowed stock returns to the seller. */
export function expireListings(world: ShadowWorldState, month: number): void {
  const day = month * 30;
  world.listings = world.listings.filter((l) => {
    if (day <= l.expiresDay) return true;
    const seller = world.kingdoms.find((k) => k.uid === l.sellerUid);
    if (seller && seller.status !== 'retired') {
      const w = warehouseOf(seller);
      seller.state = {
        ...seller.state,
        warehouse: {
          ...seller.state.warehouse,
          [l.resource]: (w[l.resource] ?? 0) + (world.listingEscrow[l.id] ?? l.qty),
        },
      };
    }
    delete world.listingEscrow[l.id];
    return false;
  });
}

/**
 * The Merchant's monthly market intent (Element 4 posture): list
 * real surplus at his own bourse price, seek embassies with the
 * nearest kingdoms. Called by the orchestrator only for records
 * whose persona seeks the market — the intent requires a cause
 * (surplus above his sell threshold), never volume for its own sake.
 */
export function runMarketIntents(
  world: ShadowWorldState,
  rec: ShadowKingdomRecord,
  month: number
): void {
  if (rec.status !== 'active') return;
  if (rec.params.seeksMarketAndEmbassies) {
    const food = personaFoodTotal(rec.state);
    if (food > rec.params.sellFoodAbove && rec.state.warehouse.crops > 20) {
      const price = Math.max(1, Math.round(rec.state.prices.crops));
      createListing(world, rec, 'crops', 10, price, month, false);
    }
    // Embassy-seeking: nearest active kingdom without an agreement.
    const others = world.kingdoms
      .filter((k) => k.uid !== rec.uid && k.status === 'active')
      .sort((a, b) => {
        const da = Math.max(Math.abs(a.pos.wx - rec.pos.wx), Math.abs(a.pos.wy - rec.pos.wy));
        const db = Math.max(Math.abs(b.pos.wx - rec.pos.wx), Math.abs(b.pos.wy - rec.pos.wy));
        return da - db || a.uid.localeCompare(b.uid);
      });
    for (const other of others) {
      if (proposeEmbassy(world, rec, other, month)) break; // one new embassy a month
    }
  }
  // Any hungry kingdom may buy a listed food good it needs — the
  // buyer-side cause is its own deficit against its own threshold.
  if (personaFoodTotal(rec.state) < rec.params.buyFoodBelow) {
    const offer = world.listings
      .filter((l) => l.sellerUid !== rec.uid && l.resource === 'crops')
      .sort((a, b) => a.unitPriceSilver - b.unitPriceSilver || a.id.localeCompare(b.id))[0];
    if (offer) buyListing(world, rec, offer.id, month);
  }
}
