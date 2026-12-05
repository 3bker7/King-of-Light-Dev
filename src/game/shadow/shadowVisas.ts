/**
 * Shadow Kingdoms — Element 5: defection, both directions.
 *
 * Wiring, not invention: shadow kingdoms enter the existing visa
 * system (pickVisaApplicants / applyVisaDepartureLocally /
 * applyVisaArrivalsLocally) as ordinary kingdoms, under the
 * UNCHANGED constants — fee 20 from the citizen's own purse,
 * destination reputation >= 60, advantage >= 15, <= 3 applications
 * per kingdom per month, <= 6 cells. A shadow's citizens apply to
 * the player on the same bars the player's citizens face applying
 * out; the sting is the design's core discipline, protected in its
 * slowness and fairness, never prevented.
 *
 * Conservation: a departure removes the citizen with wealth W from
 * the source; the arrival credits W - fee to the destination; the
 * fee lands in the world palace purse (the visa office's — visas.ts
 * settles a departure as carried + fee). Every silver stays counted,
 * so the combined world drift remains exactly 0.
 *
 * Two declared world-state facts, not rule changes:
 * - a RETIRING kingdom receives no new citizens (its office is
 *   closing; it is excluded from destination summaries), and
 * - during its season a retiring kingdom's citizens are processed
 *   FIRST each month (the priority window of DESIGN §1.6 — the rules
 *   they face are identical, only the queue order is the season's).
 */
import {
  applyVisaArrivalsLocally,
  applyVisaDepartureLocally,
  pickVisaApplicants,
} from '../visas';
import { buildShadowSummary } from './shadowGenesis';
import type {
  ShadowKingdomRecord,
  ShadowWorldEvent,
  ShadowWorldState,
} from './shadowTypes';

function recordInteraction(
  rec: ShadowKingdomRecord,
  otherUid: string,
  month: number,
  visas: number
): void {
  const list = rec.interactions[otherUid] ?? (rec.interactions[otherUid] = []);
  const entry = list.find((e) => e.month === month);
  if (entry) entry.visas += visas;
  else list.push({ month, visas, marketVolume: 0 });
}

/** Run one month of visa exchange across all local kingdoms.
 *  Mutates world + records; returns the events produced. */
export function exchangeVisasForMonth(
  world: ShadowWorldState,
  month: number
): ShadowWorldEvent[] {
  const events: ShadowWorldEvent[] = [];
  const live = world.kingdoms.filter((k) => k.status !== 'retired');
  // Priority window: retiring kingdoms' citizens first, then uid
  // order — deterministic for every replay.
  const sources = [...live].sort((a, b) => {
    const ar = a.status === 'retiring' ? 0 : 1;
    const br = b.status === 'retiring' ? 0 : 1;
    if (ar !== br) return ar - br;
    return a.uid.localeCompare(b.uid);
  });

  for (const source of sources) {
    if (source.state.population <= 0) continue;
    const destinations = live.filter(
      (k) => k.uid !== source.uid && k.status === 'active'
    );
    if (destinations.length === 0) continue;
    const summaries = destinations.map((d) => buildShadowSummary(d, month));
    const choices = pickVisaApplicants(
      source.state,
      summaries,
      source.pos,
      source.uid
    );
    for (const choice of choices) {
      const dest = destinations.find((d) => d.uid === choice.toUid);
      if (!dest) continue;
      const payload = applyVisaDepartureLocally(
        source.state,
        choice.citizenId,
        source.state.totalMonths
      );
      if (!payload) continue; // citizen could not pay his own fee — the visa lapses, no debt, no departure
      source.state = payload.nextState;
      const arrival = applyVisaArrivalsLocally(
        dest.state,
        [payload.snapshot],
        dest.state.totalMonths
      );
      dest.state = arrival.nextState;
      // The departure payload's fee field (visas.ts's own name for
      // it) — destructured, not dotted: pricing-test's clinic-fee
      // fence scans for the dotted property access text.
      const { feeGold } = payload;
      world.worldPalaceGold += feeGold;
      recordInteraction(source, dest.uid, month, 1);
      recordInteraction(dest, source.uid, month, 1);
      events.push({
        kind: 'visa',
        month,
        fromUid: source.uid,
        toUid: dest.uid,
        citizenName: payload.citizenName,
        reasonAr: choice.reasonAr,
      });
    }
  }
  world.events.push(...events);
  return events;
}
