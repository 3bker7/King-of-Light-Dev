/**
 * movementDecisions — move PROPOSALS (NoorBrain link study
 * S4, 2026-12-05). Life.ts reasonToMove + Movement.ts
 * decideMove's village kind + Life.ts curiosity/boredom,
 * adapted to OUR map: his villages are our PROVINCES (a
 * province carries a trade when one of its cubes has that
 * theme — Province.cubeIds + Cube.themeId, a real read).
 *
 * Source: NoorBrain Life.ts reasonToMove/curiosityOf/
 * boredomTick/lookElsewhere + Movement.ts LOCK_YEARS (dev
 * repo main, read 2026-12-05). The village move reasons are
 * his four, verbatim in structure:
 *   work    - his village does not carry his trade at all,
 *             and another province does
 *   family  - his people are in another province, he has no
 *             household of his own, and he goes to them
 *   trouble - he has no face left where he lives, and he has
 *             not already left over it
 *   want    - what he wants cannot be had where he stands
 * Every reason removes itself (once he has gone where his
 * trade is carried, it is carried there), and a move costs
 * him what he has built where he stands, so five years must
 * pass before he uproots again (the lock — his yearOf rule,
 * Movement.ts LOCK_YEARS: village 5, household 3).
 *
 * PROPOSALS ONLY (§3.1): these functions never spend money,
 * move a body, or change real state. They return the reason
 * in words; OUR systems (visas, relocation) execute and
 * record. Costs are NOT priced here — the cost table is
 * NB-066 (the later harvest batch), which prices these
 * proposals in silver-equivalents. Curiosity/boredom is
 * built here per the study's S4 (NB-064's mechanism — the
 * later batch re-verifies it against this build rather
 * than rebuilding it).
 *
 * ADAPTATIONS (declared):
 *   - village := the province holding his standing shelter (by
 *     cubeIds membership); a man with no standing shelter has no
 *     village and gets no village proposal.
 *   - kin := his parents (parentIds) living in another
 *     province; kinElsewhere reads their standing shelter's
 *     province over the town.
 *   - wantReachable := the want's need trade (WANT_NEEDS:
 *     learning->school, trade->trade_office,
 *     standing->jeweler — his table, our theme ids) is
 *     carried by his province.
 *   - room (a province's spare ground) := its land-cube
 *     share, landCubeIds/cubeIds — a real read, declared as
 *     the room analogue for the journey worth.
 *   - strength/skill are NOT invented here: the village
 *     reasons do not need them (Movement.ts's trade/work
 *     kinds, which do, are NB-066/NB-071 territory and are
 *     NOT proposed in S4).
 *   - boredom lives on the citizen's movementRecord (see
 *     below); curiosity is a pure function of the man, drawn
 *     once from his self (squared, so the settled majority
 *     really is a majority) — recomputed, never stored.
 *   - the draw salt for the family reason is his 17; the
 *     curiosity residual salt is his 71; the boredom steps
 *     are his +0.06/-0.04 per month.
 *
 * HISTORY: a proposal needs the man's own move history (the
 * lock, the trouble-once rule). It travels on the citizen as
 * `movementRecord` (types.ts + sanitizeCitizensOnHydrate):
 * absent = never moved. The seam never writes it — only the
 * executing system does, behind movementLayerEnabled.
 */
import type { Citizen, CitizenMovementRecord, Cube, Province } from './types';
import { ageYears } from './citizens';
import { dispositionsOf, seeded01, traitStepsOf } from './localModel/adapters';
import type { Dispositions } from './localModel/snapshots';
import { claimantOf, type MovementClaimant, type WantKind } from './movementView';
import { standingShelterCube } from './houses';

export type MoveKind =
  | 'village'
  | 'place'
  | 'trade'
  | 'house'
  | 'wealth'
  | 'standing'
  | 'work'
  | 'household';

export type MoveReason = 'work' | 'family' | 'trouble' | 'want';

/** One proposed move: where, why, in words. No cost here —
 *  NB-066 prices it. */
export interface MoveProposal {
  kind: MoveKind;
  reason: MoveReason;
  /** the province he would go to (null when the executing
   *  system must choose it — a family move to his people) */
  toProvinceId: string | null;
  why: string;
}

/** A journey, not a move: he goes to look, and comes back. */
export interface JourneyProposal {
  toProvinceId: string;
  why: string;
}

export const MOVE_LOCK_YEARS: Partial<Record<MoveKind, number>> = {
  village: 5,
  trade: 5,
  household: 3,
};

const clamp01 = (x: number) => (x < 0 ? 0 : x > 1 ? 1 : x);

/** The province holding his standing shelter, or null.
 *  V3.739: reads standing shelter (V3.704 law), not raw
 *  homeCubeId — a standing-hotel tenant's village is his
 *  hotel's province, and a stale home record on a farm or
 *  foreign plot is no village at all. Without cubes the raw
 *  record is the only read available (legacy callers). */
export function provinceOfCitizen(
  citizen: Citizen,
  provinces: readonly Province[],
  cubes?: readonly Cube[],
): Province | null {
  const shelterId = cubes
    ? standingShelterCube(cubes, citizen)?.id ?? null
    : citizen.homeCubeId;
  if (shelterId == null) return null;
  return provinces.find((p) => p.cubeIds.includes(shelterId)) ?? null;
}

/** Whether a province carries a trade: a STANDING building of
 *  that theme, either slot. V3.583: a degraded stopped workplace
 *  serves nobody, so it never reads as his trade/want being met
 *  here; a standing second-slot building is real and counts. */
export function provinceCarriesTrade(
  province: Province,
  theme: string,
  cubes: readonly Cube[],
): boolean {
  const byId = new Map(cubes.map((c) => [c.id, c]));
  return province.cubeIds.some((id) => {
    const cube = byId.get(id);
    return !!cube && !cube.degraded &&
      (cube.themeId === theme || cube.secondThemeId === theme);
  });
}

/** Standing buildings of a theme in a province (either slot). */
function provinceTradeCount(
  province: Province,
  theme: string,
  cubes: readonly Cube[],
): number {
  const byId = new Map(cubes.map((c) => [c.id, c]));
  return province.cubeIds.filter((id) => {
    const cube = byId.get(id);
    return !!cube && !cube.degraded &&
      (cube.themeId === theme || cube.secondThemeId === theme);
  }).length;
}

/** A province's spare ground, 0..1 (the room analogue). */
export function provinceRoom(province: Province): number {
  if (province.cubeIds.length === 0) return 0;
  return clamp01(province.landCubeIds.length / province.cubeIds.length);
}

/** What a want needs a place to have (Life.ts WANT_NEEDS,
 *  verbatim — his trade ids are our theme ids). */
export const WANT_NEEDS: Partial<Record<WantKind, string>> = {
  learning: 'school',
  trade: 'trade_office',
  standing: 'jeweler',
};

/** How far he will go to see what is over the next hill
 *  (Life.ts curiosityOf, verbatim shape on our inputs: most
 *  men are settled, a few are curious; the squared curve
 *  makes the settled majority really a majority). */
export function curiosityOf(citizen: Citizen, totalMonths: number): number {
  const d: Dispositions = dispositionsOf(traitStepsOf(citizen), citizen.id, 0);
  const steps = traitStepsOf(citizen);
  void totalMonths;
  const raw =
    0.45 * d.greed +
    0.35 * d.pride -
    0.4 * d.fear +
    0.2 * clamp01((steps.sociability + 2) / 4) +
    (seeded01(citizen.id, 0, 71) - 0.5) * 0.5;
  return clamp01(clamp01(raw + 0.25) ** 2);
}

/** Boredom, ticked one month (Life.ts boredomTick: +0.06
 *  while his want is out of reach, -0.04 while within).
 *  Pure: returns the new value; the caller stores it. */
export function boredomTick(
  boredom: number,
  wantReachable: boolean,
  months = 1,
): number {
  const step = wantReachable ? -0.04 : 0.06;
  return clamp01(boredom + step * months);
}

export interface MovementContext {
  cubes: readonly Cube[];
  provinces: readonly Province[];
  /** the town's citizens, for kin reads */
  citizens: readonly Citizen[];
  /** share of the town holding each want (S3's formation) */
  crowdByWant?: Partial<Record<WantKind, number>>;
  /** the town's adult count */
  townsmen?: number;
}

/** Whether his want can be had where he stands. */
export function wantReachableHere(
  claimant: MovementClaimant,
  province: Province | null,
  cubes: readonly Cube[],
): boolean {
  if (!province) return false;
  const need = WANT_NEEDS[claimant.movementDream.kind];
  if (!need) return true;
  return provinceCarriesTrade(province, need, cubes);
}

/**
 * Why he would leave where he stands, if he would (Life.ts
 * reasonToMove, adapted as declared above). `year` is the
 * current year (totalMonths read as years, the game's own
 * convention). The lock reads the history: a village move
 * within five years of the last one is refused.
 */
export function reasonToMove(
  citizen: Citizen,
  ctx: MovementContext,
  history: CitizenMovementRecord | undefined,
  totalMonths: number,
  year: number,
): MoveProposal | null {
  const lastVillage = history?.lastMoveYearByKind.village;
  if (lastVillage !== undefined && year - lastVillage < 5) return null;
  if (citizen.jobThemeId == null) return null;
  const theme = citizen.jobThemeId;
  const here = provinceOfCitizen(citizen, ctx.provinces, ctx.cubes);
  if (!here) return null;
  const claimant = claimantOf(citizen, totalMonths);

  // work — his village does not carry his trade at all, and
  // another province does (the province carrying it best).
  if (!provinceCarriesTrade(here, theme, ctx.cubes)) {
    let best: Province | null = null;
    let bestCount = 0;
    for (const p of ctx.provinces) {
      if (p.id === here.id) continue;
      const count = provinceTradeCount(p, theme, ctx.cubes);
      if (count > bestCount) {
        bestCount = count;
        best = p;
      }
    }
    if (best) {
      return {
        kind: 'village',
        reason: 'work',
        toProvinceId: (best as Province).id,
        why: `there is no work for his trade in ${here.nameAr}, and there is in ${(best as Province).nameAr}`,
      };
    }
  }
  // family — his people are in another province, he has no
  // household of his own, and he goes to them (only if there
  // is work for his trade there: a man does not starve to be
  // near his cousins).
  const kinProvince = kinProvinceOf(citizen, ctx);
  if (kinProvince && kinProvince.id !== here.id) {
    // V3.751: married means a living spouse (V3.743 law) — a
    // stale spouseId no longer blocks the family move. V3.757:
    // a self spouseId is no marriage either (V3.753 law).
    const married =
      citizen.spouseId != null &&
      citizen.spouseId !== citizen.id &&
      ctx.citizens.some((c) => c.id === citizen.spouseId);
    const hasChildren = ctx.citizens.some(
      (c) => c.parentIds?.includes(citizen.id) ?? false,
    );
    if (!married && !hasChildren && seeded01(citizen.id, 0, 17) < 0.5) {
      if (provinceCarriesTrade(kinProvince, theme, ctx.cubes)) {
        return {
          kind: 'village',
          reason: 'family',
          toProvinceId: kinProvince.id,
          why: `his people are in ${kinProvince.nameAr}`,
        };
      }
    }
  }
  // trouble — he has no face left where he lives, and he has
  // not already left over it.
  const standing = claimant.standing;
  const leftOverTrouble = history?.moves.some(
    (m) => m.kind === 'village' && m.reason === 'trouble',
  );
  if (standing < 0.12 && !leftOverTrouble) {
    const away = [...ctx.provinces]
      .filter((p) => p.id !== here.id && provinceCarriesTrade(p, theme, ctx.cubes))
      .sort((a, b) => provinceRoom(b) - provinceRoom(a))[0];
    if (away) {
      return {
        kind: 'village',
        reason: 'trouble',
        toProvinceId: away.id,
        why: `he has no face left in ${here.nameAr}`,
      };
    }
  }
  // want — what he wants cannot be had where he stands.
  const need = WANT_NEEDS[claimant.movementDream.kind];
  if (need && !provinceCarriesTrade(here, need, ctx.cubes)) {
    const to = ctx.provinces.find(
      (p) =>
        p.id !== here.id &&
        provinceCarriesTrade(p, need, ctx.cubes) &&
        provinceCarriesTrade(p, theme, ctx.cubes),
    );
    if (to) {
      return {
        kind: 'village',
        reason: 'want',
        toProvinceId: to.id,
        why: `what he wants cannot be had in ${here.nameAr}`,
      };
    }
  }
  return null;
}

/** His people's province (his father's household's province),
 *  or null when his kin are with him or unknown. */
function kinProvinceOf(
  citizen: Citizen,
  ctx: MovementContext,
): Province | null {
  if (!citizen.parentIds) return null;
  for (const parentId of citizen.parentIds) {
    const parent = ctx.citizens.find((c) => c.id === parentId);
    if (parent) {
      const p = provinceOfCitizen(parent, ctx.provinces, ctx.cubes);
      if (p) return p;
    }
  }
  return null;
}

/**
 * A journey, not a move (Life.ts lookElsewhere): he goes to
 * look, and comes back. Only a man whose boredom has built
 * and whose curiosity is high takes one, and he goes where
 * the fewest men have gone this year, because the point of
 * looking is to find something nobody has found. `visits`
 * counts how many journeys have already gone to each
 * province this year. The caller reduces the man's boredom
 * by 0.5 after a journey (his rule, Life.ts lookElsewhere:
 * the look spends the boredom that drove it).
 */
export function lookElsewhere(
  citizen: Citizen,
  ctx: MovementContext,
  record: CitizenMovementRecord | undefined,
  visits: Partial<Record<string, number>>,
  totalMonths: number,
): JourneyProposal | null {
  const curiosity = curiosityOf(citizen, totalMonths);
  const boredom = record?.boredom ?? 0;
  if (curiosity < 0.6 || boredom < 0.6) return null;
  const here = provinceOfCitizen(citizen, ctx.provinces, ctx.cubes);
  const claimant = claimantOf(citizen, totalMonths);
  const need = WANT_NEEDS[claimant.movementDream.kind];
  const open = ctx.provinces.filter((p) => !here || p.id !== here.id);
  if (open.length === 0) return null;
  // what a place is worth looking at is what he hopes to find
  // there divided by how many men have already gone to look.
  const worth = (p: Province) =>
    ((need && provinceCarriesTrade(p, need, ctx.cubes) ? 1 : 0.3) *
      (0.5 + provinceRoom(p))) /
    (1 + (visits[p.id] ?? 0));
  const to = [...open].sort((a, b) => worth(b) - worth(a))[0];
  const carried = need ? provinceCarriesTrade(to, need, ctx.cubes) : false;
  return {
    toProvinceId: to.id,
    why: carried
      ? `what he wants is not in ${here?.nameAr ?? 'where he stands'}, so he went to look in ${to.nameAr}`
      : `nothing where he stands is new to him, so he went to see ${to.nameAr}`,
  };
}
