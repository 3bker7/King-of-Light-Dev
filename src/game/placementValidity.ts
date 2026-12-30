import { THEMES } from './constants';
import {
  canPlaceThemeOnCubeChecked,
  isAdjacentToOwned,
  type PlacementRefusalReason,
} from './production';
import { STRINGS } from './strings';
import { landDisplayNameAr } from './landName'; // owner 12:16: land named by use/owner, never land+number
import type { Cube, SlotIndex, ThemeId } from './types';
import { validatePlacementClearance } from '../world3d/streetPathing';
import { cellToWorldCenter } from '../world3d/worldMath';

/**
 * SINGLE placement-validity law (P0, 2026-12-09 five-minute sim):
 * a vegetable farm failed three times on plots that LOOKED empty,
 * with no valid plots highlighted. Root cause: preview/highlight
 * judged only occupancy + free-space corridor, while execution
 * (the reducer) additionally refused on door/passage clearance,
 * the genesis farm+sea pair-trap, pledged land and embassy plots
 * — so a plot could glow valid and still refuse on tap.
 *
 * Every placement surface now calls evaluatePlacement: the hover
 * ghost, the valid-plot highlight, the land+build offer, and the
 * reducer's PLACE_THEME / PLACE_THEME_WITH_LAND execution. One
 * verdict, one Arabic refusal reason, everywhere. Material/gold
 * funding stays outside (it is not a property of the plot; the
 * build dock already gates arming on affordability).
 */
export interface PlacementContext {
  cubes: Cube[];
  level: 1 | 2;
  /** Cube ids reserved for embassy plots. */
  embassyPlotCubeIds?: ReadonlySet<number> | readonly number[];
  /** Cube ids carrying an estate share record — the heirs'
   *  private property even while the operator seat stands
   *  empty (V3.2276, same root as V3.2275 demolish/land). */
  shareCubeIds?: ReadonlySet<number> | readonly number[];
  /** Genesis pair objectives already completed (trap guard off). */
  farmObjectiveDone?: boolean;
  seaObjectiveDone?: boolean;
}

export type PlacementVerdictReason =
  | PlacementRefusalReason
  | 'free_space'
  | 'clearance'
  | 'pair_trap'
  | 'collateral'
  | 'embassy_plot'
  | 'estate_plot';

export interface PlacementVerdict {
  valid: boolean;
  targetSlot: SlotIndex | null;
  reason?: PlacementVerdictReason;
  /** True Arabic refusal reason, identical in preview and toast. */
  messageAr?: string;
}

function embassySet(ctx: PlacementContext): ReadonlySet<number> {
  const ids = ctx.embassyPlotCubeIds;
  if (!ids) return EMPTY_SET;
  return ids instanceof Set ? ids : new Set(ids);
}
function shareSet(ctx: PlacementContext): ReadonlySet<number> {
  const ids = ctx.shareCubeIds;
  if (!ids) return EMPTY_SET;
  return ids instanceof Set ? ids : new Set(ids);
}
const EMPTY_SET: ReadonlySet<number> = new Set();

export function placementRefusalMessage(
  reason: PlacementRefusalReason,
  cube: Cube,
  themeId: ThemeId,
  cubes: Cube[]
): string {
  switch (reason) {
    case 'rocky_required':
      return STRINGS.toasts.rockyRequired;
    case 'level_locked':
      return themeId === 'palace'
        ? STRINGS.toasts.palaceExists
        : STRINGS.toasts.levelLocked(THEMES[themeId].unlockLevel);
    case 'occupied': {
      // V3.404 owner/Instinct: name the real occupant — a house on
      // sea water or a bought forest is not «مبنى آخر».
      const occupant = cube.themeId ?? cube.secondThemeId;
      if (occupant === 'sea' || cube.naturalFeature === 'sea')
        return 'ماء بحر — لا بناء هنا، الكوبري فقط يمر.';
      if (occupant === 'forest' || cube.naturalFeature === 'forest')
        return 'غابة خشب — أرض مورد، لا بناء عليها.';
      if (occupant)
        return `الأرض دي مشغولة بـ${STRINGS.themes[occupant].name} — ما ينفعش مبنى تاني فوقه`;
      return STRINGS.toasts.occupiedPlacement;
    }
    case 'private_owned':
      return STRINGS.toasts.privateOwnedPlacement;
    case 'not_owned':
      if (cube.owner === 'bank') return STRINGS.toasts.bankOwnedPlacement;
      if (cube.isVillage) return STRINGS.toasts.notOwnedVillage;
      if (!isAdjacentToOwned(cubes, cube)) return STRINGS.toasts.notOwnedFar;
      return STRINGS.toasts.notOwnedPlacement;
    case 'invalid':
      return themeId === 'palace'
        ? STRINGS.toasts.palaceExists
        : STRINGS.toasts.occupiedPlacement;
  }
}

/**
 * V3.2752 clarity pack: a forbidden build cell names itself
 * BEFORE any execution — 🚫 plus the same true refusal reason
 * the toast used to give only after the tap. Display only;
 * the placement law above is unchanged.
 */
export function forbiddenPlacementLabelAr(messageAr?: string): string {
  return `🚫 ${messageAr ?? 'لا يمكن البناء هنا'}`;
}

// V3.1262 (owner: building tap heavy): one refusal re-judged every
// plot through the pair-trap search again and again on the same
// cubes array. Memoize per cubes identity — a tap reuses it, the
// next tick's new array recomputes honestly.
const lawfulCache = new WeakMap<Cube[], Map<string, Cube[]>>();
function lawfulFullThemePlots(
  ctx: PlacementContext,
  cubes: Cube[],
  themeId: ThemeId
): Cube[] {
  const cacheKey = `${themeId}:${ctx.level}:${[...embassySet(ctx)].join(',')}:${[...shareSet(ctx)].join(',')}`;
  let perCubes = lawfulCache.get(cubes);
  const hit = perCubes?.get(cacheKey);
  if (hit) return hit;
  const computed = lawfulFullThemePlotsUncached(ctx, cubes, themeId);
  if (!perCubes) { perCubes = new Map(); lawfulCache.set(cubes, perCubes); }
  perCubes.set(cacheKey, computed);
  return computed;
}
function lawfulFullThemePlotsUncached(
  ctx: PlacementContext,
  cubes: Cube[],
  themeId: ThemeId
): Cube[] {
  const embassy = embassySet(ctx);
  const share = shareSet(ctx);
  const seaCoords = cubes
    .filter((c) => c.themeId === 'sea' || c.secondThemeId === 'sea')
    .map((c) => cellToWorldCenter(c.row, c.col));
  const out: Cube[] = [];
  for (const cand of cubes) {
    if (cand.owner !== 'player') continue;
    if (cand.themeId !== null || cand.secondThemeId !== null) continue;
    if (cand.privateOwnerId != null || cand.collateralLoanId != null) continue;
    if (embassy.has(cand.id)) continue;
    if (share.has(cand.id)) continue;
    const check = canPlaceThemeOnCubeChecked(cubes, cand, themeId, ctx.level);
    if (!check.valid) continue;
    const clearance = validatePlacementClearance(
      cubes,
      seaCoords,
      cand.row,
      cand.col,
      themeId,
      0
    );
    if (clearance.ok) out.push(cand);
  }
  return out;
}

function cubeHasTheme(cubes: Cube[], themes: ThemeId[]): boolean {
  return cubes.some(
    (c) =>
      c.owner === 'player' &&
      themes.some((t) => c.themeId === t || c.secondThemeId === t)
  );
}

function withPlacement(
  cubes: Cube[],
  cubeId: number,
  themeId: ThemeId,
  slot: SlotIndex
): Cube[] {
  return cubes.map((c) =>
    c.id === cubeId
      ? slot === 0
        ? { ...c, owner: 'player' as const, themeId }
        : { ...c, owner: 'player' as const, secondThemeId: themeId }
      : c
  );
}

function genesisPairAchievable(ctx: PlacementContext, cubes: Cube[]): boolean {
  const farmExists = cubeHasTheme(cubes, ['farm', 'wheat_farm']);
  const seaExists = cubeHasTheme(cubes, ['sea']);
  if (farmExists && seaExists) return true;
  if (farmExists) return lawfulFullThemePlots(ctx, cubes, 'sea').length > 0;
  if (seaExists) {
    return (
      lawfulFullThemePlots(ctx, cubes, 'farm').length > 0 ||
      lawfulFullThemePlots(ctx, cubes, 'wheat_farm').length > 0
    );
  }
  for (const first of ['farm', 'wheat_farm', 'sea'] as ThemeId[]) {
    const secondThemes: ThemeId[] =
      first === 'sea' ? ['farm', 'wheat_farm'] : ['sea'];
    for (const plot of lawfulFullThemePlots(ctx, cubes, first)) {
      const trial = withPlacement(cubes, plot.id, first, 0);
      for (const second of secondThemes) {
        if (lawfulFullThemePlots(ctx, trial, second).length > 0) {
          return true;
        }
      }
    }
  }
  return false;
}

function pairThemesNeeded(
  ctx: PlacementContext,
  cubes: Cube[]
): { farmNeeded: boolean; seaNeeded: boolean } {
  return {
    farmNeeded:
      !ctx.farmObjectiveDone && !cubeHasTheme(cubes, ['farm', 'wheat_farm']),
    seaNeeded: !ctx.seaObjectiveDone && !cubeHasTheme(cubes, ['sea']),
  };
}

function neededPairAchievable(
  ctx: PlacementContext,
  cubes: Cube[],
  farmNeeded: boolean,
  seaNeeded: boolean
): boolean {
  if (farmNeeded && seaNeeded) return genesisPairAchievable(ctx, cubes);
  if (farmNeeded) {
    return (
      lawfulFullThemePlots(ctx, cubes, 'farm').length > 0 ||
      lawfulFullThemePlots(ctx, cubes, 'wheat_farm').length > 0
    );
  }
  if (seaNeeded) return lawfulFullThemePlots(ctx, cubes, 'sea').length > 0;
  return true;
}

function trappedPairGuidanceMessage(
  ctx: PlacementContext,
  cubes: Cube[],
  _themeId: ThemeId,
  farmNeeded: boolean,
  seaNeeded: boolean
): string {
  const farmLawful =
    !farmNeeded ||
    lawfulFullThemePlots(ctx, cubes, 'farm').length > 0 ||
    lawfulFullThemePlots(ctx, cubes, 'wheat_farm').length > 0;
  const seaLawful =
    !seaNeeded || lawfulFullThemePlots(ctx, cubes, 'sea').length > 0;
  // Under-12-words law (owner, 2026-12-17): name what is trapped and
  // the remedy in one short line.
  if (farmNeeded && seaNeeded && !farmLawful && !seaLawful) {
    return 'لا مكان صالح للمزرعة والبحر؛ اهدم العائق أو اشترِ أرضًا';
  }
  if (farmNeeded && !farmLawful) {
    return 'لا مكان صالح للمزرعة هنا؛ اهدم العائق أو اشترِ أرضًا';
  }
  if (seaNeeded && !seaLawful) {
    return 'لا مكان صالح للبحر هنا؛ اهدم العائق أو اشترِ أرضًا';
  }
  return 'لا مكان يجمع المزرعة والبحر؛ اهدم العائق أو اشترِ أرضًا';
}

function alreadyTrappedPairGuidance(
  ctx: PlacementContext,
  cubes: Cube[],
  themeId: ThemeId
): string | null {
  const isFarm = themeId === 'farm' || themeId === 'wheat_farm';
  if (!isFarm && themeId !== 'sea') return null;
  const { farmNeeded, seaNeeded } = pairThemesNeeded(ctx, cubes);
  if (!farmNeeded && !seaNeeded) return null;
  if (neededPairAchievable(ctx, cubes, farmNeeded, seaNeeded)) return null;
  return trappedPairGuidanceMessage(ctx, cubes, themeId, farmNeeded, seaNeeded);
}

function genesisPairTrapMessage(
  ctx: PlacementContext,
  cubes: Cube[],
  cube: Cube,
  themeId: ThemeId,
  targetSlot: SlotIndex
): string | null {
  const isFarm = themeId === 'farm' || themeId === 'wheat_farm';
  const { farmNeeded, seaNeeded } = pairThemesNeeded(ctx, cubes);
  if (!farmNeeded && !seaNeeded) return null;
  if (!neededPairAchievable(ctx, cubes, farmNeeded, seaNeeded)) {
    return isFarm || themeId === 'sea'
      ? trappedPairGuidanceMessage(ctx, cubes, themeId, farmNeeded, seaNeeded)
      : null;
  }
  const trial = withPlacement(cubes, cube.id, themeId, targetSlot);
  const after = pairThemesNeeded(ctx, trial);
  if (!after.farmNeeded && !after.seaNeeded) return null;
  if (neededPairAchievable(ctx, trial, after.farmNeeded, after.seaNeeded)) {
    return null;
  }
  if (after.farmNeeded && after.seaNeeded) {
    return 'لا بناء هنا — يقفل آخر مكان للمزرعة والبحر.';
  }
  if (after.farmNeeded) {
    return themeId === 'sea'
      ? 'لا بحر هنا — يقفل آخر مكان للمزرعة.'
      : 'لا بناء هنا — يقفل آخر مكان للمزرعة.';
  }
  return isFarm
    ? 'لا مزرعة هنا — تقفل آخر مكان للبحر.'
    : 'لا بناء هنا — يقفل آخر مكان للبحر.';
}


/** V3.365: the refusal names the REAL cause on THIS plot — the
 *  neighbour it crowds, whose doorstep it pinches, or its own
 *  doorstep/entrance — instead of one generic «مساحة أوسع» that
 *  fired identically on a surrounded plot and a plot with three
 *  empty sides (Instinct measurements). A full-footprint theme
 *  (the mill) also declares it needs the whole plot, which is
 *  why a half-size bakery can fit where the mill cannot. */
export function freeSpaceRefusalMessage(
  violations: readonly { kind: string; otherThemeId?: ThemeId }[] | undefined,
  themeId: ThemeId
): string {
  const name = STRINGS.themes[themeId].name;
  const fullNote = THEMES[themeId].footprint === 'full'
    ? ` ${name} بحجم قطعة كاملة.`
    : '';
  const v = violations?.[0];
  if (!v) {
    return `لا ${name} هنا — الممر ضيق للمواطنين.${fullNote}`;
  }
  const other = v.otherThemeId ? STRINGS.themes[v.otherThemeId].name : null;
  switch (v.kind) {
    case 'seam':
      return `لا ${name} هنا — قريب من ${other ?? 'مبنى مجاور'}، الممر يضيق.${fullNote}`;
    case 'neighbour-doorstep':
      return `لا ${name} هنا — يضيّق مدخل ${other ?? 'مبنى مجاور'}.${fullNote}`;
    case 'own-doorstep':
      return `لا ${name} هنا — مدخله محصور بلا وقوف.${fullNote}`;
    case 'own-entrance':
      return `لا ${name} هنا — طريق دخوله محصور.${fullNote}`;
    default:
      return `لا ${name} هنا — الممر ضيق للمواطنين.${fullNote}`;
  }
}

/**
 * V3.291 (Instinct build-mode defect): the genesis reserve rule,
 * named BEFORE any placement attempt. While the farm and/or the
 * sea are still missing, a build that would close their last
 * lawful plot is refused (pair_trap below) — the player must see
 * that rule in the build banner up front, not discover it only
 * after a refused tap. Null once both exist / objectives are done,
 * so the banner never warns about a rule that no longer applies.
 * The refusal logic itself is unchanged.
 */
export function placementReserveRuleAr(
  ctx: PlacementContext
): string | null {
  const { farmNeeded, seaNeeded } = pairThemesNeeded(ctx, ctx.cubes);
  if (!farmNeeded && !seaNeeded) return null;
  if (farmNeeded && seaNeeded) {
    return 'الحجز: اترك مكانًا للمزرعة والبحر.';
  }
  if (farmNeeded) {
    return 'الحجز: اترك مكانًا للمزرعة.';
  }
  return 'الحجز: اترك مكانًا للبحر.';
}

/** V3.414: a refusal must point somewhere real — nearest plot
 * where this building actually fits, named صف/عمود, or buy land.
 * V3.474: candidates are judged by the FULL placement verdict, not
 * the weaker candidate check — an embassy-reserved plot (or one
 * closing the genesis pair) passed that check, got named in every
 * refusal, then refused on the tap, sending the player in a circle
 * (Instinct live: every hotel refusal ended with the same plot).
 * Guidance is suppressed inside candidate verdicts so a refused
 * candidate never recurses into its own guidance. */
export function nearestValidPlotAr(ctx: PlacementContext, from: Cube, themeId: ThemeId): string {
  let best: Cube | null = null; let bestDist = Infinity;
  for (const cand of ctx.cubes) {
    if (cand.owner !== 'player' || cand.id === from.id) continue;
    const verdict = evaluatePlacement(ctx, cand, themeId, { guidance: false });
    if (!verdict.valid || verdict.targetSlot === null) continue;
    const d = Math.abs(cand.row - from.row) + Math.abs(cand.col - from.col);
    if (d < bestDist) { bestDist = d; best = cand; }
  }
  return best
    ? ` أقرب أرض ينفع فيها: ${landDisplayNameAr(best)}.`
    : ' لا أرض صالحة — اشترِ أرضًا أو اهدم مبنى.';
}

/**
 * The one verdict. `assumeOwned` judges an unowned-but-purchasable
 * plot as if the king already bought it (the «شراء وبناء» offer and
 * its gold highlight) — every other law still applies in full.
 */
export function evaluatePlacement(
  ctx: PlacementContext,
  cube: Cube,
  themeId: ThemeId,
  opts?: { assumeOwned?: boolean; guidance?: boolean }
): PlacementVerdict {
  const guidance = opts?.guidance !== false;
  const cubes = opts?.assumeOwned
    ? ctx.cubes.map((c) =>
        c.id === cube.id ? { ...c, owner: 'player' as const } : c
      )
    : ctx.cubes;
  const target = opts?.assumeOwned
    ? { ...cube, owner: 'player' as const }
    : cube;
  const subCtx: PlacementContext = { ...ctx, cubes };

  if (shareSet(ctx).has(target.id)) {
    return {
      valid: false,
      targetSlot: null,
      reason: 'estate_plot',
      messageAr: 'لا بناء هنا — دي تركة ورثة بأنصبة.',
    };
  }
  if (target.collateralLoanId != null) {
    return {
      valid: false,
      targetSlot: null,
      reason: 'collateral',
      messageAr: 'لا يمكن البناء على أرض مرهونة لقرض حسن قائم',
    };
  }
  if (embassySet(ctx).has(target.id)) {
    return {
      valid: false,
      targetSlot: null,
      reason: 'embassy_plot',
      messageAr: 'هذه الأرض مخصصة لمقر سفارة دبلوماسية',
    };
  }

  const check = canPlaceThemeOnCubeChecked(cubes, target, themeId, ctx.level);
  if (!check.valid || check.targetSlot === null) {
    return {
      valid: false,
      targetSlot: null,
      reason: check.reason ?? 'occupied',
      messageAr:
        check.reason === 'free_space'
          ? (alreadyTrappedPairGuidance(subCtx, cubes, themeId) ??
            freeSpaceRefusalMessage(check.freeSpaceViolations, themeId) +
              (guidance ? nearestValidPlotAr(subCtx, target, themeId) : ''))
          : placementRefusalMessage(
              check.reason ?? 'occupied',
              target,
              themeId,
              cubes
            ),
    };
  }

  const theme = THEMES[themeId];
  if (
    check.targetSlot === 0 &&
    (themeId === 'sea' || theme.footprint === 'full')
  ) {
    const seaCoords = cubes
      .filter((c) => c.themeId === 'sea' || c.secondThemeId === 'sea')
      .map((c) => cellToWorldCenter(c.row, c.col));
    const clearance = validatePlacementClearance(
      cubes,
      seaCoords,
      target.row,
      target.col,
      themeId,
      0
    );
    if (!clearance.ok) {
      return {
        valid: false,
        targetSlot: null,
        reason: 'clearance',
        messageAr:
          alreadyTrappedPairGuidance(subCtx, cubes, themeId) ??
          (clearance.reason === 'seals-existing-door'
            ? `لا ${STRINGS.themes[themeId].name} هنا — يقفل باب الجار.`
            : `لا ${STRINGS.themes[themeId].name} هنا — بابه بلا طريق مفتوح.` +
              (guidance ? nearestValidPlotAr(subCtx, target, themeId) : '')),
      };
    }
  }

  const trapMessage = genesisPairTrapMessage(
    subCtx,
    cubes,
    target,
    themeId,
    check.targetSlot
  );
  if (trapMessage) {
    return {
      valid: false,
      targetSlot: null,
      reason: 'pair_trap',
      messageAr: trapMessage,
    };
  }

  return { valid: true, targetSlot: check.targetSlot };
}

/**
 * Every plot the king can actually build on right now (owned), by
 * the same verdict execution will use — the highlight set. Buyable
 * neutral plots are judged separately with assumeOwned.
 */
export function validPlacementPlots(
  ctx: PlacementContext,
  themeId: ThemeId
): Array<{ cube: Cube; targetSlot: SlotIndex }> {
  const out: Array<{ cube: Cube; targetSlot: SlotIndex }> = [];
  for (const cube of ctx.cubes) {
    if (cube.owner !== 'player') continue;
    const verdict = evaluatePlacement(ctx, cube, themeId, { guidance: false });
    if (verdict.valid && verdict.targetSlot !== null) {
      out.push({ cube, targetSlot: verdict.targetSlot });
      // V3.1262 (owner: more available places): a half-size building
      // on a fully empty plot can take either half — mark both blue
      // halves so the player sees every place he can build.
      if (THEMES[themeId].footprint === 'half'
        && cube.themeId === null && cube.secondThemeId === null) {
        out.push({ cube, targetSlot: (1 - verdict.targetSlot) as SlotIndex });
      }
    }
  }
  return out;
}
