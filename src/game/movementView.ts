/**
 * movementView — the MovementView seam (NoorBrain link study
 * S1, 2026-12-05). ONE adapter file builds the Claimant shape
 * the movement layer reads, from OUR citizens: hopes/dream
 * (NB-053/NB-035, as fields OF THE VIEW), dispositions (NB-032,
 * already linked at E8), closeness (NB-019, already linked at
 * E6 — read through personality.ts at the call site, never
 * stored here). Sole-importer discipline, like modelWiring:
 * movement mechanisms are consumed through this file only.
 *
 * Source: NoorBrain Self.ts hopesOf/dreamOf/DREAM_WEIGHT
 * (dev repo main, read 2026-12-05), with its four curbs kept:
 *   - a hope below 20 of 100 goes quiet instead of pulling;
 *   - no more than three hopes are active at once;
 *   - urgency below 60 may not override survival (a consumer
 *     law — the view carries the urgency field that enforces
 *     it; NB-049 applies it at S9);
 *   - a hope is reconsidered at most once in three months
 *     (the view carries lastConsidered; consumers enforce).
 *
 * ADAPTATIONS (declared, per the verify-first gate):
 *   - wealth: his Mind.wealth is a silver-scale stock; ours is
 *     gold + a silver purse. wealthSilverOf = wealth x 100 +
 *     wageSilver (silver.ts: an account's value is gold x 100
 *     + silver) — the same stock, in his units, so the /2000
 *     land term and the 300..1500 targets keep their meaning.
 *   - standing: CLASS_RANK / 4 (the E13/NB-034 precedent —
 *     modelWiring's standingOf), 0..1.
 *   - piety: his traits are -1..1; ours are steps -2..+2, so
 *     piety01 = (step + 2) / 4 (the NB-032 linear map).
 *   - world seed: 0, per the NB-032 precedent (the genesis
 *     seed is consumed at creation and never stored; adding a
 *     field would break OFF≡ON). His salts are kept verbatim
 *     (101 draw, 103/107/109 targets, 200+/300+ hope fields).
 *   - dream progress for trade/land: clamp01(wealthSilver /
 *     target) — a stock ratio in the same units (his dreamOf
 *     divides wealth by target identically). Other kinds:
 *     standing, his rule verbatim.
 *
 * PURITY LAW (the S1 gate addition): every function here is a
 * pure reader. Building the view never mutates the citizen —
 * the suite builds claimants over deep-frozen citizens and
 * compares fingerprints. The view holds NO state of its own.
 *
 * The flag `movementLayerEnabled` (gameState/types, mirrored
 * on citizenLearningEnabled in the three places) gates LIVE
 * consumption of this seam (S2+). The seam itself is inert:
 * nothing on the live path calls it in S1.
 */
import type { Citizen } from './types';
import { CLASS_RANK } from './classes';
import { ageYears } from './citizens';
import { dispositionsOf, seeded01, traitStepsOf } from './localModel/adapters';
import type { Dispositions } from './localModel/snapshots';
import {
  roundOf,
  type Place,
  type TownDream,
  type TownWant,
  type WantCarrier,
} from './localModel/townPlaces';

export type { Place };

/** The seven wants (Self.ts DreamKind, verbatim). */
export type WantKind =
  | 'land'
  | 'trade'
  | 'learning'
  | 'standing'
  | 'household'
  | 'faith'
  | 'health';

export const WANT_KINDS: readonly WantKind[] = [
  'land',
  'trade',
  'learning',
  'standing',
  'household',
  'faith',
  'health',
];

/** One hope he carries (Self.ts Hope, verbatim shape). */
export interface MovementHope {
  id: number;
  kind: WantKind;
  /** 0..100: how much it matters to him */
  strength: number;
  /** 0..100: whether it needs doing now */
  urgency: number;
  /** 0..100: whether he believes it can be done */
  feasibility: number;
  active: boolean;
  /** the month he last came back to it, 0 when never */
  lastConsidered: number;
}

/** The dream he carries (Self.ts Dream). */
export interface MovementDream {
  kind: WantKind;
  /** what he is aiming at, in the units of the thing; 0 when it has no number */
  target: number;
  /** the month he first held it (the reading month — the view is stateless) */
  since: number;
  /** how far he has got, 0..1 */
  progress: number;
}

/** A man as the movement layer reads him: the townPlaces
 *  WantCarrier plus standing and dispositions. */
export interface MovementClaimant extends WantCarrier {
  standing: number;
  dispositions: Dispositions;
  hopes: MovementHope[];
  movementDream: MovementDream;
  /** S3: the FORMED want (Life.ts wantFor), present only on
   *  the town path — the want he actually carries, which the
   *  place decision reads first. */
  want?: WantKind;
  /** the formed want's normalized formation weight, 0..1 */
  wantStrength?: number;
}

const clamp01 = (x: number) => (x < 0 ? 0 : x > 1 ? 1 : x);

/** His wealth as one silver stock (silver.ts account law). */
export function wealthSilverOf(citizen: Citizen): number {
  return citizen.wealth * 100 + (citizen.wageSilver ?? 0);
}

/** His standing, 0..1 — modelWiring's standingOf verbatim
 *  (CLASS_RANK over the citizen's wealthClass, the NB-034
 *  precedent; genesis citizens carry no derived class yet,
 *  so the stored wealthClass is the honest read). */
export function standingOfCitizen(citizen: Citizen): number {
  return (CLASS_RANK[citizen.wealthClass ?? 'unemployed'] ?? 0) / 4;
}

interface WeightInputs {
  pride: number;
  greed: number;
  patience: number;
  loyalty: number;
  fear: number;
  piety01: number;
  standing: number;
  wealthSilver: number;
  age: number;
}

/** Self.ts DREAM_WEIGHT, verbatim weights on adapted inputs:
 *  a want pulls hardest where his state is furthest from it. */
function dreamWeight(kind: WantKind, w: WeightInputs): number {
  switch (kind) {
    case 'land':
      return 0.5 + w.pride * 0.5 - clamp01(w.wealthSilver / 2000) * 0.4;
    case 'trade':
      return 0.4 + w.greed * 0.8;
    case 'learning':
      return 0.3 + w.standing * 0.2 + w.patience * 0.4;
    case 'standing':
      return 0.2 + w.pride * 1.0 - w.standing * 0.5;
    case 'household':
      return (w.age < 40 ? 0.7 : 0.3) + w.loyalty * 0.3;
    case 'faith':
      return 0.3 + w.piety01 * 0.7;
    case 'health':
      return 0.2 + (w.age > 45 ? 0.5 : 0) + w.fear * 0.2;
  }
}

function weightInputsOf(citizen: Citizen, totalMonths: number): WeightInputs {
  const steps = traitStepsOf(citizen);
  const d = dispositionsOf(steps, citizen.id, 0);
  return {
    pride: d.pride,
    greed: d.greed,
    patience: d.patience,
    loyalty: d.loyalty,
    fear: d.fear,
    piety01: clamp01((steps.piety + 2) / 4),
    standing: standingOfCitizen(citizen),
    wealthSilver: wealthSilverOf(citizen),
    age: ageYears(citizen, totalMonths),
  };
}

/** A dream of a given kind (Self.ts dreamOf's target/progress
 *  rules; his target salts 103/107/109 verbatim). */
function dreamFromKind(
  citizen: Citizen,
  kind: WantKind,
  w: WeightInputs,
  totalMonths: number,
): MovementDream {
  const target =
    kind === 'trade'
      ? 300 + Math.round(seeded01(citizen.id, 0, 103) * 1200)
      : kind === 'land'
        ? 200 + Math.round(seeded01(citizen.id, 0, 107) * 800)
        : kind === 'learning'
          ? 12 + Math.round(seeded01(citizen.id, 0, 109) * 36)
          : 0;
  const progress =
    kind === 'trade' || kind === 'land'
      ? clamp01(w.wealthSilver / Math.max(1, target))
      : clamp01(w.standing);
  return { kind, target, since: totalMonths, progress };
}

/** The want he carries when read alone (Self.ts dreamOf,
 *  adapted inputs; his draw salt 101 verbatim). Drawn from his
 *  state and his seed — the same man dreams the same dream in
 *  every session. In a town, S3's formation (wantForCitizen)
 *  supersedes this draw: the town path forms the want from
 *  his profession, his family and the crowding first. */
export function dreamForCitizen(
  citizen: Citizen,
  totalMonths: number,
): MovementDream {
  const w = weightInputsOf(citizen, totalMonths);
  const weights = WANT_KINDS.map((k) => Math.max(0, dreamWeight(k, w)));
  const total = weights.reduce((a, b) => a + b, 0);
  let r = seeded01(citizen.id, 0, 101) * total;
  let kind: WantKind = WANT_KINDS[0];
  for (let i = 0; i < WANT_KINDS.length; i++) {
    r -= weights[i];
    if (r <= 0) {
      kind = WANT_KINDS[i];
      break;
    }
  }
  return dreamFromKind(citizen, kind, w, totalMonths);
}

const HOPE_MIN_STRENGTH = 20;
const HOPE_MAX_ACTIVE = 3;

/** The hopes he carries (Self.ts hopesOf, adapted inputs):
 *  the dream first, then up to two more drawn from his state,
 *  never more than three active, sub-20 hopes quiet. */
export function hopesForCitizen(
  citizen: Citizen,
  totalMonths: number,
  dream: MovementDream = dreamForCitizen(citizen, totalMonths),
): MovementHope[] {
  const w = weightInputsOf(citizen, totalMonths);
  const others = WANT_KINDS.filter((k) => k !== dream.kind);
  const mk = (kind: WantKind, id: number): MovementHope => {
    const weight = clamp01(dreamWeight(kind, w) / 1.5);
    const strength = Math.round(weight * 100);
    return {
      id,
      kind,
      strength,
      urgency: Math.round(
        clamp01(weight * 0.7 + seeded01(citizen.id, 0, 200 + id) * 0.5) * 100,
      ),
      feasibility: Math.round(
        clamp01(
          0.5 +
            seeded01(citizen.id, 0, 300 + id) * 0.5 -
            (kind === dream.kind ? dream.progress : 0) * 0.3,
        ) * 100,
      ),
      active: strength >= HOPE_MIN_STRENGTH,
      lastConsidered: 0,
    };
  };
  const out: MovementHope[] = [mk(dream.kind, 1)];
  for (let i = 0; i < others.length && out.length < HOPE_MAX_ACTIVE + 3; i++) {
    const h = mk(others[i], i + 2);
    if (h.active) out.push(h);
  }
  const active = out.filter((h) => h.active).slice(0, HOPE_MAX_ACTIVE);
  const quiet = out
    .filter((h) => !h.active || active.indexOf(h) < 0)
    .map((h) => ({ ...h, active: false }));
  return [...active, ...quiet];
}

// ── S3: want formation (Life.ts wantFor) ─────────────────────
// The want a man carries is formed from what his family and
// his place of work actually do, from what he is, and cut by
// how many men around him already chase the same thing
// (Krumboltz et al. 1979 for the formation order; Smith 1776
// I.9 for the crowding cut: the second man chasing a thing in
// the same place finds less of it — the mechanism that keeps
// a town from converging, not a rule that says "be diverse").
//
// ADAPTATIONS (declared): his villages are our KINGDOM's
// citizens (the crowding pool is the town he lives in); his
// trades are our job themes — Life.TRADES' pulls table is
// keyed by the game's own building/theme ids, which are our
// ThemeIds verbatim, so the pulls copy 1:1 by jobThemeId. His
// LifeRecord family state is our spouseId/parentIds read over
// the town. His draw salt for the want is 101 (wantFor's own).

/** Life.TRADES pulls, copied verbatim, keyed by our theme id
 *  (his `building` field IS the game's theme id). */
export const TRADE_PULLS: Readonly<Record<string, Partial<Record<WantKind, number>>>> = {
  wheat_farm: { land: 1.0, household: 0.4 },
  orchard: { land: 0.9, trade: 0.3 },
  pasture: { land: 0.5, health: 0.3, household: 0.3 },
  sea: { trade: 0.6, health: 0.4 },
  well: { household: 0.6, faith: 0.3 },
  mill: { trade: 0.5, household: 0.4 },
  bakery: { household: 0.7, trade: 0.4 },
  blacksmith: { standing: 0.5, trade: 0.5 },
  carpenter: { standing: 0.4, land: 0.3 },
  weaver: { household: 0.5, trade: 0.5 },
  tannery: { trade: 0.6 },
  jeweler: { trade: 0.7, standing: 0.6 },
  trade_office: { trade: 1.0, standing: 0.4 },
  school: { learning: 1.0, faith: 0.3 },
  shop: { health: 0.6, trade: 0.5 },
};

/** His family state, read over the town he lives in. */
export interface FamilyFacts {
  married: boolean;
  children: number;
}

/** The want he carries, formed (Life.ts wantFor, adapted as
 *  declared above). `crowd` counts the town's men holding
 *  each want; `townsmen` is the town's adult count. The draw
 *  is his: seeded by the man, never by the month. */
export function wantForCitizen(
  citizen: Citizen,
  totalMonths: number,
  facts: FamilyFacts,
  crowd: Partial<Record<WantKind, number>>,
  townsmen: number,
): { want: WantKind; strength: number } {
  const w = weightInputsOf(citizen, totalMonths);
  const d = dispositionsOf(traitStepsOf(citizen), citizen.id, 0);
  const pulls = citizen.jobThemeId ? (TRADE_PULLS[citizen.jobThemeId] ?? {}) : {};
  const weights = WANT_KINDS.map((k) => {
    const fromWork = pulls[k] ?? 0;
    const fromFamily =
      k === 'household'
        ? (facts.married ? 0.5 : 0.15) + Math.min(0.5, facts.children * 0.12)
        : 0;
    const fromSelf =
      k === 'standing'
        ? d.pride * 0.6
        : k === 'faith'
          ? w.piety01 * 0.6
          : k === 'learning'
            ? d.patience * 0.5
            : k === 'health'
              ? d.fear * 0.4
              : 0;
    const base = 0.15 + fromWork + fromFamily + fromSelf;
    const share = townsmen > 0 ? (crowd[k] ?? 0) / townsmen : 0;
    return Math.max(0.01, base * (1 - 0.75 * share));
  });
  const total = weights.reduce((a, b) => a + b, 0);
  let r = seeded01(citizen.id, 0, 101) * total;
  for (let i = 0; i < WANT_KINDS.length; i++) {
    r -= weights[i];
    if (r <= 0) return { want: WANT_KINDS[i], strength: weights[i] / total };
  }
  const last = WANT_KINDS[WANT_KINDS.length - 1];
  return { want: last, strength: weights[weights.length - 1] / total };
}

/** Family facts for every citizen, read over the town:
 *  married = a living spouse is in the registry (V3.751, V3.743
 *  law — a stale spouseId is single; V3.757 — a self spouseId is
 *  no marriage either); children = citizens whose parentIds name
 *  him. Pure. */
export function familyFactsOf(
  citizens: readonly Citizen[],
): Map<number, FamilyFacts> {
  const livingIds = new Set(citizens.map((c) => c.id));
  const childCount = new Map<number, number>();
  for (const c of citizens) {
    if (c.parentIds) {
      for (const p of c.parentIds) {
        if (p > 0) childCount.set(p, (childCount.get(p) ?? 0) + 1);
      }
    }
  }
  const out = new Map<number, FamilyFacts>();
  for (const c of citizens) {
    out.set(c.id, {
      married: c.spouseId != null && c.spouseId !== c.id && livingIds.has(c.spouseId),
      children: childCount.get(c.id) ?? 0,
    });
  }
  return out;
}

/** The Claimant shape for one citizen (S1's deliverable).
 *  Pure: reads the citizen, writes nothing. When `formed` is
 *  given (the town path), the carried want IS the dream kind
 *  and the claimant carries it as `want`. */
export function claimantOf(
  citizen: Citizen,
  totalMonths: number,
  formed?: { want: WantKind; strength: number },
): MovementClaimant {
  const w = weightInputsOf(citizen, totalMonths);
  const movementDream = formed
    ? dreamFromKind(citizen, formed.want, w, totalMonths)
    : dreamForCitizen(citizen, totalMonths);
  const hopes = hopesForCitizen(citizen, totalMonths, movementDream);
  const wants: TownWant[] = hopes.map((h) => ({
    kind: h.kind,
    strength: h.strength / 100,
    active: h.active,
  }));
  const dream: TownDream = {
    kind: movementDream.kind,
    progress: movementDream.progress,
  };
  return {
    id: citizen.id,
    wealth: citizen.wealth,
    wants,
    dream,
    standing: standingOfCitizen(citizen),
    dispositions: dispositionsOf(traitStepsOf(citizen), citizen.id, 0),
    hopes,
    movementDream,
    ...(formed ? { want: formed.want, wantStrength: formed.strength } : {}),
  };
}

/** The town's claimants, with wants FORMED (S3): two passes —
 *  the first forms wants with no crowding, counts them, and
 *  the second re-forms against the real crowd, so the
 *  crowding cut reads the town as it is, not as it was. Pure. */
export function formTownClaimants(
  citizens: readonly Citizen[],
  totalMonths: number,
): MovementClaimant[] {
  const facts = familyFactsOf(citizens);
  const townsmen = citizens.length;
  const first = citizens.map((c) =>
    wantForCitizen(c, totalMonths, facts.get(c.id) ?? { married: false, children: 0 }, {}, townsmen),
  );
  const crowd: Partial<Record<WantKind, number>> = {};
  for (const f of first) crowd[f.want] = (crowd[f.want] ?? 0) + 1;
  return citizens.map((c) => {
    const formed = wantForCitizen(
      c,
      totalMonths,
      facts.get(c.id) ?? { married: false, children: 0 },
      crowd,
      townsmen,
    );
    return claimantOf(c, totalMonths, formed);
  });
}

/** Where his own life takes him this month (NB-057 roundOf
 *  over the seam's carrier). */
export function placeOfCitizen(citizen: Citizen, totalMonths: number): Place {
  return roundOf(claimantOf(citizen, totalMonths), totalMonths);
}

// ── S2: the place decision, with its reason ──────────────────
// NB-057 consumed as a DECISION RECORD: where he goes, which
// want sent him, and how strongly — the shown reason the §5.4
// audit traces (shown reason == computed reason). The visual
// citizen-life layer consumes this record when the branches
// meet; until then the seam is the single source of the
// decision, replacing any fixed-route choice at the seam.
//
// DECISION ORDER (S3): a FORMED want (Life's layer) decides
// first — it is the want he actually carries, formed from his
// work, his family and the crowding. Without a town formation,
// the strongest living hope decides (Self's layer, roundOf's
// own order); the dream decides only when no hope is alive.

/** One man's place this month, and the want that sent him. */
export interface PlaceDecision {
  citizenId: number;
  place: Place;
  /** the want kind that sent him */
  wantKind: string;
  /** the strength of that want, 0..1 */
  strength: number;
  /** which layer decided: the formed want, a living hope, or
   *  the dream alone */
  source: 'want' | 'hope' | 'dream';
}

/** The place decision for one citizen. Pure. */
export function placeDecisionOf(
  citizen: Citizen,
  totalMonths: number,
  claimant?: MovementClaimant,
): PlaceDecision {
  const c = claimant ?? claimantOf(citizen, totalMonths);
  if (c.want) {
    return {
      citizenId: c.id,
      // the place ALWAYS resolves through townPlaces.roundOf
      // (the single source of place decisions — the citizen-
      // life movement layer consumes the same function); the
      // formed want is what roundOf reads first on a carrier
      // that carries one.
      place: roundOf(c, totalMonths),
      wantKind: c.want,
      strength: c.wantStrength ?? 0,
      source: 'want',
    };
  }
  const live = c.wants
    .filter((w) => w.active)
    .sort((a, b) => b.strength - a.strength);
  if (live.length) {
    return {
      citizenId: c.id,
      place: roundOf(c, totalMonths),
      wantKind: live[0].kind,
      strength: live[0].strength,
      source: 'hope',
    };
  }
  const dreamHope = c.hopes.find((h) => h.kind === c.movementDream.kind);
  return {
    citizenId: c.id,
    place: roundOf(c, totalMonths),
    wantKind: c.movementDream.kind,
    strength: dreamHope ? dreamHope.strength / 100 : 0,
    source: 'dream',
  };
}

/** Who is where this month (Town.ts gather over the seam's
 *  FORMED claimants — S3's town path). Pure. */
export function roundsForCitizens(
  citizens: readonly Citizen[],
  totalMonths: number,
): Record<Place, MovementClaimant[]> {
  const out: Record<Place, MovementClaimant[]> = {
    market: [],
    mosque: [],
    well: [],
    road: [],
    palace: [],
  };
  const claimants = formTownClaimants(citizens, totalMonths);
  claimants.forEach((claimant, i) => {
    const d = placeDecisionOf(citizens[i], totalMonths, claimant);
    out[d.place].push(claimant);
  });
  return out;
}
