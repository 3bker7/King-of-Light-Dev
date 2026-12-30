import { BASE_BUY_PRICES, THEMES, WAGE_BY_THEME } from './constants';
import { landDisplayNameAr } from './landName'; // owner 12:16: land named by use/owner, never land+number
import { derivedBuildCost } from './pricing';
import {
  computeBusinessSignals,
  getRequestableBusinessThemes,
  duplicateIntermediateWithoutDownstream,
  intermediateOversupplied,
  type BusinessSignal,
} from './businessSignals';
import {
  ageYears,
  createPoliceRecord,
  getTopAttribute,
  isValidLandRejectionReason,
  sumCitizenWealth,
  type LandRejectionReasonId,
} from './citizens';
import {
  formatTransferLabelAr,
  transferGold,
  transferSilverExact,
  type GoldStateSlice,
} from './goldLedger';
import { getStaffedWorkplaceSlots, scoreCitizenForTheme } from './laborOffice';
import { makeSlotKey } from './production';
import { skillLevelFor } from './skills';
import { addCitizenMemory } from './personality';
import { founderDefers, recordRoyalAct } from './royalMemory';
import { formatGoldAmountAr, purseAdd, purseValueSilver } from './silver';
import { citizensObjectCountAr, monthsCountAr, plotsCountAr, plotsObjectCountAr } from './countNounAr';
import { economicPathShares } from './pathMemory';
import { needEffectPoints } from './humanNeeds';
import { findPalaceCube, getCubePurchasePrice } from './production';
import { validateFreeSpaceForCandidate } from '../world3d/freeSpace';
import {
  createInvestmentContract,
  pickPartnerSyndicate,
  purseExactGold,
  purseGold,
  pickRichPartner,
  wageBillProtectionByCitizen,
  type PartnerContribution,
} from './investmentFinance';
import type {
  BusinessSignalKind,
  BusinessSignalSource,
  ChainState,
  KingdomPathState,
  Citizen,
  InvestmentContract,
  InvestmentFinanceKind,
  Cube,
  LandRequest,
  LastMonthStats,
  LedgerKind,
  PalaceOfPeople,
  PoliceRecord,
  PriceMap,
  PrivateAd,
  ProjectTaxStatement,
  ThemeId,
  TradedResourceKey,
  Warehouse,
} from './types';

export const LAND_DENIAL_COOLDOWN_MONTHS = 3;
/**
 * V3.108 request life (measured seed11 no-tax): at 2 months every
 * request died while the founder was still saving toward his live
 * recomputed ask (wheat founder 36->46->55 gold over m5-m7, ask
 * shrinking monthly) and the citizen syndicate was still pooling;
 * expiry reset the founder each time, the bakery never born in
 * 36 months and population collapsed 35->25. A founder saving
 * ~9 gold/month from wages needs ~5 months to close a ~40-gold
 * deficit, so a request lives 6 months — the ask is recomputed
 * live at approval (V3.77), so a longer life never approves stale
 * numbers, and invalid founder/plot requests still prune at once.
 * Measured after: bakery born m14, population stable ~30.
 */
export const LAND_REQUEST_EXPIRY_MONTHS = 6;
/**
 * Chain Step 3, element 2: one signal may father at most two requests
 * for the same theme in one month (flood limit, plan §4).
 */
export const LAND_REQUESTS_PER_THEME_PER_MONTH = 2;
/**
 * Chain Step 3, element 2: the self-contribution threshold — a
 * requester must actually pay at least this share of (land price +
 * derived build cost) AFTER his personal reserve is set aside
 * (V3.262: total wealth passing the gate while the reserve ate
 * into it let a founder pay ~54% and call it 65%). 65% since
 * V3.64 (was 50%), borrowed from the istisna' self-contribution
 * logic (25% there; higher here because this is full ownership, not
 * financing). Reachability is VERIFIED in the element-10 simulation,
 * not claimed here.
 */
export const SELF_CONTRIBUTION_SHARE = 0.65;
/**
 * V3.64 — investment-grant rhythm (measured V3.62: grant requests
 * flooded with no rhythm, draining the treasury at -61 gold/month net
 * of land sales in balanced months 25-36). At most one grant-bearing
 * request is generated per month and none while a grant request is
 * still pending the king's decision; a grant is capped at a share of
 * the treasury surplus above payroll cover, so the grant programme
 * can never eat the wage fund. Self-funded requests (grant 0) are
 * never rhythm-limited — the rhythm governs the king's money only.
 */
export const GRANT_REQUESTS_PER_MONTH = 1;
export const GRANT_SURPLUS_SHARE = 0.25;
export const GRANT_PAYROLL_COVER_MONTHS = 3;
export function grantCapGold(input: {
  treasuryGold: number;
  payrollDueGold: number;
}): number {
  const treasury = Number.isFinite(input.treasuryGold)
    ? Math.max(0, Math.floor(input.treasuryGold)) : 0;
  const payroll = Number.isFinite(input.payrollDueGold)
    ? Math.max(0, Math.floor(input.payrollDueGold)) : 0;
  const surplus = Math.max(0, treasury - GRANT_PAYROLL_COVER_MONTHS * payroll);
  return Math.floor(GRANT_SURPLUS_SHARE * surplus);
}
/** V3.61 — the ordinary citizen's earned path to a grant request:
 *  balanced ambition and no theme skill used to be a life sentence —
 *  however much he saved, the trait gate refused him. Now a citizen
 *  who really worked (this many practice months in any profession,
 *  skills.ts) AND saved his full self-contribution may ask the king
 *  for the deficit grant like anyone else. Idle wealth alone still
 *  cannot: the gate is earned by work + saving, never free, and the
 *  named-need signal, plot cap and per-theme flood limit still bind. */
export const SAVER_PRACTICE_MONTHS = 3;
export function totalPracticeMonths(citizen: Citizen): number {
  if (!citizen.skills) return 0;
  let total = 0;
  for (const months of Object.values(citizen.skills)) {
    if (typeof months === 'number' && Number.isFinite(months)) {
      total += Math.max(0, Math.floor(months));
    }
  }
  return total;
}
// Silver-price correction (2026-12-08): a citizen founder buys the
// plot at the same cube price the king pays — the old 3x multiplier
// put land+build at 125-310 gold against a 12-gold wage floor, so the
// private sector was structurally unreachable (0 businesses in every
// measurement seed) while the 50% self-contribution threshold implied
// a financing remainder that never existed. Full land + full build are
// still paid in cash by the founder; nothing is granted or minted.
export const PRIVATE_LAND_PRICE_MULTIPLIER = 0.25; // silver-scale balance: citizen project land below crown price so private founding remains reachable at silver material prices
// V3.103 measured root (seed11): 0.25 of owned cubes (private plots
// count as owned) equilibria at 3 private plots forever while pop
// grows 7->24, so seats/poverty/similarity were structurally capped.
// The guard's own rationale is only "never majority-private": 0.5
// keeps private <= crown, one plot per owner and every finance gate
// unchanged.
export const PRIVATE_LAND_MAX_SHARE = 0.5;
export const PRIVATE_BUILD_MAX_RETRIES = 3;

export interface PrivateLandLedgerItem {
  kind: LedgerKind;
  amount: number;
  labelAr: string;
}

export function getOwnedCubeCount(cubes: Cube[]): number {
  let count = 0;
  for (const c of cubes) {
    if (c.owner === 'player') count += 1;
  }
  return count;
}

export function countPrivatePlots(cubes: Cube[]): number {
  let count = 0;
  for (const c of cubes) {
    if (c.owner === 'player' && typeof c.privateOwnerId === 'number') {
      count += 1;
    }
  }
  return count;
}

// Hardening 3: Uses Math.floor and live owned-cube counts so kingdom can never drift majority-private
export function getPrivatePlotCap(cubes: Cube[]): number {
  return Math.floor(getOwnedCubeCount(cubes) * PRIVATE_LAND_MAX_SHARE);
}

/** V3.99 root fix (measured seed11): the only lawful private plot
 * was besieged in month 1 by joining village houses, so no request
 * was ever born and productive seats froze at 6. Private targets may
 * sit on neutral frontier depth <=2 from owned land (never village/
 * rocky/natural — checked by caller); free-space law, majority cap and
 * every finance gate stay exactly as they were. One eligibility
 * function for generation, pruning, approval and hydrate. */
export function isPrivateFrontierCube(cubes: Cube[], cube: Cube): boolean {
  if (cube.owner !== 'neutral' || cube.isVillage) return false;
  return cubes.some((c) => c.owner === 'player'
    && Math.max(Math.abs(c.row - cube.row), Math.abs(c.col - cube.col)) === 1); // V3.102: frontier = touching kingdom incl. corner; orthogonal-only plots all fail free-space seam in genesis, diagonal passes and hydrate now keeps corner-touching private plots
}

/** V3.148 terrain fit: rockyOnly mines (coal/iron/copper) MUST
 * sit on rocky land; every other private theme must not. The old
 * blanket `isRocky -> ineligible` made a private coal mine
 * impossible to found at all, however real the unmet need. */
export function themeFitsTerrain(cube: Cube, themeId: ThemeId): boolean {
  return THEMES[themeId]?.rockyOnly ? cube.isRocky : !cube.isRocky;
}

export function isEligiblePrivateTargetCube(
  cubes: Cube[],
  cube: Cube,
  pendingCubeIds: ReadonlySet<number>,
  palaceCubeId: number | null,
  campCubeId: number | null = null,
  embassyCubeIds?: ReadonlySet<number>,
  shareCubeIds?: ReadonlySet<number>
): boolean {
  // Silver-price correction: a founder may also request a purchasable
  // neutral plot adjacent to the kingdom. Measured root cause of the
  // zero private sector: the only empty owned cubes were corridor /
  // spacing-blocked (free-space validation failed for every theme),
  // so no request could ever be born inside the built area. A neutral
  // frontier plot that passes the same free-space law is the honest
  // place for a new private business; approval transfers it into the
  // kingdom as the founder's private plot, paid in cash.
  if (cube.owner !== 'player' && !isPrivateFrontierCube(cubes, cube)) return false;
  if (cube.privateOwnerId != null) return false;
  if (cube.collateralLoanId != null) return false;
  if (cube.themeId !== null || cube.secondThemeId !== null) return false;
  // Rocky cubes stay eligible here; themeFitsTerrain decides per
  // theme at target choice (coal mine needs rock, others refuse it).
  // V2.2 ready forest/sea is the crown's quarter-price use right,
  // never a private plot at quarter-of-quarter.
  if (cube.naturalFeature) return false;
  if (palaceCubeId !== null && cube.id === palaceCubeId) return false;
  if (campCubeId !== null && cube.id === campCubeId) return false;
  if (embassyCubeIds && embassyCubeIds.has(cube.id)) return false;
  // V3.2275: an estate-record plot is the heirs'
  // private property even while its operator seat
  // stands empty (sole minor paused, family home) —
  // never a land-sale target for another citizen.
  if (shareCubeIds && shareCubeIds.has(cube.id)) return false;
  if (pendingCubeIds.has(cube.id)) return false;
  return true;
}

/**
 * Which business a citizen intends, from his strongest attribute — the
 * wealth thresholds compare against the DERIVED build cost (B22), not
 * the anchor, so a wood-price spike really does push a man from a
 * restaurant toward a cafe. Absent prices -> the anchor cost.
 */
export function pickIntendedBusinessTheme(
  citizen: Citizen,
  availableWealth: number,
  prices?: PriceMap
): ThemeId {
  const top = getTopAttribute(citizen.attrs);
  if (top === 'social') {
    return availableWealth < derivedBuildCost('restaurant', prices) + 40 ? 'cafe' : 'restaurant';
  }
  if (top === 'intelligence') {
    return availableWealth < derivedBuildCost('hotel', prices) + 60 ? 'shop' : 'hotel';
  }
  return 'shop';
}

/** V3.725: investment land target tie-break anchors at standing
 *  shelter (V3.704 law), not raw homeCubeId — a standing-hotel
 *  tenant anchors at his hotel, a stale home id on a farm/foreign
 *  plot anchors nowhere, a degraded-house resident keeps his home
 *  while a degraded hotel roofs nobody. */
export function investmentAnchorCube(
  cubes: Cube[],
  citizen: Pick<Citizen, 'homeCubeId' | 'hotelCubeId'>
): Cube | null {
  const home = citizen.homeCubeId != null
    ? cubes.find((c) => c.id === citizen.homeCubeId) : undefined;
  if (
    home?.owner === 'player' &&
    (home.themeId === 'house' || home.secondThemeId === 'house')
  ) return home;
  const hotel = citizen.hotelCubeId != null
    ? cubes.find((c) => c.id === citizen.hotelCubeId) : undefined;
  if (
    hotel?.owner === 'player' && !hotel.degraded &&
    (hotel.themeId === 'hotel' || hotel.secondThemeId === 'hotel')
  ) return hotel;
  return null;
}

function manhattanDistance(a: Cube, b: Cube): number {
  return Math.abs(a.row - b.row) + Math.abs(a.col - b.col);
}

// Element 3.5: Process pending private construction on approved empty private plots
export function processPrivateConstruction(input: {
  cubes: Cube[];
  citizens: Citizen[];
  warehouse: Warehouse;
  prices: PriceMap;
  gold: number;
  treasurySilver?: number;
  palaceOfPeople?: PalaceOfPeople;
  now?: number;
  /** V3.111: build only these newly approved plots in a second pass. */
  onlyCubeIds?: ReadonlySet<number>;
}): {
  cubes: Cube[];
  citizens: Citizen[];
  warehouse: Warehouse;
  gold: number;
  treasurySilver: number;
  citizenWealth: number;
  palaceOfPeople: PalaceOfPeople;
  ledgerItems: PrivateLandLedgerItem[];
  importSink: number;
  builtCount: number;
  revertedCount: number;
} {
  const now = input.now ?? Date.now();
  const nextCubes = input.cubes.map((c) => ({ ...c }));
  let goldSlice: GoldStateSlice = {
    gold: Math.max(0, Math.floor(input.gold)),
    treasurySilver: input.treasurySilver ?? 0,
    citizens: input.citizens.map((c) => ({
      ...c,
      attrs: { ...c.attrs },
      parentIds: c.parentIds ? ([c.parentIds[0], c.parentIds[1]] as [number, number]) : null,
    })),
    citizenWealth: sumCitizenWealth(input.citizens),
    palaceOfPeople: {
      ...(input.palaceOfPeople ?? { gold: 0, heldEstates: 0 }),
      gold: Math.max(0, Math.floor(input.palaceOfPeople?.gold ?? 0)),
      heldEstates: Math.max(0, Math.floor(input.palaceOfPeople?.heldEstates ?? 0)),
    },
    peoplesBank: {
      gold: 0,
      portfolio: {},
      totalTrades: 0,
      lastTradeMonth: null,
      lastTradeAr: null,
    },
    ledger: [],
    day: 0,
  };
  const nextWarehouse: Warehouse = { ...input.warehouse };
  let importSink = 0;
  let builtCount = 0;
  let revertedCount = 0;
  const ledgerItems: PrivateLandLedgerItem[] = [];

  const getOwner = (id: number): Citizen | undefined =>
    goldSlice.citizens?.find((c) => c.id === id);

  for (let i = 0; i < nextCubes.length; i++) {
    const cube = nextCubes[i];
    if (cube.owner !== 'player') continue;
    if (typeof cube.privateOwnerId !== 'number') continue;
    if (cube.themeId !== null || cube.secondThemeId !== null) continue;
    if (input.onlyCubeIds && !input.onlyCubeIds.has(cube.id)) continue;

    const owner = getOwner(cube.privateOwnerId);
    if (!owner) {
      // Owner no longer exists — revert safely to crown
      cube.privateOwnerId = null;
      cube.privateIntendedTheme = null;
      cube.privateBuildRetries = 0;
      revertedCount += 1;
      continue;
    }

    const themeId: ThemeId = cube.privateIntendedTheme ?? 'shop';
    const def = THEMES[themeId];
    // Free-space law (owner, 2026-12-05): a citizen's build may not
    // kill a two-abreast corridor or pinch a doorstep either. The
    // guard runs BEFORE any gold moves: a blocked plot retries (and
    // reverts at the retry cap, like an unaffordable one) instead of
    // paying for a building that can never stand lawfully.
    if (!validateFreeSpaceForCandidate(nextCubes, cube, themeId, 0).ok) {
      const retries = (cube.privateBuildRetries ?? 0) + 1;
      if (retries >= PRIVATE_BUILD_MAX_RETRIES) {
        cube.privateOwnerId = null;
        cube.privateIntendedTheme = null;
        cube.privateBuildRetries = 0;
        revertedCount += 1;
      } else {
        cube.privateBuildRetries = retries;
      }
      continue;
    }
    // B22: the citizen's own build is charged its derived cost too —
    // the king's price and the citizen's price are one law.
    const goldCost = derivedBuildCost(themeId, input.prices);

    let warehouseCharge = 0;
    let importCharge = 0;
    const matDraws: Array<{ res: TradedResourceKey; qty: number }> = [];

    if (def.materialCosts) {
      for (const [res, needed] of Object.entries(def.materialCosts) as Array<
        [TradedResourceKey, number]
      >) {
        if (needed <= 0) continue;
        const have = Math.max(0, nextWarehouse[res] ?? 0);
        const fromWh = Math.min(have, needed);
        const missing = needed - fromWh;
        const unitPrice = input.prices[res] ?? BASE_BUY_PRICES[res] ?? 1;
        if (fromWh > 0) {
          warehouseCharge += fromWh * unitPrice;
          matDraws.push({ res, qty: fromWh });
        }
        if (missing > 0) {
          importCharge += Math.round(missing * unitPrice * 1.25 * 2) / 2; // silver
        }
      }
    }

    const totalCostSilver = goldCost * 100 + warehouseCharge + importCharge;
    // V3.502: one purse definition — wageSilver is a capped
    // fraction, never an uncapped silver fortune.
    if (purseValueSilver({ gold: owner.wealth, silver: owner.wageSilver ?? 0 }) >= totalCostSilver) {
      let nextSlice = goldSlice;
      let paidOk = true;
      if (warehouseCharge > 0) {
        const txWh = transferSilverExact(nextSlice, {
          from: 'citizens',
          to: 'treasury',
          citizenId: owner.id,
          amountSilver: warehouseCharge,
          kind: 'materials',
          labelAr: 'خامات بناء خاص',
          exact: true,
        });
        paidOk = txWh.ok;
        if (txWh.ok) nextSlice = txWh.state;
      }
      if (paidOk && goldCost > 0) {
        const txPalace = transferSilverExact(nextSlice, {
          from: 'citizens',
          to: 'palace',
          citizenId: owner.id,
          amountSilver: goldCost * 100,
          kind: 'build',
          labelAr: 'تكلفة بناء خاص واستيراد خامات',
          exact: true,
        });
        paidOk = txPalace.ok;
        if (txPalace.ok) nextSlice = txPalace.state;
      }
      if (paidOk && importCharge > 0) {
        const txImport = transferSilverExact(nextSlice, {
          from: 'citizens', to: 'palace', citizenId: owner.id,
          amountSilver: importCharge, kind: 'build',
          labelAr: 'استيراد خامات بناء خاص', exact: true,
        });
        paidOk = txImport.ok;
        if (txImport.ok) nextSlice = txImport.state;
      }

      if (paidOk) {
        goldSlice = nextSlice;
        for (const draw of matDraws) {
          nextWarehouse[draw.res] = Math.max(
            0,
            (nextWarehouse[draw.res] ?? 0) - draw.qty
          );
        }
        if (warehouseCharge > 0) {
          ledgerItems.push({
            kind: 'materials',
            amount: warehouseCharge / 100,
            labelAr: formatTransferLabelAr('citizens', 'treasury', 'خامات بناء خاص'),
          });
        }
        importSink += importCharge / 100;

        cube.themeId = themeId;
        cube.builtAt = now;
        cube.progress = 0;
        cube.shortage = null;
        cube.privateIntendedTheme = null;
        cube.privateBuildRetries = 0;
        builtCount += 1;
      }
    } else {
      const retries = (cube.privateBuildRetries ?? 0) + 1;
      if (retries >= PRIVATE_BUILD_MAX_RETRIES) {
        cube.privateOwnerId = null;
        cube.privateIntendedTheme = null;
        cube.privateBuildRetries = 0;
        revertedCount += 1;
      } else {
        cube.privateBuildRetries = retries;
      }
    }
  }

  return {
    cubes: nextCubes,
    citizens: goldSlice.citizens ?? input.citizens,
    warehouse: nextWarehouse,
    gold: goldSlice.gold,
    treasurySilver: goldSlice.treasurySilver ?? 0,
    citizenWealth: goldSlice.citizenWealth,
    palaceOfPeople: goldSlice.palaceOfPeople,
    ledgerItems,
    importSink,
    builtCount,
    revertedCount,
  };
}

// Element 3.2 & 3.3: Expire unanswered requests (LAND_REQUEST_EXPIRY_MONTHS) & generate at most 1 new request per month
/**
 * Chain Step 3, element 2: the self-contribution threshold — the
 * wealth a requester must hold to ask for a theme on a plot.
 * 50% of (land price + DERIVED build cost, B22 — never the anchor).
 */
export function selfContributionThreshold(
  landPrice: number,
  themeId: ThemeId,
  prices?: PriceMap
): number {
  // Cash law coherence (audit 2026-12-08): approval charges 100% of
  // land and construction charges 100% of build, so a 50% gate
  // admitted founders who could never finish — measured plots
  // reverted/closed with the founder drained. The gate is the full
  // cash needed plus a one-gold-per-worker opening reserve. Wages
  // themselves are paid from the business's real sales/books; the
  // gate does not pretend this reserve is a month of crew wages.
  const crew = THEMES[themeId]?.workers ?? 1;
  return Math.ceil(
    Math.max(0, Math.floor(landPrice)) +
      derivedBuildCost(themeId, prices) +
      crew * 1
  );
}

/**
 * Chain Step 3, element 2: the character test — ambition above
 * average (ambitious/driven, the top two steps of the axis) OR a
 * real practised skill in the theme's own profession. Skill is an
 * eligibility condition that cannot be bought.
 */
/** V3.55 — the intending investor's own arithmetic (owner spec):
 *  land price + project price + grant ask (his deficit, asked of the
 *  king) + extra reserve. The reserve is a full plot price for the
 *  driven, half a plot for the ambitious / skilled, raised when
 *  needed to the REAL class-score gap (classes.ts: investor enter
 *  band minus one business' score minus 3 months of the theme's real
 *  wage) so that after investing he is counted among the rich /
 *  investors instead of being drained by his own project. Project
 *  price = derived build cost + materials at live prices with the
 *  same 1.25 import factor processPrivateConstruction charges, so
 *  the reserve is not silently eaten by construction. No invented
 *  numbers: every term reads a live game price or band. */
export interface InvestmentPlan {
  landPrice: number;
  projectCost: number;
  reserveGold: number;
  /** V3.69: working capital, separate from the owner reserve. */
  workingCapitalGold: number;
  planTotal: number;
  grantAsk: number;
  selfContribution: number;
  /** V3.77 separation: productive asset (land + project). */
  assetCostGold: number;
  /** Financing asked for the asset leg only. */
  assetFinancingGold: number;
  /** Financing asked for the working-capital leg only. */
  workingCapitalFinancingGold: number;
  /** Reserve the founder holds from his OWN wealth. */
  reserveSelfGold: number;
  /** Reserve he cannot yet hold — named, never financed. */
  reserveShortfallGold: number;
  /** V3.262: his own gold that actually reaches the asset —
   *  selfContribution minus the reserve he must keep. */
  selfForAssetGold: number;
  /** V3.262: SELF_CONTRIBUTION_SHARE of the asset, in whole gold. */
  requiredSelfForAssetGold: number;
  /** V3.262: selfForAssetGold covers the required share. */
  meetsSelfContributionShare: boolean;
  /** V3.104 half-plot partner safety reserve. */
  partnerReserveGold: number;
}
export function computeInvestmentPlan(input: {
  citizen: Citizen;
  landPrice: number;
  crownPlotPrice: number;
  themeId: ThemeId;
  prices?: PriceMap;
}): InvestmentPlan {
  const landPrice = Math.max(0, Math.floor(input.landPrice));
  const def = THEMES[input.themeId];
  let materials = 0;
  if (def?.materialCosts) {
    for (const [res, needed] of Object.entries(def.materialCosts) as Array<
      [TradedResourceKey, number]
    >) {
      if (needed <= 0) continue;
      const unit = input.prices?.[res] ?? BASE_BUY_PRICES[res] ?? 1;
      materials += needed * unit * 1.25;
    }
  }
  const projectCost =
    derivedBuildCost(input.themeId, input.prices) + Math.ceil(materials / 100); // V3.102: materials are silver, projectCost is gold — adding silver as gold inflated every plan ~100x on materials and starved private founding
  const crownPlot = Math.max(0, Math.floor(input.crownPlotPrice));
  const ambition = input.citizen.traits?.ambition;
  const plotReserve =
    ambition === 'driven' ? crownPlot : Math.ceil(crownPlot / 2);
  // Owner rule: extra reserve is half to one plot price beyond
  // land+project — never the class-score gap. Coupling reserve to
  // the investor band (V3.55) made the V3.62 band calibration
  // inflate reserve to 424 gold (10.6 plots); elite status is
  // earned after investing, not manufactured by the grant.
  const crew = def?.workers ?? 1;
  const crewWageMonth = crew * (WAGE_BY_THEME[input.themeId] ?? 12);
  // V3.111: احمد's half-to-one-plot reserve stays, but it is also a
  // real operating float. Private wages fall due before the new
  // month's sales are collected, so a multi-worker founder whose
  // wage bill exceeds half a plot must actually hold one month of
  // crew wages. Measured seed11: weaver founded at 0 gold + 14
  // silver and was illiquid immediately. This raises only the
  // founder-held floor; financing still never funds the reserve.
  const reserveGold = Math.max(plotReserve, crewWageMonth);
  // V3.69 working capital (ChatGPT summary): the money the project
  // burns before its first sales — two months of crew wages at the
  // theme's real wage plus the first input stock at anchor prices.
  // It is the PROJECT's float, named separately from the owner's
  // half-to-one-plot reserve (his safety), which is unchanged.
  const workingCapitalGold = 2 * crewWageMonth + crew;
  const planTotal = landPrice + projectCost + workingCapitalGold + reserveGold;
  // V3.104: the silver wage purse is real money (candidate gate
  // already counted it); ignoring it here inflated every deficit.
  // V3.502: same capped purse settlement reads — forged silver
  // cannot inflate the founder's stake.
  const selfContribution = purseGold(input.citizen);
  // V3.77 grant separation (ChatGPT HOLD): financing funds the
  // productive asset and the working capital, NEVER the founder's
  // reserve. His wealth covers the reserve first; only what remains
  // counts toward asset + working capital, and the ask is the deficit
  // of those two legs alone. A reserve he cannot hold is a named
  // shortfall and an honest block — not a grant manufacturing his
  // safety cushion, and never automatic debt.
  const assetCostGold = landPrice + projectCost;
  const reserveSelfGold = Math.min(selfContribution, reserveGold);
  const reserveShortfallGold = reserveGold - reserveSelfGold;
  const selfForAssetAndCapital = Math.max(0, selfContribution - reserveGold);
  // V3.262: the 65% gate judges this actual asset contribution,
  // never total wealth — the reserve is his safety, not his stake.
  const requiredSelfForAssetGold = Math.ceil(
    SELF_CONTRIBUTION_SHARE * assetCostGold
  );
  const assetFinancingGold = Math.max(0, assetCostGold - selfForAssetAndCapital);
  // V3.106 staged working capital (measured seed11 no-tax): the
  // bakery ask was 87-91 of which 25 was two months of crew wages
  // demanded upfront, while the citizen syndicate pool above the
  // partner reserve reached only ~49-86 — the chain's last link
  // never born in 36 months. Wages are a monthly obligation paid
  // from real sales with the founder's own reserve as float; they
  // are not an upfront asset. Financing therefore covers the
  // asset deficit only; the working-capital need stays named in
  // the plan/advisor (workingCapitalGold) and is met month by
  // month, never minted or gifted.
  const workingCapitalFinancingGold = 0;
  return {
    landPrice,
    projectCost,
    reserveGold,
    workingCapitalGold,
    planTotal,
    grantAsk: assetFinancingGold,
    selfContribution,
    assetCostGold,
    assetFinancingGold,
    workingCapitalFinancingGold,
    reserveSelfGold,
    reserveShortfallGold,
    selfForAssetGold: selfForAssetAndCapital,
    requiredSelfForAssetGold,
    meetsSelfContributionShare:
      selfForAssetAndCapital >= requiredSelfForAssetGold,
    partnerReserveGold: Math.ceil(crownPlot / 2),
  };
}

/**
 * V3.66 — business tax only above the owner's reserve. The reserve
 * is the investment plan's own half-plot reserve, read live from the
 * project plot's crown price. A tax that drains the operating
 * reserve every month prevents the accumulation it taxes (measured
 * V3.62: citizen wealth collapsed, rich 2.3%).
 */
export function ownerReserveGold(cubes: Cube[], cube: Cube): number {
  return Math.ceil(Math.max(0, getCubePurchasePrice(cubes, cube)) / 2);
}

export function businessTaxPayable(input: {
  dueTax: number;
  ownerWealth: number;
  reserveGold: number;
  compliance: number;
}): number {
  const due = Number.isFinite(input.dueTax) ? Math.max(0, Math.floor(input.dueTax)) : 0;
  const wealth = Number.isFinite(input.ownerWealth) ? Math.max(0, Math.floor(input.ownerWealth)) : 0;
  const reserve = Number.isFinite(input.reserveGold) ? Math.max(0, Math.floor(input.reserveGold)) : 0;
  const compliance = Number.isFinite(input.compliance)
    ? Math.max(0, Math.min(1, input.compliance)) : 0;
  const compliantDue = Math.floor(due * compliance);
  return Math.min(compliantDue, Math.max(0, wealth - reserve));
}

/**
 * V3.266 — sanitize a saved per-project tax statement. Malformed
 * rows are dropped, compliance is clamped to 0..100, collected is
 * clamped to the due, and uncollected is derived (due - collected)
 * so a forged save cannot display money that never moved.
 */
export function sanitizeProjectTaxStatements(
  raw: unknown
): ProjectTaxStatement[] | undefined {
  if (!Array.isArray(raw)) return undefined;
  const num = (v: unknown): number | null =>
    typeof v === 'number' && Number.isFinite(v)
      ? Math.max(0, Math.floor(v))
      : null;
  const rows: ProjectTaxStatement[] = [];
  for (const r of raw.slice(0, 144)) {
    if (!r || typeof r !== 'object') continue;
    const row = r as Record<string, unknown>;
    const cubeId = num(row.cubeId);
    const ownerId = num(row.ownerId);
    const employees = num(row.employees);
    const dueGold = num(row.dueGold);
    const compliancePercent = num(row.compliancePercent);
    const collectedRaw = num(row.collectedGold);
    const reserveGold = num(row.reserveGold);
    if (
      cubeId === null || ownerId === null || employees === null ||
      dueGold === null || compliancePercent === null ||
      collectedRaw === null || reserveGold === null ||
      typeof row.themeId !== 'string' || !(row.themeId in THEMES)
    ) continue;
    const collectedGold = Math.min(collectedRaw, dueGold);
    // V3.306: compliant due, when present, is clamped between what
    // was collected and the full due; absent stays absent (older
    // saves declare the split unknown instead of guessing it).
    const compliantRaw = num(row.compliantDueGold);
    const compliantDueGold =
      compliantRaw === null
        ? undefined
        : Math.min(dueGold, Math.max(collectedGold, compliantRaw));
    rows.push({
      cubeId,
      themeId: row.themeId as ThemeId,
      ownerId,
      employees,
      dueGold,
      compliancePercent: Math.min(100, compliancePercent),
      ...(compliantDueGold !== undefined ? { compliantDueGold } : {}),
      collectedGold,
      uncollectedGold: dueGold - collectedGold,
      reserveGold,
    });
  }
  return rows;
}

/**
 * V3.72 — founder persona: motivations, memory, risk (ChatGPT
 * summary). Derived at read time, never stored: motivation from
 * ambition, memory from the citizen's OWN royal record (grants and
 * approvals warm him, takes and a recent denial cool him, decaying
 * with age), risk appetite from ambition, generosity and his cash
 * buffer. Candidate ranking reads skill first, then persona — two
 * equally skilled citizens are no longer separated by raw wealth
 * alone, so different peoples found different kingdoms.
 */
export interface FounderPersona {
  motivation: number;
  memory: number;
  risk: number;
  score: number;
}

const AMBITION_MOTIVATION: Record<string, number> = {
  driven: 90, ambitious: 75, balanced: 50, easygoing: 35, content: 20,
};

export function founderPersona(citizen: Citizen, currentMonth: number): FounderPersona {
  const motivation = Math.min(100, (AMBITION_MOTIVATION[citizen.traits?.ambition ?? ''] ?? 50)
    + needEffectPoints(citizen, currentMonth, 'alertness_learning')); // V3.148 tea -> alertness/readiness, capped recent purchase
  let memory = 0;
  for (const e of citizen.royalMemory ?? []) {
    const age = Math.max(0, currentMonth - e.month);
    const decay = Math.pow(0.5, age / 4);
    const weight = Math.min(24, 6 + Math.floor(Math.max(0, e.amount) / 4)) * decay;
    if (e.kind === 'grant_received' || e.kind === 'land_approved' || e.kind === 'covenant_kept' || e.kind === 'rate_eased') {
      memory += weight;
    } else if (e.kind === 'take_suffered' || e.kind === 'covenant_broken' || e.kind === 'rate_raised' || e.kind === 'inspection_suffered') {
      memory -= weight;
    }
  }
  if (typeof citizen.deniedLandMonth === 'number') {
    const age = Math.max(0, currentMonth - citizen.deniedLandMonth);
    memory -= 20 * Math.pow(0.5, age / 4);
  }
  memory = Math.max(-50, Math.min(50, Math.round(memory)));
  const wealth = Math.max(0, Math.floor(citizen.wealth));
  const buffer = wealth >= 300 ? 30 : wealth >= 150 ? 20 : wealth >= 75 ? 10 : wealth < 25 ? -10 : 0;
  const generosity = citizen.traits?.generosity;
  const guard = generosity === 'stingy' ? -12 : generosity === 'tight' ? -6
    : generosity === 'generous' ? 6 : generosity === 'giving' ? 3 : 0;
  const risk = Math.max(0, Math.min(100, Math.round(motivation * 0.6 + buffer + guard)));
  const score = Math.max(-100, Math.min(100, Math.round(motivation + memory + risk / 2 - 50)));
  return { motivation, memory, risk, score };
}

export function meetsBusinessRequesterTraits(
  citizen: Citizen,
  themeId: ThemeId
): boolean {
  const ambition = citizen.traits?.ambition;
  if (ambition === 'ambitious' || ambition === 'driven') return true;
  return skillLevelFor(citizen, themeId) > 0;
}

/** V3.61 — the advisor's always-on investment outlook. When no
 *  request is pending the king still sees the nearest real candidate:
 *  the adult closest to his self-contribution gate for the cheapest
 *  lawful project, with land/project/reserve/grant arithmetic from
 *  the same computeInvestmentPlan generation uses, his exact
 *  progress, and the named blocker (money, work practice, cooldown,
 *  land/cap, or simply awaiting a real need signal). Pure read. */
export interface InvestmentOutlookNearest {
  citizenId: number;
  name: string;
  themeId: ThemeId;
  wealth: number;
  /** V3.1611: exact purse for display (gold + wageSilver
   *  fraction); wealth/remainingGold stay whole-gold gate math. */
  wealthExactGold: number;
  gateGold: number;
  remainingGold: number;
  /** V3.1611: exact shortfall to the gate for display. */
  remainingExactGold: number;
  progressPct: number;
  landPrice: number;
  projectCost: number;
  reserveGold: number;
  workingCapitalGold: number;
  planTotal: number;
  grantAsk: number;
  practiceMonths: number;
  eligibleNow: boolean;
  blockerAr: string;
  blockerLinesAr: string[];
}

/** V3.837: nearest-candidate facts as separate short visual lines
 * (احمد law 2026-12-17: full details under 12 words). The advisor
 * used to join progress + gate + plan + financing into one line. */
export function investmentOutlookNearestLinesAr(
  nearest: InvestmentOutlookNearest
): string[] {
  return [
    `جمع ${nearest.progressPct}% من المطلوب.`,
    // V3.1611: name the exact purse/shortfall — 19 gold +
    // 99.5 silver at a 20 gate is 0.5 silver short, not 1 gold.
    `معاه ${formatGoldAmountAr(nearest.wealthExactGold)} من ${Math.ceil(nearest.gateGold)} ذهب.`,
    nearest.remainingExactGold > 0
      ? `ينقصه ${formatGoldAmountAr(nearest.remainingExactGold)}.`
      : 'بلغ المطلوب بنفسه.',
    `الأرض ${nearest.landPrice} ذهب + المشروع ${nearest.projectCost} ذهب.`,
    `مال تشغيل ${nearest.workingCapitalGold} ذهب + احتياطي ${nearest.reserveGold} ذهب.`,
    `إجمالي الخطة ${nearest.planTotal} ذهب.`,
    `يحتاج تمويل ${nearest.grantAsk} ذهب.`,
    // V3.987: the plan total above includes reserve + working
    // capital; financing never covers them (deficit only).
    'التمويل لعجز الأرض والمشروع بس.',
    'الاحتياطي ومال التشغيل مش مموّلين.',
  ];
}

export function deriveInvestmentOutlook(input: {
  cubes: Cube[];
  citizens: Citizen[];
  landRequests: LandRequest[];
  totalMonths: number;
  prices?: PriceMap;
  campCubeId?: number | null;
  embassyCubeIds?: ReadonlySet<number>;
  shareCubeIds?: ReadonlySet<number>;
  kingdomLevel?: number;
}): {
  requestCount: number;
  nearest: InvestmentOutlookNearest | null;
  privatePlots: number;
  privatePlotCap: number;
} {
  const currentMonth = Math.max(0, Math.trunc(input.totalMonths));
  const privatePlots = countPrivatePlots(input.cubes);
  const privatePlotCap = getPrivatePlotCap(input.cubes);
  const pendingCitizenIds = new Set(input.landRequests.map((r) => r.citizenId));
  const pendingCubeIds = new Set(input.landRequests.map((r) => r.cubeId));
  const ownedPlotByCitizen = new Set<number>();
  for (const cube of input.cubes) {
    if (cube.owner === 'player' && typeof cube.privateOwnerId === 'number') {
      ownedPlotByCitizen.add(cube.privateOwnerId);
    }
  }
  const palace = findPalaceCube(input.cubes);
  const eligibleCubes = input.cubes.filter((cube) =>
    isEligiblePrivateTargetCube(
      input.cubes, cube, pendingCubeIds,
      palace ? palace.id : null, input.campCubeId ?? null, input.embassyCubeIds,
      input.shareCubeIds
    )
  );
  // Cheapest lawful target per theme, once — generation's own choice
  // rule (cheapest free-space-valid plot), shared by every candidate.
  const targetByTheme = new Map<ThemeId, { cube: Cube; crownPrice: number; landPrice: number }>();
  const priceByCubeId = new Map(
    eligibleCubes.map((c) => [c.id, getCubePurchasePrice(input.cubes, c)])
  );
  const sortedEligible = [...eligibleCubes].sort(
    (a, b) => (priceByCubeId.get(a.id) ?? 0) - (priceByCubeId.get(b.id) ?? 0) || a.id - b.id
  );
  for (const theme of getRequestableBusinessThemes(input.kingdomLevel ?? 1)) {
    const cube = sortedEligible.find(
      (t) => themeFitsTerrain(t, theme) && validateFreeSpaceForCandidate(input.cubes, t, theme, 0).ok
    );
    if (!cube) continue;
    const crownPrice = getCubePurchasePrice(input.cubes, cube);
    targetByTheme.set(theme, {
      cube, crownPrice,
      landPrice: Math.ceil(PRIVATE_LAND_PRICE_MULTIPLIER * crownPrice),
    });
  }

  let nearest: InvestmentOutlookNearest | null = null;
  for (const c of input.citizens) {
    if (ageYears(c, currentMonth) < 18) continue;
    if (ownedPlotByCitizen.has(c.id) || pendingCitizenIds.has(c.id)) continue;
    const wealth = purseGold(c);
    const wealthExactGold = purseExactGold(c);
    const practiceMonths = totalPracticeMonths(c);
    for (const [theme, target] of targetByTheme) {
      const plan = computeInvestmentPlan({
        citizen: c, landPrice: target.landPrice,
        crownPlotPrice: target.crownPrice, themeId: theme, prices: input.prices,
      });
      const gateGold = plan.reserveGold + plan.requiredSelfForAssetGold;
      const remainingGold = Math.max(0, Math.ceil(gateGold - wealth));
      const remainingExactGold = Math.max(0, gateGold - wealthExactGold);
      const progressPct = gateGold > 0
        ? Math.min(100, Math.floor((wealth / gateGold) * 100))
        : 100;
      const cooldownLeft =
        typeof c.deniedLandMonth === 'number' &&
        currentMonth - c.deniedLandMonth < LAND_DENIAL_COOLDOWN_MONTHS &&
        (c.deniedLandTheme == null || c.deniedLandTheme === theme)
          ? LAND_DENIAL_COOLDOWN_MONTHS - (currentMonth - c.deniedLandMonth)
          : 0;
      const earned =
        meetsBusinessRequesterTraits(c, theme) ||
        practiceMonths >= SAVER_PRACTICE_MONTHS;
      const capFull = privatePlots >= privatePlotCap;
      const eligibleNow = remainingGold === 0 && earned && cooldownLeft === 0 && !capFull;
      const blockers: string[] = [];
      if (remainingGold > 0) {
        blockers.push(`ينقصه ${formatGoldAmountAr(remainingExactGold)} ليبلغ مساهمته الذاتية (${plan.requiredSelfForAssetGold} ذهب،\n${Math.round(SELF_CONTRIBUTION_SHARE * 100)}٪ من الأرض والمشروع بعد احتياطي ${plan.reserveGold} ذهب\nيبقى معه)`);
      }
      if (!earned) {
        blockers.push(`يحتاج ${monthsCountAr(SAVER_PRACTICE_MONTHS)} عمل حقيقي (عنده ${monthsCountAr(practiceMonths)}) أو\nمهارة في المشروع أو طموحاً عالياً`);
      }
      if (cooldownLeft > 0) blockers.push(`في فترة تهدئة بعد رفض سابق — باقٍ ${monthsCountAr(cooldownLeft)}`);
      if (capFull) blockers.push(`سقف الأراضي الخاصة ممتلئ: ${plotsCountAr(privatePlots)} من ${plotsObjectCountAr(privatePlotCap)}`);
      const candidate: InvestmentOutlookNearest = {
        citizenId: c.id, name: c.name, themeId: theme, wealth,
        wealthExactGold, gateGold, remainingGold, remainingExactGold,
        progressPct,
        landPrice: target.landPrice, projectCost: plan.projectCost,
        reserveGold: plan.reserveGold, workingCapitalGold: plan.workingCapitalGold,
        planTotal: plan.planTotal,
        grantAsk: plan.grantAsk, practiceMonths, eligibleNow,
        // V3.837: each blocker fact keeps its own short line;
        // joining with '؛ ' swallowed the breaks in the advisor.
        blockerLinesAr: blockers.length > 0
          ? blockers.flatMap((b) => b.split('\n'))
          : [
              'جاهز مالياً ومهنياً.',
              'ينتظر إشارة حاجة حقيقية.',
              'نقص أو بطالة تولّد الطلب.',
            ],
        blockerAr: (blockers.length > 0
          ? blockers.flatMap((b) => b.split('\n'))
          : [
              'جاهز مالياً ومهنياً.',
              'ينتظر إشارة حاجة حقيقية.',
              'نقص أو بطالة تولّد الطلب.',
            ]).join('\n'),
      };
      if (
        !nearest ||
        candidate.progressPct > nearest.progressPct ||
        (candidate.progressPct === nearest.progressPct &&
          (candidate.remainingGold < nearest.remainingGold ||
            (candidate.remainingGold === nearest.remainingGold &&
              candidate.wealth > nearest.wealth)))
      ) {
        nearest = candidate;
      }
    }
  }
  return {
    requestCount: input.landRequests.length,
    nearest, privatePlots, privatePlotCap,
  };
}

export function runMonthlyLandRequests(input: {
  cubes: Cube[];
  citizens: Citizen[];
  landRequests: LandRequest[];
  totalMonths: number;
  population: number;
  campCubeId?: number | null;
  embassyCubeIds?: ReadonlySet<number>;
  shareCubeIds?: ReadonlySet<number>;
  /** B22: live bourse prices for the derived build cost. */
  prices?: PriceMap;
  /** Chain Step 3, element 2: the signal engine's inputs (all optional
   * for direct callers; the monthly processor always passes them). */
  chains?: ChainState;
  warehouse?: Warehouse;
  lastMonthStats?: LastMonthStats;
  staffedSlots?: ReadonlySet<string>;
  /** Politics substrate (note §1): when on, a candidate whose own
   * royal memory leaves his perceived security below his personal
   * threshold defers — he keeps his liquidity this month instead of
   * committing capital. His ambition is not deleted: a later, better
   * record (or time's decay) re-opens the gate. Absent/false = the
   * legacy funnel, exactly. */
  politicsEnabled?: boolean;
  /** Path-memory founder capital threshold multiplier (bounded). */
  founderThresholdMultiplier?: number;
  /** V3.64 grant rhythm: live treasury + payroll due size the grant
   *  cap. Absent (direct callers) = uncapped legacy generation, but
   *  the one-per-month rhythm still binds. */
  treasuryGold?: number;
  payrollDueGold?: number;
  /** V3.111 standing owners' wage-bill protection. */
  privateAds?: readonly PrivateAd[];
  /** V3.118 path shares order equal-need founding signals. */
  kingdomPath?: KingdomPathState;
  kingdomLevel?: number;
}): {
  landRequests: LandRequest[];
  generated: LandRequest[];
  expiredCount: number;
} {
  const currentMonth = Math.max(0, Math.trunc(input.totalMonths));
  const campCubeId = input.campCubeId ?? null;
  const embassyCubeIds = input.embassyCubeIds;
  const palace = findPalaceCube(input.cubes);
  const palaceCubeId = palace ? palace.id : null;

  const citizenById = new Map<number, Citizen>();
  for (const c of input.citizens) {
    citizenById.set(c.id, c);
  }

  const ownedPlotByCitizen = new Set<number>();
  for (const cube of input.cubes) {
    if (cube.owner === 'player' && typeof cube.privateOwnerId === 'number') {
      ownedPlotByCitizen.add(cube.privateOwnerId);
    }
  }

  // 1. Prune expired (>= LAND_REQUEST_EXPIRY_MONTHS old) or invalidated requests
  const kept: LandRequest[] = [];
  const pendingCubeIds = new Set<number>();
  const pendingCitizenIds = new Set<number>();
  let expiredCount = 0;

  for (const req of input.landRequests) {
    const ageMonths = currentMonth - req.month;
    if (ageMonths >= LAND_REQUEST_EXPIRY_MONTHS) {
      expiredCount += 1;
      continue;
    }
    const cit = citizenById.get(req.citizenId);
    const cube = input.cubes[req.cubeId];
    if (
      intermediateOversupplied(input.cubes, req.businessThemeId) ||
      duplicateIntermediateWithoutDownstream(input.cubes, req.businessThemeId) ||
      !cit ||
      ownedPlotByCitizen.has(cit.id) ||
      !cube ||
      (cube.owner !== 'player' && !isPrivateFrontierCube(input.cubes, cube)) ||
      cube.privateOwnerId != null ||
      cube.themeId !== null ||
      cube.secondThemeId !== null ||
      !themeFitsTerrain(cube, req.businessThemeId) ||
      (palaceCubeId !== null && cube.id === palaceCubeId) ||
      (campCubeId !== null && cube.id === campCubeId) ||
      (embassyCubeIds && embassyCubeIds.has(cube.id)) ||
      (input.shareCubeIds && input.shareCubeIds.has(cube.id)) ||
      pendingCubeIds.has(cube.id) ||
      pendingCitizenIds.has(cit.id)
    ) {
      expiredCount += 1;
      continue;
    }
    kept.push(req);
    pendingCubeIds.add(cube.id);
    pendingCitizenIds.add(cit.id);
  }

  // 2. Cap check: privatePlots < floor(ownedCubes * 0.25)
  const privatePlots = countPrivatePlots(input.cubes);
  const cap = getPrivatePlotCap(input.cubes);
  if (privatePlots >= cap) {
    return { landRequests: kept, generated: [], expiredCount };
  }

  // Collect all currently eligible target cubes
  const eligibleCubes = input.cubes.filter((cube) =>
    isEligiblePrivateTargetCube(
      input.cubes,
      cube,
      pendingCubeIds,
      palaceCubeId,
      campCubeId,
      embassyCubeIds,
      input.shareCubeIds
    )
  );
  if (eligibleCubes.length === 0) {
    return { landRequests: kept, generated: [], expiredCount };
  }
  // V3.148 cert speed (exact-preserving): target choice used to
  // re-sort every eligible cube and re-run free-space validation
  // for EVERY citizen x signal. Prices and per-theme valid targets
  // are layout-static inside this call, so compute them once; the
  // choice rule is unchanged (cheapest price tier first, then
  // nearest home, then id) — same target, no repeated work.
  const priceByCubeId = new Map(eligibleCubes.map((c) => [c.id, getCubePurchasePrice(input.cubes, c)]));
  const validTargetsByTheme = new Map<ThemeId, Cube[]>();
  // V3.157 seat integration (measured seed11): generation named
  // several founders a month, but target choice read a static
  // eligible list — every signal could pick the same cheapest cube
  // (or a neighbour the free-space law would refuse once the first
  // build stood), so approvals lapsed silently and exactly one
  // project founded a month beside jobless adults. A target is now
  // reserved the moment a request names it: later signals in the
  // same month choose a different lawful plot, with the reserved
  // buildings counted in the free-space validation. Signals,
  // founder capital, grant rhythm and the plot cap still bind.
  const reservedPlots: Array<{ cubeId: number; themeId: ThemeId }> =
    kept.map((r) => ({ cubeId: r.cubeId, themeId: r.businessThemeId }));
  let reservedCubesCache: { count: number; cubes: Cube[] } | null = null;
  const lawfulTargetsCache = new Map<string, boolean>();
  const cubesWithReserved = (): Cube[] => {
    if (reservedCubesCache && reservedCubesCache.count === reservedPlots.length) {
      return reservedCubesCache.cubes;
    }
    const byId = new Map(reservedPlots.map((r) => [r.cubeId, r.themeId]));
    const cubes = input.cubes.map((c) => {
      const themeId = byId.get(c.id);
      return themeId && c.themeId === null && c.secondThemeId === null
        ? { ...c, owner: 'player' as const, themeId }
        : c;
    });
    reservedCubesCache = { count: reservedPlots.length, cubes };
    return cubes;
  };
  const targetFor = (theme: ThemeId, refCube: Cube | null): Cube | undefined => {
    let valid = validTargetsByTheme.get(theme);
    if (!valid) {
      valid = eligibleCubes
        .filter((t) => themeFitsTerrain(t, theme) && validateFreeSpaceForCandidate(input.cubes, t, theme, 0).ok)
        .sort((a, b) => (priceByCubeId.get(a.id) ?? 0) - (priceByCubeId.get(b.id) ?? 0) || a.id - b.id);
      validTargetsByTheme.set(theme, valid);
    }
    // Lazy lawful choice (cert speed, exact same result): valid is
    // price-sorted, so the first lawful cube fixes the cheapest
    // lawful tier; only that tier needs validating for the
    // nearest-home tie-break. Validation verdicts are cached per
    // reservation count — reservations change only when a request
    // is generated.
    const reserved = cubesWithReserved();
    const lawfulOf = (t: Cube): boolean => {
      if (pendingCubeIds.has(t.id)) return false;
      const key = `${theme}:${reservedPlots.length}:${t.id}`;
      let v = lawfulTargetsCache.get(key);
      if (v === undefined) {
        v = validateFreeSpaceForCandidate(reserved, t, theme, 0).ok;
        lawfulTargetsCache.set(key, v);
      }
      return v;
    };
    let best: Cube | undefined;
    let cheapest = Number.POSITIVE_INFINITY;
    for (const t of valid) {
      const price = priceByCubeId.get(t.id) ?? 0;
      if (price > cheapest) break;
      if (!lawfulOf(t)) continue;
      if (!best) { best = t; cheapest = price; continue; }
      if (!refCube) break;
      const d = manhattanDistance(t, refCube);
      const bd = manhattanDistance(best, refCube);
      if (d < bd || (d === bd && t.id < best.id)) best = t;
    }
    return best;
  };

  // 3. Chain Step 3, element 2: signals first — a request is born
  // from a named real shortage, never from a generic motive. With no
  // signal there is no request, however rich or clever a citizen is.
  const signals: BusinessSignal[] =
    input.chains && input.warehouse && input.lastMonthStats && input.staffedSlots
      ? computeBusinessSignals({
          cubes: input.cubes,
          chains: input.chains,
          warehouse: input.warehouse,
          citizens: input.citizens,
          totalMonths: currentMonth,
          lastMonthStats: input.lastMonthStats,
          staffedSlots: input.staffedSlots,
          // Chain-plan element 4 (flax): the weaver's stall names the
          // cheaper fiber's farm by live bourse price.
          prices: input.prices,
          pathShares: input.kingdomPath ? economicPathShares(input.kingdomPath) : undefined,
          kingdomLevel: input.kingdomLevel ?? 1,
        })
      : [];
  if (signals.length === 0) {
    return { landRequests: kept, generated: [], expiredCount };
  }

  const generated: LandRequest[] = [];
  // V3.64: one grant decision at a time — a pending grant request
  // holds the month's slot until the king answers it.
  let grantSlotUsed = kept.some((r) => (r.grantAsk ?? 0) > 0)
    ? GRANT_REQUESTS_PER_MONTH : 0;
  const grantCap = input.treasuryGold === undefined
    ? Number.POSITIVE_INFINITY
    : grantCapGold({
        treasuryGold: input.treasuryGold,
        payrollDueGold: input.payrollDueGold ?? 0,
      });
  const themeMonthCount = new Map<ThemeId, number>();
  for (const r of kept) {
    if (r.month === currentMonth) {
      themeMonthCount.set(
        r.businessThemeId,
        (themeMonthCount.get(r.businessThemeId) ?? 0) + 1
      );
    }
  }

  for (const signal of signals) {
    // The plot cap binds the batch too: generating past it only
    // manufactures requests whose approval must lapse.
    if (privatePlots + generated.length >= cap) break;
    const theme = signal.themeId;
    if ((themeMonthCount.get(theme) ?? 0) >= LAND_REQUESTS_PER_THEME_PER_MONTH) {
      continue;
    }

    interface Candidate {
      citizen: Citizen;
      targetCube: Cube;
      price: number;
      skill: number;
      plan: InvestmentPlan;
    }
    const candidates: Candidate[] = [];
    for (const c of input.citizens) {
      if (ageYears(c, currentMonth) < 18) continue;
      if (ownedPlotByCitizen.has(c.id)) continue;
      if (pendingCitizenIds.has(c.id)) continue;
      // The denial cooldown is per-THEME (element 2): a refusal for a
      // mill does not silence the same citizen's bakery request. A
      // theme-less denial (pre-element-2 saves) still silences all.
      if (
        typeof c.deniedLandMonth === 'number' &&
        currentMonth - c.deniedLandMonth < LAND_DENIAL_COOLDOWN_MONTHS &&
        (c.deniedLandTheme == null || c.deniedLandTheme === theme)
      ) {
        continue;
      }
      // No full-crew exclusion (silver-price correction, audit
      // 2026-12-08): the only citizens who can save the self-
      // contribution are employed, and employed savers sit in full
      // crown crews — excluding them made wealth accumulation and
      // eligibility mutually exclusive, so no business was ever
      // founded. Labor matching refills any seat a founder leaves.
      // Work signal (silver-price correction): the founder need not
      // himself be jobless — requiring a jobless founder who also
      // holds 50% self-contribution was a contradiction (the jobless
      // are exactly those without savings), so no business was ever
      // founded to employ the waiting adults. An employed founder
      // outside a full crown crew creates the jobs; the full-crew
      // exclusion above still protects crown production, and private
      // employees may found their own business too.
      // V3.61: trait/skill is one path; the ordinary worker-saver
      // path is judged below once his real plan + saved gate are
      // known (practice months + full self-contribution).
      // §1 security gate: through the candidate's OWN memory only —
      // no kingdom-level field is consulted, and a citizen with no
      // royal history is never gated (royalMemory.founderDefers).
      if (input.politicsEnabled === true && founderDefers(c, currentMonth)) {
        continue;
      }

      // Target cube = cheapest free-space-valid eligible cube (the
      // founder's cash is the binding constraint; nearest-home could
      // price him out of a plot he could afford nearer the palace),
      // ties broken by distance to his home.
      const refCube = investmentAnchorCube(input.cubes, c) ?? palace;
      const targetCube = targetFor(theme, refCube);
      if (!targetCube) continue;

      const crownPlotPrice = priceByCubeId.get(targetCube.id) ?? getCubePurchasePrice(input.cubes, targetCube);
      const price = Math.ceil(PRIVATE_LAND_PRICE_MULTIPLIER * crownPlotPrice);
      // V3.55: the intending investor computes his whole plan —
      // land + project + reserve — and asks the king only for his
      // deficit (grantAsk). He must still self-fund at least
      // SELF_CONTRIBUTION_SHARE of land+project actually paid after
      // his reserve (V3.262): the grant tops up a real stake, it
      // never replaces it. A citizen who can fund the whole plan
      // asks grant 0 exactly as before.
      const plan = computeInvestmentPlan({
        citizen: c,
        landPrice: price,
        crownPlotPrice,
        themeId: theme,
        prices: input.prices,
      });
      if (plan.selfForAssetGold < plan.requiredSelfForAssetGold * Math.max(0.7, Math.min(1.6, input.founderThresholdMultiplier ?? 1))) {
        continue;
      }
      // V3.61 earned gate: ambitious/driven or theme-skilled as
      // before, OR an ordinary citizen who worked >=
      // SAVER_PRACTICE_MONTHS real months and saved the gate above.
      if (
        !meetsBusinessRequesterTraits(c, theme) &&
        totalPracticeMonths(c) < SAVER_PRACTICE_MONTHS
      ) {
        continue;
      }

      candidates.push({
        citizen: c,
        targetCube,
        price,
        skill: skillLevelFor(c, theme),
        plan,
      });
    }

    if (candidates.length === 0) continue;

    // The skilled unemployed outranks the rich unskilled: skill first,
    // then founder persona (V3.72 motivation/memory/risk), then
    // wealth, then id (deterministic).
    candidates.sort((a, b) => {
      if (b.skill !== a.skill) return b.skill - a.skill;
      const pa = founderPersona(a.citizen, currentMonth).score;
      const pb = founderPersona(b.citizen, currentMonth).score;
      if (pb !== pa) return pb - pa;
      if (b.citizen.wealth !== a.citizen.wealth) {
        return b.citizen.wealth - a.citizen.wealth;
      }
      return a.citizen.id - b.citizen.id;
    });

    // V3.95 citizen decision: proceed inside the treasury grant
    // cap/slot, OR partner — a rich citizen covering the deficit
    // (treasury pays zero) is not blocked by the grant cap. Wait /
    // smaller / decline stay silent this month (advisor outlook
    // names the nearest candidate's exact blocker).
    // V3.137: a partner-financed request (treasury pays zero) must
    // not consume the treasury grant rhythm — it only bypasses the
    // slot when the slot/cap actually blocks it; when the treasury
    // path is open the request still counts against the rhythm.
    let bestPartnerFinanced = false;
    const best = candidates.find((cand) => {
      if (cand.plan.reserveShortfallGold > 0) return false;
      if (cand.plan.grantAsk <= 0) { bestPartnerFinanced = false; return true; }
      if (grantSlotUsed < GRANT_REQUESTS_PER_MONTH && cand.plan.grantAsk <= grantCap) {
        bestPartnerFinanced = false;
        return true;
      }
      const partner = pickPartnerSyndicate({
        citizens: input.citizens,
        founderId: cand.citizen.id,
        amountGold: cand.plan.grantAsk,
        reserveGold: cand.plan.partnerReserveGold,
        protectedByCitizen: wageBillProtectionByCitizen(input.privateAds),
      }) !== null;
      bestPartnerFinanced = partner;
      return partner;
    });
    if (!best) continue;
    const newReq: LandRequest = {
      // Deterministic id (V3.93): a module counter leaked across
      // kingdoms/reruns and broke absence determinism once the
      // chronological equation started generating requests.
      id: `lreq-${currentMonth}-${best.citizen.id}-${best.targetCube.id}-${theme}`,
      citizenId: best.citizen.id,
      cubeId: best.targetCube.id,
      price: best.price,
      month: currentMonth,
      businessThemeId: theme,
      signal: signal.kind,
      source: signal.source,
      reasonAr: signal.reasonAr,
      selfContribution: best.plan.selfContribution,
      totalCost: best.price + best.plan.projectCost,
      crewNeeded: THEMES[theme]?.workers ?? 1,
      grantAsk: best.plan.grantAsk,
      assetFinancingGold: best.plan.assetFinancingGold,
      workingCapitalFinancingGold: best.plan.workingCapitalFinancingGold,
      reserveGold: best.plan.reserveGold,
      partnerReserveGold: best.plan.partnerReserveGold,
      workingCapitalGold: best.plan.workingCapitalGold,
      projectCost: best.plan.projectCost,
      planTotal: best.plan.planTotal,
    };
    generated.push(newReq);
    reservedPlots.push({ cubeId: best.targetCube.id, themeId: theme });
    if (newReq.grantAsk && newReq.grantAsk > 0 && !bestPartnerFinanced) grantSlotUsed += 1;
    pendingCitizenIds.add(best.citizen.id);
    pendingCubeIds.add(best.targetCube.id);
    themeMonthCount.set(theme, (themeMonthCount.get(theme) ?? 0) + 1);
  }

  return {
    landRequests: [...kept, ...generated],
    generated,
    expiredCount,
  };
}

// Element 3.4: Resolve pending land request (Approve or Reject)
// Hardening 3: consumes request atomically, uses stored request.price, re-validates all invariants
export function resolveLandRequest(input: {
  cubes: Cube[];
  citizens: Citizen[];
  landRequests: LandRequest[];
  policeRecords: PoliceRecord[];
  gold: number;
  totalMonths: number;
  requestId: string;
  approve: boolean;
  /** Politics substrate: record the approval as a royal act in the
   * buyer's memory. Absent/false = legacy behavior, exactly. */
  politicsEnabled?: boolean;
  campCubeId?: number | null;
  /**
   * Chain Step 3, element 2: the king's ready-made rejection reason.
   * Recorded on the citizen and drives the per-theme cooldown. When
   * absent (or forged) it defaults to 'not_needed' — a rejection is
   * never recorded reason-less. The reason picker itself is the
   * element-9 UI pass; until then the default is recorded honestly.
   */
  rejectReason?: string;
  /** V3.75: how the founder's deficit is financed. Absent = qard
   *  hasan from the treasury (repayable principal, never free money).
   *  rich_musharaka advances a rich citizen's own liquidity. */
  financeKind?: InvestmentFinanceKind;
  partnerCitizenId?: number | null;
  /** V3.77: live prices + payroll for the approval recompute. */
  prices?: PriceMap;
  payrollDueGold?: number;
  /** V3.111 standing owners' wage-bill protection. */
  privateAds?: readonly PrivateAd[];
  shareCubeIds?: ReadonlySet<number>;
}): {
  cubes: Cube[];
  citizens: Citizen[];
  landRequests: LandRequest[];
  policeRecords: PoliceRecord[];
  gold: number;
  citizenWealth: number;
  resolved: boolean;
  approved: boolean;
  ledgerItem: PrivateLandLedgerItem | null;
  /** V3.55: every ledger line this resolution moves (grant + sale). */
  ledgerItems: PrivateLandLedgerItem[];
  /** V3.55: set when approval is honestly blocked (treasury cannot
   *  cover the grant ask) — the request stays pending. */
  blockedReasonAr: string | null;
  grantPaid: number;
  /** V3.75: the financing contract created on approval (null when
   *  self-funded or not approved). */
  contract: InvestmentContract | null;
} {
  const reqIndex = input.landRequests.findIndex((r) => r.id === input.requestId);
  if (reqIndex === -1) {
    return {
      cubes: input.cubes,
      citizens: input.citizens,
      landRequests: input.landRequests,
      policeRecords: input.policeRecords,
      gold: input.gold,
      citizenWealth: sumCitizenWealth(input.citizens),
      resolved: false,
      approved: false,
      ledgerItem: null,
      ledgerItems: [],
      blockedReasonAr: null,
      grantPaid: 0,
      contract: null,
    };
  }

  const req = input.landRequests[reqIndex];
  // V3.2275: approval can never sell an estate-record
  // plot to another citizen — the heirs' shares stand
  // on it while its operator seat is empty. The
  // request stays pending and is pruned monthly.
  if (input.approve && input.shareCubeIds?.has(req.cubeId)) {
    return {
      cubes: input.cubes,
      citizens: input.citizens,
      landRequests: input.landRequests,
      policeRecords: input.policeRecords,
      gold: input.gold,
      citizenWealth: sumCitizenWealth(input.citizens),
      resolved: false,
      approved: false,
      ledgerItem: null,
      ledgerItems: [],
      blockedReasonAr:
        'الأرض دي تركة ورثة بأنصبة قائمة\n— ما تتباعش لمواطن تاني. الطلب باقٍ',
      grantPaid: 0,
      contract: null,
    };
  }
  const remainingRequests = input.landRequests.filter((r) => r.id !== req.id);
  const currentMonth = Math.max(0, Math.trunc(input.totalMonths));

  if (!input.approve) {
    // Chain Step 3, element 2: a rejection is recorded with its theme
    // and reason — the cooldown that follows applies only to later
    // requests for the SAME theme.
    const reason: LandRejectionReasonId = isValidLandRejectionReason(
      input.rejectReason
    )
      ? input.rejectReason
      : 'not_needed';
    const nextCitizens = input.citizens.map((c) =>
      c.id === req.citizenId
        ? addCitizenMemory(
            {
              ...c,
              deniedLandMonth: currentMonth,
              deniedLandTheme: req.businessThemeId,
              deniedLandReason: reason,
            },
            {
              month: currentMonth,
              kind: 'land_denied',
              cubeId: req.cubeId,
              amount: null,
            }
          )
        : c
    );
    return {
      cubes: input.cubes,
      citizens: nextCitizens,
      landRequests: remainingRequests,
      policeRecords: input.policeRecords,
      gold: input.gold,
      citizenWealth: sumCitizenWealth(nextCitizens),
      resolved: true,
      approved: false,
      ledgerItem: null,
      ledgerItems: [],
      blockedReasonAr: null,
      grantPaid: 0,
      contract: null,
    };
  }

  // Re-validate before approval (Hardening 3)
  const citizen = input.citizens.find((c) => c.id === req.citizenId);
  const cube = input.cubes[req.cubeId];
  const palace = findPalaceCube(input.cubes);
  const alreadyOwnsPlot = input.cubes.some(
    (c) => c.owner === 'player' && c.privateOwnerId === req.citizenId
  );
  const capReached =
    countPrivatePlots(input.cubes) >= getPrivatePlotCap(input.cubes);

  // V3.77 approval recompute (ChatGPT HOLD): the stored ask is stale
  // the moment wealth or prices move. Recompute the whole plan from
  // live state — founder wealth, live crown plot price, live prices —
  // and re-apply every gate: reserve held from his own money, 65%
  // self share of land+project, and the wage-cover cap. Any failure
  // blocks honestly with the request pending; no automatic debt.
  const livePlan = citizen && cube
    ? computeInvestmentPlan({
        citizen,
        landPrice: req.price,
        crownPlotPrice: getCubePurchasePrice(input.cubes, cube),
        themeId: req.businessThemeId,
        prices: input.prices,
      })
    : null;
  const grantAsk = livePlan ? livePlan.grantAsk : Math.max(0, Math.floor(req.grantAsk ?? 0));
  const blocked = (reasonAr: string) => ({
    cubes: input.cubes,
    citizens: input.citizens,
    landRequests: input.landRequests,
    policeRecords: input.policeRecords,
    gold: input.gold,
    citizenWealth: sumCitizenWealth(input.citizens),
    resolved: false,
    approved: false,
    ledgerItem: null,
    ledgerItems: [],
    blockedReasonAr: reasonAr,
    grantPaid: 0,
    contract: null,
  });
  if (livePlan && livePlan.reserveShortfallGold > 0) {
    return blocked(
      `احتياطي المؤسس (${livePlan.reserveGold} ذهب) يجب أن يكون من ماله\n— ينقصه ${livePlan.reserveShortfallGold} ذهب، والتمويل لا يموّل الاحتياطي أبداً.\nالطلب باقٍ حتى يدّخره`
    );
  }
  if (livePlan && citizen && !livePlan.meetsSelfContributionShare) {
    return blocked(
      `مساهمة المؤسس الفعلية في الأرض والمشروع بعد احتياطيه (${livePlan.selfForAssetGold}\nذهب) أقل من 65٪ (${livePlan.requiredSelfForAssetGold} ذهب) — ينقصه ${livePlan.requiredSelfForAssetGold - livePlan.selfForAssetGold}\nذهب، والطلب باقٍ حتى يدّخر حصته`
    );
  }
  // V3.105: wage-cover cap guards TREASURY money only. Partner
  // musharaka pays treasury zero (measured bakery ask 87-91 blocked
  // by cap though syndicate covered it) — cap must not block it.
  const financeKindEarly: InvestmentFinanceKind =
    grantAsk > 0 ? input.financeKind ?? 'qard_hasan' : 'qard_hasan';
  if (grantAsk > 0 && financeKindEarly !== 'rich_musharaka' && input.payrollDueGold !== undefined) {
    const cap = grantCapGold({
      treasuryGold: input.gold,
      payrollDueGold: input.payrollDueGold,
    });
    if (grantAsk > cap) {
      return blocked(
        `التمويل المطلوب الآن (${grantAsk} ذهب) يتجاوز سقف فائض الخزينة\nفوق تغطية الرواتب (${cap} ذهب) — الطلب باقٍ،\nلا يُمسّ صندوق الأجور`
      );
    }
  }
  // V3.75: the deficit is financed, never gifted. Default qard hasan;
  // a rich partner advances his own liquidity instead of the treasury.
  const financeKind: InvestmentFinanceKind = financeKindEarly;
  const explicitPartner =
    financeKind === 'rich_musharaka' && grantAsk > 0 && input.partnerCitizenId != null
      ? input.citizens.find((c) => c.id === input.partnerCitizenId) ?? null
      : null;
  const syndicate: PartnerContribution[] | null =
    financeKind === 'rich_musharaka' && grantAsk > 0 && !explicitPartner
      ? pickPartnerSyndicate({
          citizens: input.citizens,
          founderId: req.citizenId,
          amountGold: grantAsk,
          reserveGold: livePlan?.partnerReserveGold ?? req.partnerReserveGold ?? Math.ceil((req.reserveGold ?? 0) / 2),
          protectedByCitizen: wageBillProtectionByCitizen(input.privateAds),
        })
      : null;
  const partner =
    explicitPartner ??
    (syndicate
      ? input.citizens.find((c) => c.id === syndicate[0].citizenId) ?? null
      : null);
  if (
    financeKind === 'rich_musharaka' && grantAsk > 0 &&
    (!partner || partner.id === req.citizenId ||
      (explicitPartner !== null &&
        // V3.346: same whole-purse liquidity the view/pick judged
        // (purseGold, V3.131) and the deduction spends — judging the
        // named partner by gold wealth alone displayed him eligible
        // then blocked approval when his money sat in wage silver.
        purseGold(partner) <
          grantAsk +
            Math.max(
              livePlan?.partnerReserveGold ?? req.partnerReserveGold ?? Math.ceil((req.reserveGold ?? 0) / 2),
              wageBillProtectionByCitizen(input.privateAds).get(partner.id) ?? 0
            )))
  ) {
    return {
      cubes: input.cubes,
      citizens: input.citizens,
      landRequests: input.landRequests,
      policeRecords: input.policeRecords,
      gold: input.gold,
      citizenWealth: sumCitizenWealth(input.citizens),
      resolved: false,
      approved: false,
      ledgerItem: null,
      ledgerItems: [],
      blockedReasonAr: 'لا مواطن غني سيولته تكفي شراكة هذا المشروع فوق\nاحتياطيه — الطلب باقٍ، جرّب صيغة أخرى',
      grantPaid: 0,
      contract: null,
    };
  }
  if (grantAsk > 0 && financeKind !== 'rich_musharaka' && Math.floor(input.gold) < grantAsk) {
    return {
      cubes: input.cubes,
      citizens: input.citizens,
      landRequests: input.landRequests,
      policeRecords: input.policeRecords,
      gold: input.gold,
      citizenWealth: sumCitizenWealth(input.citizens),
      resolved: false,
      approved: false,
      ledgerItem: null,
      ledgerItems: [],
      blockedReasonAr: `الخزينة لا تكفي تمويل الاستثمار المطلوب (${grantAsk} ذهب) —\nالطلب باقٍ حتى تتوفر أو اختر شريكاً غنياً`,
      grantPaid: 0,
      contract: null,
    };
  }

  const isValid =
    Boolean(citizen) &&
    purseGold(citizen!) + grantAsk >= req.price &&
    !alreadyOwnsPlot &&
    Boolean(cube) &&
    (cube.owner === 'player' || isPrivateFrontierCube(input.cubes, cube)) &&
    cube.privateOwnerId == null &&
    cube.collateralLoanId == null &&
    cube.themeId === null &&
    cube.secondThemeId === null &&
    themeFitsTerrain(cube, req.businessThemeId) &&
    (!palace || cube.id !== palace.id) &&
    (input.campCubeId == null || cube.id !== input.campCubeId) &&
    !capReached &&
    // Free-space law (owner, 2026-12-05): re-validated at approval,
    // like the R13 spacing rule — the king may have built next door
    // since the request was filed. A lapse here is silent, exactly
    // like every other Hardening-3 invalidation above.
    validateFreeSpaceForCandidate(input.cubes, cube, req.businessThemeId, 0).ok;

  if (!isValid || !citizen || !cube) {
    // Request lapses silently
    return {
      cubes: input.cubes,
      citizens: input.citizens,
      landRequests: remainingRequests,
      policeRecords: input.policeRecords,
      gold: input.gold,
      citizenWealth: sumCitizenWealth(input.citizens),
      resolved: true,
      approved: false,
      ledgerItem: null,
      ledgerItems: [],
      blockedReasonAr: null,
      grantPaid: 0,
      contract: null,
    };
  }

  const slice: GoldStateSlice = {
    gold: Math.max(0, Math.floor(input.gold)),
    citizens: input.citizens,
    citizenWealth: sumCitizenWealth(input.citizens),
    palaceOfPeople: { gold: 0, heldEstates: 0 },
    peoplesBank: {
      gold: 0,
      portfolio: {},
      totalTrades: 0,
      lastTradeMonth: null,
      lastTradeAr: null,
    },
    ledger: [],
    day: 0,
  };
  // V3.75: financing first (treasury or rich partner -> founder,
  // real gold, no minting), then the land sale on the topped-up slice.
  const financeLabelAr =
    financeKind === 'musharaka'
      ? `شراكة الخزينة في مشروع المواطن ${citizen.name}`
      : financeKind === 'istisna'
        ? `استصناع مشروع المواطن ${citizen.name}`
        : financeKind === 'rich_musharaka'
          ? syndicate && syndicate.length > 1
            ? `شراكة ${citizensObjectCountAr(syndicate.length)} في مشروع ${citizen.name}`
            : `شراكة المواطن الغني ${partner?.name ?? ''} في مشروع ${citizen.name}`
          : `قرض حسن استثماري للمواطن ${citizen.name} (يُسدد أصله فقط)`;
  let grantSlice = slice;
  let grantMoved = 0;
  if (grantAsk > 0 && financeKind === 'rich_musharaka' && partner) {
    // Partners' own liquidity moves to the founder (V3.104 syndicate:
    // each pays exactly his recorded contribution); the treasury is
    // untouched and citizen wealth in total is conserved.
    const contributions: PartnerContribution[] =
      syndicate ?? [{ citizenId: partner.id, amountGold: grantAsk }];
    const byId = new Map(contributions.map((p) => [p.citizenId, p.amountGold]));
    grantSlice = {
      ...slice,
      citizens: input.citizens.map((c) => {
        const give = byId.get(c.id) ?? 0;
        if (give > 0) {
          // V3.131: deduct from the whole purse (gold+silver) that
          // eligibility judged — never drive gold wealth negative
          // while silver sits untouched, never mint the difference.
          const after = purseAdd(
            { gold: Math.floor(c.wealth), silver: c.wageSilver ?? 0 },
            -give * 100
          );
          return { ...c, wealth: after.gold, wageSilver: after.silver };
        }
        if (c.id === citizen.id)
          return { ...c, wealth: Math.floor(c.wealth) + grantAsk };
        return c;
      }),
    };
    grantMoved = grantAsk;
  } else if (grantAsk > 0) {
    const gtx = transferGold(slice, {
      from: 'treasury',
      to: 'citizens',
      citizenId: citizen.id,
      amount: grantAsk,
      kind: 'investment_finance',
      labelAr: financeLabelAr,
      exact: true,
    });
    if (!gtx.ok) {
      return {
        cubes: input.cubes,
        citizens: input.citizens,
        landRequests: input.landRequests,
        policeRecords: input.policeRecords,
        gold: input.gold,
        citizenWealth: sumCitizenWealth(input.citizens),
        resolved: false,
        approved: false,
        ledgerItem: null,
        ledgerItems: [],
        blockedReasonAr: 'تعذّر صرف تمويل الاستثمار من الخزينة — الطلب باقٍ',
        grantPaid: 0,
        contract: null,
      };
    }
    grantSlice = gtx.state;
    grantMoved = gtx.moved;
  }
  const saleLabel = `بيع أرض للمواطن ${citizen.name}`;
  const tx = transferGold(grantSlice, {
    from: 'citizens',
    to: 'treasury',
    citizenId: citizen.id,
    amount: req.price,
    kind: 'land',
    labelAr: saleLabel,
    exact: true,
  });
  if (!tx.ok) {
    return {
      cubes: input.cubes,
      citizens: input.citizens,
      landRequests: remainingRequests,
      policeRecords: input.policeRecords,
      gold: input.gold,
      citizenWealth: sumCitizenWealth(input.citizens),
      resolved: true,
      approved: false,
      ledgerItem: null,
      ledgerItems: [],
      blockedReasonAr: null,
      grantPaid: 0,
      contract: null,
    };
  }

  const rawNextCitizens = tx.state.citizens ?? input.citizens;
  const nextCitizens = rawNextCitizens.map((c) => {
    if (c.id !== citizen.id) return c;
    const withMemory = addCitizenMemory(
      {
        ...c,
        // Bought land: no denial stands against this citizen any more.
        deniedLandMonth: null,
        deniedLandTheme: null,
        deniedLandReason: null,
      },
      {
        month: currentMonth,
        kind: 'land_bought',
        cubeId: cube.id,
        amount: req.price,
      }
    );
    const withGrantMemory =
      grantMoved > 0
        ? addCitizenMemory(withMemory, {
            month: currentMonth,
            kind: 'investment_grant',
            cubeId: cube.id,
            amount: grantMoved,
          })
        : withMemory;
    // Politics substrate: an approval won under a declared rule is a
    // royal act the citizen remembers — it is part of why the next
    // founder trusts the gate (note §1).
    return input.politicsEnabled === true
      ? {
          ...withGrantMemory,
          royalMemory: recordRoyalAct(withGrantMemory.royalMemory, currentMonth, 'land_approved', req.price),
        }
      : withGrantMemory;
  });

  const nextCubes = input.cubes.map((c) =>
    c.id === cube.id
      ? {
          ...c,
          owner: 'player' as const,
          privateOwnerId: citizen.id,
          privateIntendedTheme: req.businessThemeId,
          privateBuildRetries: 0,
        }
      : c
  );

  // Prune any other pending requests for the same cube or same citizen
  const prunedRequests = remainingRequests.filter(
    (r) => r.cubeId !== cube.id && r.citizenId !== citizen.id
  );

  const policeRec = createPoliceRecord(
    currentMonth,
    'land_sale',
    `بيع ${landDisplayNameAr(cube)} للمواطن ${citizen.name} بمبلغ ${req.price} ذهب`,
    [citizen.id]
  );

  return {
    cubes: nextCubes,
    citizens: nextCitizens,
    landRequests: prunedRequests,
    policeRecords: [...input.policeRecords, policeRec],
    gold: tx.state.gold,
    citizenWealth: tx.state.citizenWealth,
    resolved: true,
    approved: true,
    ledgerItem: {
      kind: 'land',
      amount: tx.moved,
      labelAr: formatTransferLabelAr('citizens', 'treasury', saleLabel),
    },
    ledgerItems: [
      ...(grantMoved > 0 && financeKind !== 'rich_musharaka'
        ? [{
            kind: 'investment_finance' as LedgerKind,
            amount: -grantMoved,
            labelAr: formatTransferLabelAr('treasury', 'citizens', financeLabelAr),
          }]
        : []),
      {
        kind: 'land' as LedgerKind,
        amount: tx.moved,
        labelAr: formatTransferLabelAr('citizens', 'treasury', saleLabel),
      },
    ],
    blockedReasonAr: null,
    grantPaid: grantMoved,
    contract:
      grantMoved > 0
        ? createInvestmentContract({
            id: `fin-${currentMonth}-${citizen.id}-${cube.id}`,
            kind: financeKind,
            founderId: citizen.id,
            partnerCitizenId: partner ? partner.id : null,
            partners: syndicate ?? undefined,
            cubeId: cube.id,
            amountGold: grantMoved,
            planTotal: livePlan?.planTotal ?? req.planTotal ?? req.price + (req.projectCost ?? 0),
            projectCost: livePlan?.projectCost ?? req.projectCost ?? Math.max(0, req.totalCost - req.price),
            month: currentMonth,
          })
        : null,
  };
}

// Hardening 3: Clear privateOwnerId pointing at non-existent/duplicate citizens on hydrate
export function sanitizePrivateLandOnHydrate(
  cubes: Cube[],
  citizens: Citizen[],
  rawRequests: LandRequest[] | undefined
): { cubes: Cube[]; landRequests: LandRequest[] } {
  const livingIds = new Set<number>(citizens.map((c) => c.id));
  const seenOwners = new Set<number>();
  const cap = getPrivatePlotCap(cubes);

  const cleanCubes = cubes.map((cube) => {
    const rawOwner = cube.privateOwnerId;
    if (
      cube.owner === 'player' &&
      typeof rawOwner === 'number' &&
      livingIds.has(rawOwner) &&
      !seenOwners.has(rawOwner) &&
      seenOwners.size < cap
    ) {
      seenOwners.add(rawOwner);
      return {
        ...cube,
        privateOwnerId: rawOwner,
        privateIntendedTheme: cube.privateIntendedTheme ?? null,
        privateBuildRetries:
          typeof cube.privateBuildRetries === 'number'
            ? Math.max(0, Math.floor(cube.privateBuildRetries))
            : 0,
      };
    }
    if (
      cube.privateOwnerId !== null ||
      cube.privateIntendedTheme !== null ||
      cube.privateBuildRetries !== 0
    ) {
      return {
        ...cube,
        privateOwnerId: null,
        privateIntendedTheme: null,
        privateBuildRetries: 0,
      };
    }
    return cube;
  });

  const cleanRequests: LandRequest[] = [];
  if (Array.isArray(rawRequests)) {
    const usedCubes = new Set<number>();
    const usedCitizens = new Set<number>();
    for (const r of rawRequests) {
      if (!r || typeof r !== 'object') continue;
      if (
        typeof r.id !== 'string' ||
        typeof r.citizenId !== 'number' ||
        typeof r.cubeId !== 'number' ||
        typeof r.price !== 'number' ||
        r.price <= 0 ||
        typeof r.month !== 'number' ||
        !(r.businessThemeId in THEMES)
      ) {
        continue;
      }
      if (!livingIds.has(r.citizenId) || seenOwners.has(r.citizenId)) continue;
      const cube = cleanCubes[r.cubeId];
      if (!cube || (cube.owner !== 'player' && !isPrivateFrontierCube(cleanCubes, cube)) || cube.privateOwnerId != null) continue;
      if (cube.themeId !== null || cube.secondThemeId !== null || !themeFitsTerrain(cube, r.businessThemeId)) continue;
      if (usedCubes.has(r.cubeId) || usedCitizens.has(r.citizenId)) continue;
      usedCubes.add(r.cubeId);
      usedCitizens.add(r.citizenId);
      // Chain Step 3, element 2: pre-signal requests (no signal fields)
      // stay valid with neutral legacy defaults — the reason sentence
      // says exactly that they predate the signal engine. Forged
      // signal/source values fall back to the same legacy defaults;
      // numbers are floored and clamped to >= 0.
      const rawSignal = r as Partial<LandRequest>;
      const validSignals: Array<BusinessSignalKind> = [
        'food',
        'work',
        'service',
        'leisure',
      ];
      const validSources: Array<BusinessSignalSource> = [
        'unemployment',
        'stall',
        'unmet_demand',
        'missing_link',
        'missing_service',
        'legacy',
      ];
      const citizenNow = citizens.find((c) => c.id === r.citizenId);
      cleanRequests.push({
        id: r.id,
        citizenId: r.citizenId,
        cubeId: r.cubeId,
        price: Math.floor(r.price),
        month: Math.trunc(r.month),
        businessThemeId: r.businessThemeId,
        signal:
          typeof rawSignal.signal === 'string' &&
          (validSignals as string[]).includes(rawSignal.signal)
            ? (rawSignal.signal as BusinessSignalKind)
            : 'work',
        source:
          typeof rawSignal.source === 'string' &&
          (validSources as string[]).includes(rawSignal.source)
            ? (rawSignal.source as BusinessSignalSource)
            : 'legacy',
        reasonAr:
          typeof rawSignal.reasonAr === 'string' &&
          rawSignal.reasonAr.trim().length > 0
            ? rawSignal.reasonAr
            : 'طلب قُدّم قبل ربط الطلبات بإشارات النقص',
        selfContribution:
          typeof rawSignal.selfContribution === 'number' &&
          Number.isFinite(rawSignal.selfContribution)
            ? Math.max(0, Math.floor(rawSignal.selfContribution))
            : Math.max(0, Math.floor(citizenNow?.wealth ?? 0)),
        totalCost:
          typeof rawSignal.totalCost === 'number' &&
          Number.isFinite(rawSignal.totalCost)
            ? Math.max(0, Math.floor(rawSignal.totalCost))
            : Math.floor(r.price) +
              derivedBuildCost(r.businessThemeId),
        crewNeeded:
          typeof rawSignal.crewNeeded === 'number' &&
          Number.isFinite(rawSignal.crewNeeded)
            ? Math.max(0, Math.floor(rawSignal.crewNeeded))
            : THEMES[r.businessThemeId]?.workers ?? 1,
        // V3.55 plan fields: floored/clamped; absent stays absent.
        ...(typeof rawSignal.grantAsk === 'number' && Number.isFinite(rawSignal.grantAsk)
          ? { grantAsk: Math.max(0, Math.floor(rawSignal.grantAsk)) } : {}),
        ...(typeof rawSignal.reserveGold === 'number' && Number.isFinite(rawSignal.reserveGold)
          ? { reserveGold: Math.max(0, Math.floor(rawSignal.reserveGold)) } : {}),
        ...(typeof rawSignal.partnerReserveGold === 'number' && Number.isFinite(rawSignal.partnerReserveGold)
          ? { partnerReserveGold: Math.max(0, Math.floor(rawSignal.partnerReserveGold)) } : {}),
        ...(typeof rawSignal.projectCost === 'number' && Number.isFinite(rawSignal.projectCost)
          ? { projectCost: Math.max(0, Math.floor(rawSignal.projectCost)) } : {}),
        ...(typeof rawSignal.planTotal === 'number' && Number.isFinite(rawSignal.planTotal)
          ? { planTotal: Math.max(0, Math.floor(rawSignal.planTotal)) } : {}),
        ...(typeof rawSignal.workingCapitalGold === 'number' && Number.isFinite(rawSignal.workingCapitalGold)
          ? { workingCapitalGold: Math.max(0, Math.floor(rawSignal.workingCapitalGold)) } : {}),
        ...(typeof rawSignal.assetFinancingGold === 'number' && Number.isFinite(rawSignal.assetFinancingGold)
          ? { assetFinancingGold: Math.max(0, Math.floor(rawSignal.assetFinancingGold)) } : {}),
        ...(typeof rawSignal.workingCapitalFinancingGold === 'number' && Number.isFinite(rawSignal.workingCapitalFinancingGold)
          ? { workingCapitalFinancingGold: Math.max(0, Math.floor(rawSignal.workingCapitalFinancingGold)) } : {}),
      });
    }
  }

  return { cubes: cleanCubes, landRequests: cleanRequests };
}
