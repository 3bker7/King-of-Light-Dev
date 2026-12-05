/**
 * meetings — the meeting engine (NoorBrain link study S5:
 * NB-058 + NB-060 + NB-059, 2026-12-05). Where situations
 * come from: men go where their lives take them (townPlaces
 * gather, through the MovementView seam), the men in each
 * place are paired off, and what a meeting becomes is read
 * off the two men before anything is drawn.
 *
 * Source: NoorBrain Town.ts meet/monthInTown (dev repo main,
 * read 2026-12-05), with the study's §4 decoupling applied:
 *
 *   1. THE QUARREL IS DECOUPLED. His meet() resolves a
 *      quarrel on the spot (Town -> Quarrel). Ours NEVER
 *      does: the quarrel branch produces a SITUATION RECORD
 *      {kind:'quarrel', stake, parties, public} and stops.
 *      Our processor resolves it (S6) — the single decision
 *      owner rule (§3.1). A Meeting therefore carries no
 *      winner, no acts, no outcome.
 *   2. Seed discipline: the greeting draw and the in-place
 *      pairing shuffle take the caller's seeded rng (his
 *      `rnd` is injected — structurally identical).
 *   3. NB-060 copied: a dispute is PUBLIC when the place is
 *      the market or the palace.
 *   4. NB-059 (E21) separates request from rivalry through
 *      townPlaces.wantBetween/aheadOf — a shared want alone
 *      never makes a request.
 *
 * Inputs the engine does NOT own: closeness (NB-019's field,
 * read through the caller's lookup) and wrongs (the book of
 * what passed between men — the caller's read; until a real
 * wrongs store exists the live caller passes an empty book
 * and no grudge-quarrel fires; the NB-008 store at S10 is
 * the designated source). Declared effects (§4 step 4): a
 * kindness writes a memory episode and a request opens a
 * petition path — both are the CONSUMER's writes, not the
 * generator's; his explicit gap stays declared here too:
 * kindness does not become a debt and a request does not
 * become a promise in this step.
 *
 * ADAPTED stakes (his silver figures are NOT copied): a
 * grudge stake's worth is the wrong's own recorded amount
 * (our units, from the caller's book); a rivalry stake's
 * worth is the two men's wealth gap in silver (the visible
 * gap between them: |wealth diff| × 100, the silver.ts rate).
 * No floor is invented.
 */
import {
  gather,
  wantBetween,
  type Place,
  type WantCarrier,
} from './localModel/townPlaces';
import type { MovementClaimant } from './movementView';

export type MeetingKind = 'nothing' | 'quarrel' | 'request' | 'kindness' | 'slight';

/** The decoupled quarrel: a situation for OUR processor to
 *  resolve (S6). Carries no outcome by design. */
export interface SituationRecord {
  kind: 'quarrel';
  stake: { what: string; worth: number; public: boolean };
  parties: [number, number];
  cause: 'grudge' | 'rivalry';
}

export interface Meeting {
  kind: MeetingKind;
  place: Place;
  a: number;
  b: number;
  /** in words, what happened */
  why: string;
  /** present only when kind === 'quarrel' */
  situation?: SituationRecord;
}

/** A wrong one man did another that he still carries. */
export interface HeldWrong {
  topic: string;
  amount: number;
}

/** The reads the engine needs and does not own. */
export interface MeetingInputs {
  /** NB-019 closeness between two citizens, 0..1 */
  closenessOf: (aId: number, bId: number) => number;
  /** the wrong BY `byId` AGAINST `againstId` still held, if any */
  wrongBetween: (againstId: number, byId: number) => HeldWrong | null;
}

/** A party as the engine reads him: the townPlaces carrier
 *  plus standing. MovementClaimant satisfies this. */
export interface MeetingParty extends WantCarrier {
  standing: number;
}

/** The carrier the engine reads for one claimant: the formed
 *  want (S3) leads his wants at its formation strength — it
 *  is the want he carries, so it is what a meeting is read
 *  off. Pure. */
export function meetingCarrierOf(c: MovementClaimant): MeetingParty {
  if (!c.want) return c;
  const rest = c.wants.filter((w) => w.kind !== c.want);
  return {
    ...c,
    wants: [
      { kind: c.want, strength: c.wantStrength ?? 0, active: true },
      ...rest,
    ],
  };
}

/**
 * What happens when these two are in the same place at the
 * same time (Town.ts meet, decoupled as declared above).
 * Nothing is drawn until the rules above have all failed, and
 * the draw is only "did they speak at all".
 */
export function meet(
  a: MeetingParty,
  b: MeetingParty,
  place: Place,
  inputs: MeetingInputs,
  rnd: () => number,
): Meeting {
  const wrong =
    inputs.wrongBetween(a.id, b.id) ?? inputs.wrongBetween(b.id, a.id);
  if (wrong) {
    const stake = {
      what: wrong.topic,
      worth: wrong.amount,
      public: place === 'market' || place === 'palace',
    };
    return {
      kind: 'quarrel',
      place,
      a: a.id,
      b: b.id,
      why: `an old wrong over the ${wrong.topic} was still with him`,
      situation: { kind: 'quarrel', stake, parties: [a.id, b.id], cause: 'grudge' },
    };
  }
  // most men who pass each other in a place only greet each
  // other and go on (his measured reason: without this draw
  // 98 of 100 meetings became a rivalry or a request).
  if (rnd() > 0.25) {
    return { kind: 'nothing', place, a: a.id, b: b.id, why: 'they greeted each other and went on' };
  }
  const close = Math.max(0, Math.min(1, inputs.closenessOf(a.id, b.id)));
  if (close >= 0.4) {
    return { kind: 'kindness', place, a: a.id, b: b.id, why: 'they knew each other well enough to do each other a good turn' };
  }
  if (Math.abs(a.standing - b.standing) >= 0.45 && (place === 'palace' || place === 'market')) {
    return { kind: 'slight', place, a: a.id, b: b.id, why: 'the greater man passed the lesser without a word' };
  }
  const want = wantBetween(a, b);
  if (want && want.ahead) {
    return { kind: 'request', place, a: a.id, b: b.id, why: `one of them was far enough ahead on the ${want.want} to be asked` };
  }
  if (want) {
    const stake = {
      what: want.want,
      worth: Math.abs(a.wealth - b.wealth) * 100,
      public: place === 'market' || place === 'palace',
    };
    return {
      kind: 'quarrel',
      place,
      a: a.id,
      b: b.id,
      why: `both wanted the ${want.want} and neither was ahead`,
      situation: { kind: 'quarrel', stake, parties: [a.id, b.id], cause: 'rivalry' },
    };
  }
  if (rnd() < 0.35) {
    return { kind: 'nothing', place, a: a.id, b: b.id, why: 'they passed each other and nothing came of it' };
  }
  return { kind: 'nothing', place, a: a.id, b: b.id, why: 'they did not speak' };
}

/**
 * A month in the town (Town.ts monthInTown): everybody goes
 * where his life takes him, the men in each place are paired
 * off (the pairing is drawn — which two men stand nearest is
 * not something the model claims to know), and every pair
 * meets. Pure generation: situations are RETURNED, never
 * resolved.
 */
export function monthInTown(
  claimants: readonly MovementClaimant[],
  inputs: MeetingInputs,
  month: number,
  rnd: () => number,
): Meeting[] {
  const parties = claimants.map(meetingCarrierOf);
  const byPlace = gather(parties, month);
  const byId = new Map(parties.map((p) => [p.id, p]));
  const out: Meeting[] = [];
  for (const place of Object.keys(byPlace) as Place[]) {
    const here = [...byPlace[place]];
    for (let i = here.length - 1; i > 0; i--) {
      const j = Math.floor(rnd() * (i + 1));
      [here[i], here[j]] = [here[j], here[i]];
    }
    for (let i = 0; i + 1 < here.length; i += 2) {
      const a = byId.get(here[i].id) as MeetingParty;
      const b = byId.get(here[i + 1].id) as MeetingParty;
      out.push(meet(a, b, place, inputs, rnd));
    }
  }
  return out;
}
