import {
  CUBE_DISTANCE_PRICE_STEP,
  CUBE_PRICE_ROUND_STEP,
  CUBE_PURCHASE_BASE_COST,
  FOOD_RESOURCES,
  THEMES,
  WAGE_BY_THEME,
} from './constants';
import { ageYears } from './citizens';
import { HUNGER_AVG_SCORE_THRESHOLD, meanNeedHistory7 } from './needs';
import { addCitizenMemory } from './personality';
import { privateProjectsIncomeAr } from './countNounAr';
import { formatGoldAmountAr } from './silver';
import { STRINGS } from './strings';
import { computeEmploymentCounts, workingCitizenIds } from './workerCounts';
import { currentOutfit } from './wardrobe';
import type {
  Citizen,
  CitizenClassId,
  ClassTransition,
  Cube,
  InvestmentContract,
  OfficeFax,
  PrivateAd,
  Warehouse,
} from './types';

/**
 * V5 Prompt 9 — Class economy (economy of طبقات) + amendment A2.
 *
 * Truth rules for everything in this module:
 * - A citizen's class is DERIVED, never assigned: a pure function of his
 *   real wealth, real monthly income, real employment, real owned
 *   businesses and the outfit he is actually wearing — with hysteresis,
 *   so a citizen hovering at a boundary cannot flicker month to month.
 * - The kingdom's class distribution is COMPUTED from the citizens every
 *   time it is shown; no aggregate is ever stored and trusted.
 * - No gold is minted anywhere here: generosity and theft move existing
 *   gold/food between real owners; fines move citizen gold to the
 *   treasury; upkeep (A2) is a real treasury sink for imported
 *   maintenance materials, and a building whose upkeep is unpaid is
 *   honestly `degraded` — out of production — until it is paid again.
 * - Private projects close only on evidence: an owner who cannot afford
 *   his own posted wage three months running loses the project
 *   (original plan §3: weak demand and losses close projects).
 */

// ============================================================================
// E1: Class derivation (five classes of the original plan §1)
// ============================================================================

export const CLASS_RANK: Record<CitizenClassId, number> = {
  unemployed: 0,
  working: 1,
  middle: 2,
  rich: 3,
  investor: 4,
};

export const CLASS_BY_RANK: readonly CitizenClassId[] = [
  'unemployed',
  'working',
  'middle',
  'rich',
  'investor',
];

export const CLASS_LABELS_AR: Record<CitizenClassId, string> = {
  unemployed: 'بلا عمل',
  working: 'الطبقة العاملة',
  middle: 'الطبقة المتوسطة',
  rich: 'الأغنياء',
  investor: 'المستثمرون',
};

export const CLASS_HISTORY_CAP = 12;

/**
 * V3.821: eternal-register class journey as short visual lines.
 * Joining up to CLASS_HISTORY_CAP transitions with ' ← ' ran past
 * احمد's 2026-12-17 under-12-words law; title and each transition
 * now stand on their own line, order preserved, empty invents none.
 */
export function classJourneyLinesAr(
  history: readonly ClassTransition[]
): string[] {
  if (history.length === 0) return [];
  return [
    'رحلته بين الطبقات:',
    ...history.map((t, i) =>
      i === 0 ? CLASS_LABELS_AR[t.classId] : `← ${CLASS_LABELS_AR[t.classId]}`
    ),
  ];
}

/** Score = wealth + 3 months of income + business capital + dress signal. */
export const CLASS_SCORE_INCOME_MONTHS = 3;
/** Legacy flat capital per business — superseded V3.67 by real
 *  capital (land-equivalent price + build cost, below). Kept only
 *  as the documented floor a business plot can never read below. */
export const CLASS_SCORE_PER_BUSINESS = 60;
/** Purchase band of the worn outfit: 0 plain, 1 dressed, 2 fine. */
export const CLASS_SCORE_BAND_BONUS: Record<0 | 1 | 2, number> = {
  0: 0,
  1: 10,
  2: 25,
};

/** Enter/exit score bands (exit < enter = the hysteresis gap). */
// V3.204 (Ahmed: why rich 0?): bands were left on the old gold-price
// scale. Measured seed11/12mo: top net worth 138 no-tax / 411 welfare
// vs rich enter 420 = 35 months of the 12-gold wage, so nobody could
// ever read rich. Recalibrated to the live wage scale: middle 7.5
// months wage, rich 15 months, investor 25 months + a business.
// Prices/beginning were not the harm (poverty held); the stale band was.
export const CLASS_BANDS = {
  investor: { enter: 300, exit: 240 },
  rich: { enter: 180, exit: 140 },
  middle: { enter: 90, exit: 70 },
} as const;

export interface ClassInputs {
  wealth: number;
  monthlyIncome: number;
  employed: boolean;
  ownedBusinesses: number;
  /** V3.67 real capital: land-equivalent price of owned project
   *  plot(s) + build cost of owned business building(s). */
  capitalGold: number;
  /** V3.71 net worth (cash + real capital) and liquidity (cash),
   *  read separately: rich standing needs both. */
  netWorthGold: number;
  liquidityGold: number;
  /** V3.77: realizable assets and liabilities, named separately. */
  realizableAssetsGold: number;
  debtGold: number;
  partnerCapitalGold: number;
  /** Purchase band of the outfit actually worn (null = default dress). */
  outfitBand: 0 | 1 | 2 | null;
  score: number;
}

export interface ClassContext {
  ownedBusinessesByCitizen: Map<number, number>;
  incomeByCitizen: Map<number, number>;
  /** V3.613: citizens seated in a standing workplace only. */
  employedByCitizen: Map<number, boolean>;
  capitalByCitizen: Map<number, number>;
  /** V3.75: outstanding investment financing owed / partner capital
   *  placed — net worth reads assets minus debt, liquidity is cash. */
  debtByCitizen: Map<number, number>;
  partnerCapitalByCitizen: Map<number, number>;
}

/** Land-equivalent price of a plot — the same distance formula the
 *  crown charges (production.getLandEquivalentPrice), read from the
 *  shared constants so class standing tracks real land value. */
function landEquivalentPrice(cubes: readonly Cube[], cube: Cube): number {
  const palace = cubes.find((c) => c.owner === 'player' && c.themeId === 'palace');
  const dist = palace
    ? Math.abs(cube.row - palace.row) + Math.abs(cube.col - palace.col)
    : 1;
  const raw = CUBE_PURCHASE_BASE_COST * (1 + CUBE_DISTANCE_PRICE_STEP * dist);
  return Math.round(raw / CUBE_PRICE_ROUND_STEP) * CUBE_PRICE_ROUND_STEP;
}

function isBusinessTheme(themeId: string | null): boolean {
  if (!themeId) return false;
  if (themeId === 'house' || themeId === 'palace') return false;
  // A business employs people: it has a wage line in the economy.
  return (WAGE_BY_THEME[themeId as keyof typeof WAGE_BY_THEME] ?? 0) > 0;
}

/** Builds the real-state context class derivation reads from. */
export function buildClassContext(
  citizens: readonly Citizen[],
  cubes: readonly Cube[],
  privateAds?: readonly PrivateAd[],
  investmentContracts?: readonly InvestmentContract[],
  totalMonths?: number
): ClassContext {
  const ownedBusinessesByCitizen = new Map<number, number>();
  const capitalByCitizen = new Map<number, number>();
  for (const cube of cubes) {
    if (cube.owner !== 'player') continue;
    if (typeof cube.privateOwnerId !== 'number') continue;
    let count = 0;
    let capital = 0;
    for (const themeId of [cube.themeId, cube.secondThemeId]) {
      if (!isBusinessTheme(themeId)) continue;
      count += 1;
      // Real build cost at anchor (standing, not price speculation).
      capital += Math.max(0, Math.floor(THEMES[themeId as keyof typeof THEMES]?.cost ?? 0));
    }
    // V3.77 realizable assets: the plot itself is an asset whether it
    // carries a business or his house; build cost counts for business
    // buildings. Land counted once per plot, however many slots.
    capital += landEquivalentPrice(cubes, cube);
    if (count > 0) {
      ownedBusinessesByCitizen.set(
        cube.privateOwnerId,
        (ownedBusinessesByCitizen.get(cube.privateOwnerId) ?? 0) + count
      );
    }
    capitalByCitizen.set(
      cube.privateOwnerId,
      (capitalByCitizen.get(cube.privateOwnerId) ?? 0) + capital
    );
  }

  const adWageByWorker = new Map<number, number>();
  if (privateAds) {
    for (const ad of privateAds) {
      if (ad.filledBy !== null) {
        adWageByWorker.set(ad.filledBy, Math.max(0, Math.floor(ad.wage)));
      }
    }
  }

  // V3.613/V3.657: class employment/income read a REGISTERED seat
  // in a standing workplace only (workingCitizenIds, V3.611) — a
  // degraded stopped building pays no wage, and a phantom-employer,
  // crown-on-private, private second-slot, owner-self, spouse,
  // dead-employer or child record is not work and earns no class
  // income. Callers without the kingdom month skip only the age
  // gate, exactly as computeEmploymentCounts does.
  const working = workingCitizenIds(cubes, citizens, totalMonths);
  const incomeByCitizen = new Map<number, number>();
  const employedByCitizen = new Map<number, boolean>();
  for (const c of citizens) {
    let income = 0;
    const employed = working.has(c.id);
    if (employed && typeof c.employerId === 'number') {
      income =
        adWageByWorker.get(c.id) ??
        (c.jobThemeId ? (WAGE_BY_THEME[c.jobThemeId] ?? 0) : 0);
    } else if (employed && c.jobThemeId) {
      income = WAGE_BY_THEME[c.jobThemeId] ?? 0;
    }
    incomeByCitizen.set(c.id, income);
    employedByCitizen.set(c.id, employed);
  }

  const debtByCitizen = new Map<number, number>();
  const partnerCapitalByCitizen = new Map<number, number>();
  for (const contract of investmentContracts ?? []) {
    if (contract.status !== 'active') continue;
    const outstanding = Math.max(0, Math.floor(contract.outstandingGold));
    debtByCitizen.set(
      contract.founderId,
      (debtByCitizen.get(contract.founderId) ?? 0) + outstanding
    );
    if (contract.partners && contract.partners.length > 1 && contract.amountGold > 0) {
      for (const p of contract.partners) {
        partnerCapitalByCitizen.set(
          p.citizenId,
          (partnerCapitalByCitizen.get(p.citizenId) ?? 0) +
            Math.floor((outstanding * Math.max(0, Math.floor(p.amountGold))) / contract.amountGold)
        );
      }
    } else if (contract.partnerCitizenId != null) {
      partnerCapitalByCitizen.set(
        contract.partnerCitizenId,
        (partnerCapitalByCitizen.get(contract.partnerCitizenId) ?? 0) + outstanding
      );
    }
  }
  return {
    ownedBusinessesByCitizen, incomeByCitizen, employedByCitizen, capitalByCitizen,
    debtByCitizen, partnerCapitalByCitizen,
  };
}

export function classInputsFor(
  citizen: Citizen,
  ctx: ClassContext
): ClassInputs {
  const wealth = Math.max(0, Math.floor(citizen.wealth));
  const monthlyIncome = ctx.incomeByCitizen.get(citizen.id) ?? 0;
  const ownedBusinesses = ctx.ownedBusinessesByCitizen.get(citizen.id) ?? 0;
  const capitalGold = Math.max(0, Math.floor(ctx.capitalByCitizen.get(citizen.id) ?? 0));
  const employed = ctx.employedByCitizen?.get(citizen.id) ?? false;
  const outfit = currentOutfit(citizen);
  const outfitBand = outfit ? outfit.band : null;
  const debtGold = Math.max(0, Math.floor(ctx.debtByCitizen?.get(citizen.id) ?? 0));
  const partnerCapitalGold = Math.max(
    0, Math.floor(ctx.partnerCapitalByCitizen?.get(citizen.id) ?? 0)
  );
  // V3.77 net-worth HOLD: score IS net worth — realizable assets
  // (cash + silver purse + plot/building capital + partner
  // receivable) minus debts. Future income and the outfit he wears
  // are not assets; they stay readable fields, never score. Liquidity
  // (cash in hand) is separate and still gates rich/investor.
  // V3.1606: the wageSilver purse is real money in half-silver
  // steps (forged clamped at the 99.5 fraction cap); flooring it
  // to whole gold hid up to 99.5 silver from liquidity, net
  // worth, score and the citizen-card explanation.
  const purseSilver =
    typeof citizen.wageSilver === 'number' &&
    Number.isFinite(citizen.wageSilver)
      ? Math.min(99.5, Math.max(0, Math.round(citizen.wageSilver * 2) / 2))
      : 0;
  const liquidityGold = wealth + purseSilver / 100;
  const realizableAssetsGold = liquidityGold + capitalGold + partnerCapitalGold;
  const netWorthGold = realizableAssetsGold - debtGold;
  return {
    wealth,
    monthlyIncome,
    employed,
    ownedBusinesses,
    capitalGold,
    netWorthGold,
    liquidityGold,
    realizableAssetsGold,
    debtGold,
    partnerCapitalGold,
    outfitBand,
    score: netWorthGold,
  };
}

/** V3.71 liquidity floors (gold cash): rich needs the half-plot
 *  reserve scale in hand, investor a full plot scale; exit floors
 *  are half the entry floors (hysteresis, no flicker). */
export const CLASS_LIQUIDITY_FLOOR = {
  rich: { enter: 20, exit: 10 },
  investor: { enter: 40, exit: 20 },
} as const;

function highestBand(
  inputs: ClassInputs,
  mode: 'enter' | 'exit'
): CitizenClassId {
  const band = (id: keyof typeof CLASS_BANDS) => CLASS_BANDS[id][mode];
  const liquidity = Math.max(0, Math.floor(inputs.liquidityGold ?? inputs.wealth ?? 0));
  if (
    inputs.ownedBusinesses >= 1 &&
    inputs.score >= band('investor') &&
    liquidity >= CLASS_LIQUIDITY_FLOOR.investor[mode]
  ) {
    return 'investor';
  }
  if (
    inputs.score >= band('rich') &&
    liquidity >= CLASS_LIQUIDITY_FLOOR.rich[mode]
  ) return 'rich';
  if (inputs.score >= band('middle')) return 'middle';
  if (inputs.employed || inputs.ownedBusinesses >= 1) return 'working';
  return 'unemployed';
}

/**
 * Pure class derivation with hysteresis. Same inputs + same previous
 * class -> same result, always. A citizen keeps his class while its
 * (lower) exit condition still holds, so boundary oscillation is
 * mathematically impossible without a real change of state.
 */
export function deriveClassFromInputs(
  inputs: ClassInputs,
  prevClass: CitizenClassId | null | undefined
): CitizenClassId {
  const enter = highestBand(inputs, 'enter');
  if (prevClass === null || prevClass === undefined) return enter;
  const prevRank = CLASS_RANK[prevClass];
  if (CLASS_RANK[enter] >= prevRank) return enter;
  const exit = highestBand(inputs, 'exit');
  return CLASS_BY_RANK[Math.min(prevRank, Math.max(CLASS_RANK[enter], CLASS_RANK[exit]))];
}

/**
 * Derives the class of every citizen. Minors (under 18) inherit the
 * highest class among the adults of their own household — a child is
 * as rich as the house that feeds him; with no adult in the household
 * he is derived from his own (usually empty) inputs.
 */
export function deriveCitizenClasses(
  citizens: readonly Citizen[],
  cubes: readonly Cube[],
  totalMonths: number,
  privateAds?: readonly PrivateAd[],
  investmentContracts?: readonly InvestmentContract[]
): Map<number, CitizenClassId> {
  const ctx = buildClassContext(citizens, cubes, privateAds, investmentContracts, totalMonths);
  const result = new Map<number, CitizenClassId>();
  const adultBestByHousehold = new Map<number, number>();

  for (const c of citizens) {
    if (ageYears(c, totalMonths) < 18) continue;
    const cls = deriveClassFromInputs(
      classInputsFor(c, ctx),
      c.wealthClass
    );
    result.set(c.id, cls);
    const rank = CLASS_RANK[cls];
    const prev = adultBestByHousehold.get(c.householdId);
    if (prev === undefined || rank > prev) {
      adultBestByHousehold.set(c.householdId, rank);
    }
  }
  for (const c of citizens) {
    if (result.has(c.id)) continue;
    const inherited = adultBestByHousehold.get(c.householdId);
    if (inherited !== undefined) {
      result.set(c.id, CLASS_BY_RANK[inherited]);
    } else {
      result.set(
        c.id,
        deriveClassFromInputs(classInputsFor(c, ctx), c.wealthClass)
      );
    }
  }
  return result;
}

/**
 * Applies derived classes onto citizens, recording transitions.
 * Returns the same array reference when nothing changed.
 */
export function applyDerivedClasses(
  citizens: Citizen[],
  cubes: readonly Cube[],
  totalMonths: number,
  privateAds?: readonly PrivateAd[],
  investmentContracts?: readonly InvestmentContract[]
): { citizens: Citizen[]; changed: number } {
  const derived = deriveCitizenClasses(
    citizens, cubes, totalMonths, privateAds, investmentContracts
  );
  let changed = 0;
  const next = citizens.map((c) => {
    const cls = derived.get(c.id);
    if (!cls || cls === c.wealthClass) return c;
    changed += 1;
    const history = [...(c.classHistory ?? []), { month: totalMonths, classId: cls }].slice(
      -CLASS_HISTORY_CAP
    );
    return { ...c, wealthClass: cls, classHistory: history };
  });
  return { citizens: changed > 0 ? next : citizens, changed };
}

/** The kingdom's class distribution — computed from citizens, never stored. */
export function computeClassDistribution(
  citizens: readonly Citizen[],
  cubes: readonly Cube[],
  totalMonths: number,
  privateAds?: readonly PrivateAd[],
  investmentContracts?: readonly InvestmentContract[]
): Record<CitizenClassId, number> {
  const derived = deriveCitizenClasses(
    citizens, cubes, totalMonths, privateAds, investmentContracts
  );
  const dist: Record<CitizenClassId, number> = {
    unemployed: 0,
    working: 0,
    middle: 0,
    rich: 0,
    investor: 0,
  };
  for (const cls of derived.values()) dist[cls] += 1;
  return dist;
}

/**
 * V3.808: each present class on its own visual line for the palace
 * face — joining all five reached 13 words, against احمد law
 * (2026-12-17) that details in full stay under 12 words.
 * Palace order preserved; zero classes omitted, never invented.
 */
export function classDistributionLinesAr(
  dist: Record<CitizenClassId, number>,
): string[] {
  const order: CitizenClassId[] = [
    'investor', 'rich', 'middle', 'working', 'unemployed',
  ];
  return order
    .filter((id) => dist[id] > 0)
    .map((id) => id === 'unemployed'
      // V3.2764: class scope is any adult with no job and no
      // business (pensioner included) — bare «بلا عمل N»
      // clashed with the labor office working-age count.
      ? `بلا عمل ولا مشروع ${dist[id]}`
      : `${CLASS_LABELS_AR[id]} ${dist[id]}`);
}

/** CitizenCard "WHY": the deciding factors of this citizen's class, in Arabic. */
export function explainClassAr(
  citizen: Citizen,
  citizens: readonly Citizen[],
  cubes: readonly Cube[],
  totalMonths: number,
  privateAds?: readonly PrivateAd[],
  investmentContracts?: readonly InvestmentContract[]
): { classId: CitizenClassId; labelAr: string; reasonsAr: string[] } {
  // V3.77: the explanation reads the SAME contracts as derivation.
  const ctx = buildClassContext(citizens, cubes, privateAds, investmentContracts, totalMonths);
  const inputs = classInputsFor(citizen, ctx);
  const derived = deriveCitizenClasses(citizens, cubes, totalMonths, privateAds, investmentContracts);
  const classId = derived.get(citizen.id) ?? 'unemployed';
  const reasons: string[] = [];
  if (inputs.ownedBusinesses > 0) {
    reasons.push(`يملك ${privateProjectsIncomeAr(inputs.ownedBusinesses)}`);
  }
  if (inputs.employed && citizen.jobThemeId) {
    const jobName = STRINGS.themes[citizen.jobThemeId]?.name ?? 'عمل';
    reasons.push(
      typeof citizen.employerId === 'number'
        ? `يعمل ${jobName} لصاحب مشروع خاص بأجر ${inputs.monthlyIncome} ذهب شهريًا`
        : `يعمل ${jobName} بأجر شهري نحو ${inputs.monthlyIncome} ذهب`
    );
  } else if (
    // V3.671: the stopped-maintenance reason names a registered
    // seat in a degraded building only — a raw record pointing at
    // a degraded cube (fake employer, crown-on-private, private
    // second slot, owner-self, wife, dead employer, child,
    // slotless) held no seat, so no job of his stopped.
    citizen.jobCubeId !== null &&
    computeEmploymentCounts(cubes, citizens, totalMonths).registeredIds.has(
      citizen.id
    ) &&
    cubes.some((cube) => cube.id === citizen.jobCubeId && cube.degraded)
  ) {
    reasons.push('شغله واقف صيانة — ادفع صيانتها يرجع يقبض');
  } else if (inputs.ownedBusinesses === 0) {
    reasons.push('بلا عمل وبلا مشروع في الوقت الحالي');
  }
  reasons.push(
    `صافي ثروته ${formatGoldAmountAr(inputs.netWorthGold)}`,
    `حاجات تتباع ${formatGoldAmountAr(inputs.realizableAssetsGold)}`,
    `فلوس في الإيد ${formatGoldAmountAr(inputs.liquidityGold)}`
  );
  if (inputs.debtGold > 0) {
    reasons.push(`عليه تمويل قائم ${inputs.debtGold} ذهب يُخصم من صافي ثروته`);
  }
  if (inputs.partnerCapitalGold > 0) {
    reasons.push(`له رأس مال شراكة قائم ${inputs.partnerCapitalGold} ذهب عند مشروع شريك`);
  }
  if (inputs.outfitBand === 2) {
    reasons.push('يرتدي ملابس فاخرة اشتراها بنفسه');
  } else if (inputs.outfitBand === 1) {
    reasons.push('يرتدي ملابس جيدة اشتراها بنفسه');
  }
  if (ageYears(citizen, totalMonths) < 18) {
    reasons.push('قاصر — طبقته هي طبقة أسرته التي يعيش في كنفها');
  }
  return { classId, labelAr: CLASS_LABELS_AR[classId], reasonsAr: reasons };
}

/** Sanitizes saved class fields on hydrate: valid values pass through
 * byte-identical; garbage is dropped (class is re-derived, never trusted). */
export function sanitizeClassFieldsOnHydrate(raw: {
  wealthClass?: unknown;
  classHistory?: unknown;
}): { wealthClass?: CitizenClassId; classHistory?: ClassTransition[] } {
  const valid: readonly string[] = [
    'unemployed',
    'working',
    'middle',
    'rich',
    'investor',
  ];
  const out: { wealthClass?: CitizenClassId; classHistory?: ClassTransition[] } = {};
  if (typeof raw.wealthClass === 'string' && valid.includes(raw.wealthClass)) {
    out.wealthClass = raw.wealthClass as CitizenClassId;
  }
  if (Array.isArray(raw.classHistory)) {
    const clean: ClassTransition[] = [];
    for (const e of raw.classHistory) {
      if (
        e &&
        typeof e === 'object' &&
        typeof (e as ClassTransition).month === 'number' &&
        Number.isFinite((e as ClassTransition).month) &&
        typeof (e as ClassTransition).classId === 'string' &&
        valid.includes((e as ClassTransition).classId)
      ) {
        clean.push({
          month: Math.max(0, Math.trunc((e as ClassTransition).month)),
          classId: (e as ClassTransition).classId as CitizenClassId,
        });
      }
    }
    out.classHistory = clean.slice(-CLASS_HISTORY_CAP);
  }
  return out;
}

// ============================================================================
// E4: A2 — Kingdom upkeep that scales with size
// ============================================================================

/** Gold per built theme slot per month (50 silver; settled silver-exact). */
export const UPKEEP_PER_BUILT_SLOT = 0.5;
/** +0.5 gold per full 20 citizens (roads, lighting, water watch). */
export const UPKEEP_CITIZENS_PER_STEP = 20;
/** +0.5 gold per full 16 owned land cubes (borders, paths, wells). */
export const UPKEEP_LAND_PER_STEP = 16;

export interface UpkeepDue {
  total: number;
  /** Per-cube building upkeep only (kingdom-wide terms are not per-cube). */
  perCube: Map<number, number>;
  kingdomTerms: number;
}

/**
 * Mega-audit Tier 4 (D4): the founding grace ramp. The audit measured
 * month-1 upkeep (22–26) above month-1 income (0–10) under every
 * policy — a new kingdom was billed like an old one before it had a
 * single taxpayer. Upkeep now scales in with the kingdom's age (the
 * totalMonths of the month being processed): month 1 free (the
 * founding works are new — nothing needs maintenance yet), then
 * 25% / 50% / 75%, full from month 5. This is a smaller OBLIGATION,
 * not minted gold: late-game upkeep is untouched, so the ramp is a
 * real difficulty curve — pressure rises as the kingdom grows.
 */
export const UPKEEP_FULL_RAMP_MONTH = 5;

export function upkeepAgeFactor(totalMonths: number): number {
  const month = Math.max(1, Math.floor(totalMonths) || 1);
  if (month >= UPKEEP_FULL_RAMP_MONTH) return 1;
  return (month - 1) / (UPKEEP_FULL_RAMP_MONTH - 1);
}

export function computeUpkeepDue(
  cubes: readonly Cube[],
  population: number,
  totalMonths: number = UPKEEP_FULL_RAMP_MONTH
): UpkeepDue {
  const factor = upkeepAgeFactor(totalMonths);
  const perCube = new Map<number, number>();
  let total = 0;
  let ownedCubes = 0;
  for (const cube of cubes) {
    if (cube.owner !== 'player') continue;
    ownedCubes += 1;
    // The palace is the crown's own household, not municipal maintenance.
    // The Diamond & Designs Store is likewise a crown landmark (non-demolishable,
    // cost 0, 0 workers, a service building — not a production asset), so it is
    // exempt beside the palace: charging it upkeep would be a new economy cost
    // its commissioned design never carried (coordinator ruling 2026-12-06).
    // V3.595: exemption is per slot, not per cube — the signal
    // tower is half-footprint, so a real building beside it still
    // owes its own upkeep, and a tower in the second slot adds none.
    const exempt = (t: Cube['themeId']) =>
      t === 'palace' || t === 'diamond_shop' || t === 'signal_tower';
    const slots =
      (cube.themeId && !exempt(cube.themeId) ? 1 : 0) +
      (cube.secondThemeId && !exempt(cube.secondThemeId) ? 1 : 0);
    if (slots === 0) continue;
    const due = slots * UPKEEP_PER_BUILT_SLOT * factor;
    perCube.set(cube.id, due);
    total += due;
  }
  const kingdomTerms =
    (Math.floor(Math.max(0, population) / UPKEEP_CITIZENS_PER_STEP) +
      Math.floor(ownedCubes / UPKEEP_LAND_PER_STEP)) *
    UPKEEP_PER_BUILT_SLOT *
    factor;
  total += kingdomTerms;
  return { total, perCube, kingdomTerms };
}

export interface UpkeepResult {
  cubes: Cube[];
  due: number;
  paid: number;
  degradedCount: number;
  /** The part of `paid` the treasury bore (crown buildings + kingdom terms). */
  treasuryPaid: number;
  /** The part of `paid` the private owners bore from their own wallets. */
  ownerPaid: number;
  /** Per private cube: the upkeep its owner paid this month (the books' upkeep line). */
  ownerPaidByCube: Record<number, number>;
  /** The owner payments, in deterministic cube order, for the caller
   * to execute through transferGold (citizens → palace). Empty when
   * no citizens were provided (legacy callers: the treasury pays all). */
  ownerPayments: Array<{ cubeId: number; ownerId: number; amount: number }>;
}

/**
 * Settles one month of upkeep. Kingdom-wide terms are paid first; then
 * each building in deterministic cube order is paid in full or honestly
 * marked degraded (paid nothing). A degraded building recovers in the
 * first month its upkeep is fully paid again.
 *
 * Chain Step 3 (element 2 M4/M5): a PRIVATE building's upkeep is the
 * OWNER's cost, not a crown subsidy — the owner pays it from his own
 * wallet, and it lands on his business's books as the upkeep line.
 * The function DECIDES who pays what and returns the payments for the
 * caller to execute through transferGold (citizens → palace, the
 * world-market proxy for the imported materials); it moves no money
 * itself, so the caller settles `treasuryPaid` treasury → palace and
 * each owner payment the same way. An owner with several buildings is
 * charged against his REMAINING wealth as the cubes are decided in
 * order, so the decision can never promise more than he holds. When
 * no citizens are provided (legacy callers and unit tests) the treasury
 * pays every building, the old behaviour — the live game always
 * provides them.
 */
/** Crown share of upkeep: kingdom terms + non-private buildings.
 * Private owners pay their own share, so forecasts/warnings must not
 * charge it to the treasury. */
export function crownUpkeepDue(cubes: Cube[], population: number, totalMonths?: number): number {
  const due = computeUpkeepDue(cubes, population, totalMonths);
  let crown = due.kingdomTerms;
  for (const cube of cubes) {
    if (typeof cube.privateOwnerId !== 'number') crown += due.perCube.get(cube.id) ?? 0;
  }
  return crown;
}

export function runUpkeep(
  cubes: Cube[],
  population: number,
  treasuryGold: number,
  totalMonths: number = UPKEEP_FULL_RAMP_MONTH,
  citizens?: Citizen[]
): UpkeepResult {
  const { total, perCube, kingdomTerms } = computeUpkeepDue(
    cubes,
    population,
    totalMonths
  );
  let remaining = Math.max(0, treasuryGold);
  let paid = 0;
  let treasuryPaid = 0;
  let ownerPaid = 0;
  const ownerPaidByCube: Record<number, number> = {};
  const ownerPayments: Array<{ cubeId: number; ownerId: number; amount: number }> = [];
  // An owner's remaining wealth as his buildings are decided in
  // order — one owner, several cubes, one wallet.
  const ownerRemaining = new Map<number, number>();
  if (citizens) {
    for (const c of citizens) {
      ownerRemaining.set(
        c.id,
        Math.max(0, (Number.isFinite(c.wealth) ? c.wealth : 0) + (c.wageSilver ?? 0) / 100)
      );
    }
  }

  const paidKingdom = Math.min(remaining, kingdomTerms);
  remaining -= paidKingdom;
  paid += paidKingdom;
  treasuryPaid += paidKingdom;

  let degradedCount = 0;
  let changed = false;
  const sortedIds = Array.from(perCube.keys()).sort((a, b) => a - b);
  const paidCubes = new Set<number>();
  const cubeById = new Map(cubes.map((c) => [c.id, c]));
  for (const id of sortedIds) {
    const due = perCube.get(id) ?? 0;
    const cube = cubeById.get(id);
    const ownerId =
      typeof cube?.privateOwnerId === 'number' ? cube.privateOwnerId : null;
    if (ownerId !== null && citizens) {
      const afford = ownerRemaining.get(ownerId) ?? 0;
      if (afford >= due) {
        ownerRemaining.set(ownerId, afford - due);
        paid += due;
        ownerPaid += due;
        ownerPaidByCube[id] = due;
        ownerPayments.push({ cubeId: id, ownerId, amount: due });
        paidCubes.add(id);
      }
      continue;
    }
    if (remaining >= due) {
      remaining -= due;
      paid += due;
      treasuryPaid += due;
      paidCubes.add(id);
    }
  }

  const nextCubes = cubes.map((cube) => {
    const due = perCube.get(cube.id);
    if (due === undefined) {
      if (cube.degraded) {
        changed = true;
        return { ...cube, degraded: false };
      }
      return cube;
    }
    const shouldDegrade = !paidCubes.has(cube.id);
    if (shouldDegrade) degradedCount += 1;
    if (Boolean(cube.degraded) === shouldDegrade) return cube;
    changed = true;
    return { ...cube, degraded: shouldDegrade };
  });

  return {
    cubes: changed ? nextCubes : cubes,
    due: total,
    paid,
    degradedCount,
    treasuryPaid,
    ownerPaid,
    ownerPaidByCube,
    ownerPayments,
  };
}

// ============================================================================
// E5 + closures: the monthly class-economy pass
// ============================================================================

export const GENEROSITY_MIN_WEALTH = 120;
export const GENEROSITY_RECIPIENT_MAX_WEALTH = 25;
export const GENEROSITY_MAX_GIFT = 10;
export const GENEROSITY_GIVER_RESERVE = 100;

export const THEFT_FOOD_UNITS = 2;
export const THEFT_FINE = 5;
export const THEFT_CAUGHT_CHANCE = 0.4;
export const THEFT_CHANCE_DISHONEST = 0.3;
export const THEFT_CHANCE_SLIPPERY = 0.2;
export const THEFT_CHANCE_BALANCED = 0.12;

export const CLOSURE_IDLE_MONTHS = 3;
// Chain Step 3 (element 2 M4/M5): the no-sales closure rule (plan
// element 3, closure (b)) — a private business with zero sales for
// this many completed months running AND an empty store closes.
export const CLOSURE_NO_SALE_MONTHS = 3;

/** Deterministic unit hash in [0,1) — same inputs, same roll, forever. */
export function classUnitHash(a: number, b: number): number {
  let h = (a * 374761393 + b * 668265263) ^ 0x5bf03635;
  h = Math.imul(h ^ (h >>> 13), 1274126177);
  return ((h ^ (h >>> 16)) >>> 0) / 4294967296;
}

export interface ClassMonthlyPassInput {
  citizens: Citizen[];
  cubes: Cube[];
  warehouse: Warehouse;
  privateAds: PrivateAd[];
  totalMonths: number;
}

export interface ClassMonthlyPassResult {
  citizens: Citizen[];
  cubes: Cube[];
  warehouse: Warehouse;
  privateAds: PrivateAd[];
  newFaxes: OfficeFax[];
  /** Fines collected for the treasury (citizens -> treasury, ledgered by caller). */
  treasuryGain: number;
  theftsAttempted: number;
  theftsCaught: number;
  generosityGiven: number;
  projectsClosed: number;
}

function removeFoodUnits(
  warehouse: Warehouse,
  units: number
): { warehouse: Warehouse; taken: Partial<Record<string, number>> } {
  const next: Warehouse = { ...warehouse };
  const taken: Partial<Record<string, number>> = {};
  let remaining = units;
  const order = [...FOOD_RESOURCES].sort(
    (a, b) => (next[b] ?? 0) - (next[a] ?? 0)
  );
  for (const key of order) {
    if (remaining <= 0) break;
    const avail = Math.max(0, Math.floor(next[key] ?? 0));
    const take = Math.min(avail, remaining);
    if (take > 0) {
      next[key] = avail - take;
      taken[key] = take;
      remaining -= take;
    }
  }
  return { warehouse: next, taken };
}

function totalFoodOf(warehouse: Warehouse): number {
  return FOOD_RESOURCES.reduce(
    (sum, key) => sum + Math.max(0, Math.floor(warehouse[key] ?? 0)),
    0
  );
}

/**
 * One month of class economy, run inside the monthly processor AFTER
 * payroll, spending and private labour matching (jobs and wealth are
 * final for the month). Order inside the pass:
 *   1. classes re-derived (mobility + history)
 *   2. generosity: the generous feed their poor kin (transfers only)
 *   3. conditional theft: desperation + dishonesty, never honest men
 *   4. project closures: owners who cannot pay their own wage bill
 * Everything is deterministic; no Math.random anywhere.
 */
export function runClassMonthlyPass(
  input: ClassMonthlyPassInput
): ClassMonthlyPassResult {
  const totalMonths = Math.max(0, Math.trunc(input.totalMonths));
  let warehouse: Warehouse = { ...input.warehouse };
  let cubes = input.cubes;
  let privateAds = input.privateAds;
  const newFaxes: OfficeFax[] = [];
  let treasuryGain = 0;
  let theftsAttempted = 0;
  let theftsCaught = 0;
  let generosityGiven = 0;
  let projectsClosed = 0;

  // 1) Classes (mobility is just derivation over new real state)
  const applied = applyDerivedClasses(
    input.citizens,
    cubes,
    totalMonths,
    privateAds
  );
  let citizens = applied.citizens;
  const classById = deriveCitizenClasses(citizens, cubes, totalMonths, privateAds);
  const byId = new Map<number, Citizen>();
  for (const c of citizens) byId.set(c.id, c);
  const mutableCitizens = citizens.map((c) => ({ ...c }));
  const mutableById = new Map<number, Citizen>();
  for (const c of mutableCitizens) mutableById.set(c.id, c);

  // 2) Generosity — a generous citizen with real surplus feeds his
  // poorest kin. Intra-citizen transfer: total citizen wealth conserved.
  const givers = mutableCitizens
    .filter(
      (c) =>
        c.traits?.generosity === 'generous' &&
        ageYears(c, totalMonths) >= 18 &&
        c.wealth >= GENEROSITY_MIN_WEALTH
    )
    .sort((a, b) => a.id - b.id);
  for (const giver of givers) {
    const kin = mutableCitizens.filter(
      (c) =>
        c.id !== giver.id &&
        c.wealth <= GENEROSITY_RECIPIENT_MAX_WEALTH &&
        (c.householdId === giver.householdId ||
          c.spouseId === giver.id ||
          giver.spouseId === c.id ||
          (c.parentIds !== null &&
            (c.parentIds[0] === giver.id || c.parentIds[1] === giver.id)) ||
          (giver.parentIds !== null &&
            (giver.parentIds[0] === c.id || giver.parentIds[1] === c.id)))
    );
    if (kin.length === 0) continue;
    kin.sort((a, b) => a.wealth - b.wealth || a.id - b.id);
    const recipient = kin[0];
    const gift = Math.min(
      GENEROSITY_MAX_GIFT,
      Math.floor(giver.wealth * 0.05),
      giver.wealth - GENEROSITY_GIVER_RESERVE
    );
    if (gift < 3) continue;
    giver.wealth -= gift;
    recipient.wealth += gift;
    generosityGiven += gift;
  }

  // 3) Conditional theft (original plan §2): only the desperate and the
  // not-honest. A hungry jobless man may steal food; if there is no food
  // he may lift a few coins from the richest man in the kingdom. Caught
  // thieves return everything and pay a fine to the treasury.
  const sorted = [...mutableCitizens].sort((a, b) => a.id - b.id);
  for (const thief of sorted) {
    if (ageYears(thief, totalMonths) < 15) continue;
    if (classById.get(thief.id) !== 'unemployed') continue;
    const mean = meanNeedHistory7(thief.needHistory7);
    if (mean === null || mean >= HUNGER_AVG_SCORE_THRESHOLD) continue;
    if (thief.wealth > 5) continue;
    const honesty = thief.traits?.honesty ?? 'balanced';
    // S2: the honest side of the axis (honest/upright) never steals;
    // the dishonest side scales with its step — 'sly' is the pole,
    // 'slippery' leans that way, balanced is the base desperation rate.
    if (honesty === 'honest' || honesty === 'upright') continue;
    const chance =
      honesty === 'sly'
        ? THEFT_CHANCE_DISHONEST
        : honesty === 'slippery'
          ? THEFT_CHANCE_SLIPPERY
          : THEFT_CHANCE_BALANCED;
    if (classUnitHash(thief.id, totalMonths) >= chance) continue;

    theftsAttempted += 1;
    const caught =
      classUnitHash(thief.id * 7 + 1, totalMonths * 3 + 5) < THEFT_CAUGHT_CHANCE;

    if (totalFoodOf(warehouse) >= THEFT_FOOD_UNITS) {
      const { warehouse: after, taken } = removeFoodUnits(
        warehouse,
        THEFT_FOOD_UNITS
      );
      if (caught) {
        // Everything is returned; the warehouse is made whole again.
        theftsCaught += 1;
        const fine = Math.min(thief.wealth, THEFT_FINE);
        if (fine > 0) {
          thief.wealth -= fine;
          treasuryGain += fine;
        }
        thief.opinionOfKing = Math.max(-100, thief.opinionOfKing - 5);
      } else {
        warehouse = after;
        void taken;
      }
    } else {
      // Gold theft from the richest other citizen (never from himself).
      let richest: Citizen | null = null;
      for (const c of mutableCitizens) {
        if (c.id === thief.id) continue;
        if (!richest || c.wealth > richest.wealth) richest = c;
      }
      if (!richest || richest.wealth < 10) continue;
      const amount = Math.min(5, Math.floor(richest.wealth / 4));
      if (amount <= 0) continue;
      if (caught) {
        theftsCaught += 1;
        const fine = Math.min(thief.wealth, THEFT_FINE);
        if (fine > 0) {
          thief.wealth -= fine;
          treasuryGain += fine;
        }
        thief.opinionOfKing = Math.max(-100, thief.opinionOfKing - 5);
      } else {
        richest.wealth -= amount;
        thief.wealth += amount;
      }
    }
  }
  citizens = mutableCitizens;

  // 4) Project closures — a private business that cannot staff itself
  // because its owner cannot afford his own posted wage, three months
  // running, closes. The land stays the owner's; the project does not.
  const adsByCube = new Map<number, PrivateAd[]>();
  for (const ad of privateAds) {
    const arr = adsByCube.get(ad.cubeId);
    if (arr) arr.push(ad);
    else adsByCube.set(ad.cubeId, [ad]);
  }
  const closedCubeIds = new Set<number>();
  const nextCubes = cubes.map((cube) => {
    if (cube.owner !== 'player') return cube;
    if (typeof cube.privateOwnerId !== 'number') return cube;
    if (!cube.themeId || cube.themeId === 'house') return cube;
    const ads = adsByCube.get(cube.id) ?? [];
    if (ads.length === 0) return cube;
    const owner = byId.get(cube.privateOwnerId);
    if (!owner) return cube;
    const staffed = ads.some((a) => a.filledBy !== null);
    if (staffed) {
      return cube.privateIdleMonths ? { ...cube, privateIdleMonths: 0 } : cube;
    }
    const minWage = Math.min(...ads.map((a) => Math.max(0, Math.floor(a.wage))));
    const ownerNow = mutableById.get(cube.privateOwnerId);
    // V3.115: sales settle in silver; closure judged gold alone and
    // killed owners holding real silver (same root as V3.111 payroll).
    const ownerWealth = ownerNow
      ? ownerNow.wealth + (ownerNow.wageSilver ?? 0) / 100
      : owner.wealth + (owner.wageSilver ?? 0) / 100;
    if (ownerWealth >= minWage) {
      return cube.privateIdleMonths ? { ...cube, privateIdleMonths: 0 } : cube;
    }
    const idle = (cube.privateIdleMonths ?? 0) + 1;
    if (idle < CLOSURE_IDLE_MONTHS) {
      return { ...cube, privateIdleMonths: idle };
    }
    closedCubeIds.add(cube.id);
    projectsClosed += 1;
    newFaxes.push({
      id: `closure-${totalMonths}-${cube.id}`,
      month: totalMonths,
      office: 'labor',
      textAr: `أُغلق مشروع ${owner.name} — عجز عن دفع أجور\nعماله ${CLOSURE_IDLE_MONTHS} أشهر متتالية`,
      status: 'unread',
    });
    return {
      ...cube,
      themeId: null,
      secondThemeId: null,
      progress: 0,
      secondProgress: 0,
      shortage: null,
      secondShortage: null,
      privateIntendedTheme: null,
      privateIdleMonths: 0,
      degraded: false,
    };
  });
  if (closedCubeIds.size > 0) {
    cubes = nextCubes;
    privateAds = privateAds.filter((a) => !closedCubeIds.has(a.cubeId));
    citizens = citizens.map((c) => {
      const cube = nextCubes.find(
        (x) => closedCubeIds.has(x.id) && x.privateOwnerId === c.id
      );
      if (!cube) return c;
      return addCitizenMemory(c, {
        month: totalMonths,
        kind: 'job_lost',
        cubeId: cube.id,
        amount: null,
      });
    });
  } else {
    cubes = nextCubes;
  }

  return {
    citizens,
    cubes,
    warehouse,
    privateAds,
    newFaxes,
    treasuryGain,
    theftsAttempted,
    theftsCaught,
    generosityGiven,
    projectsClosed,
  };
}
