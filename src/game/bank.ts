import {
  BASE_BUY_PRICES,
  MAX_PLAUSIBLE_TOTAL_MONTHS,
  TOTAL_CUBES,
  TRADED_RESOURCES,
} from './constants';
import { cleanAmount, cleanCounter, cleanStock } from './cleanAmounts';
import {
  formatTransferLabelAr,
  transferGold, transferSilverExact,
  type GoldStateSlice,
} from './goldLedger';
import { cubeHasResidenceRight } from './assetShares';
import { findPalaceCube, getCubePurchasePrice } from './production';
import { derivedBuildCost } from './pricing';
import { STRINGS, nameOrFallbackAr } from './strings';
import { landDisplayNameAr } from './landName';
import { formatGoldAmountAr, treasuryExactGold } from './silver';
import {
  installmentsObjectCountAr,
  missedInstallmentsCountAr,
  monthsCountAr,
  pledgedLandsCountAr,
  unitsObjectCountAr,
} from './countNounAr';
import type {
  BankLoan,
  Cube,
  GameState,
  LedgerEntry,
  OfficeFax,
  PalaceOfPeople,
  PeoplesBank,
  PriceMap,
  ThemeId,
  TradedResourceKey,
} from './types';

// ============================================================================
// B1. CONSTANTS (Exact values from B1 specification)
// ============================================================================
//
// SHEIKH FIX (audit item 3, 2026-11-30) — the palace facility is a
// QARD HASAN (benevolent loan), replacing the retired cash financing
// that charged a stipulated increase over the principal. The sheikh's
// ruling: a cash loan repaid with any stipulated increase is the
// prohibited increase whatever it is labelled; the lawful forms are
// a true sale (the bank buys, owns, bears risk, then sells — that is
// the construction Istisna' in construction.ts) or a benevolent loan
// repaid at exactly its principal. This facility lends CASH for
// general liquidity — no asset passes through the lender — so the
// benevolent loan is the only form that fits it: `repayable` always
// equals `principal`, and no increase is added for the term, for
// delay, or for any other reason, ever.
export const LOAN_TERMS = [3, 6, 12] as const;
export type LoanTermMonths = (typeof LOAN_TERMS)[number];
export const MIN_LOAN = 100;
export const TRUST_START = 70;
export const TRUST_DELTA_REPAID = 10;
export const TRUST_DELTA_MISSED = -5;
export const TRUST_DELTA_DEFAULT = -40;
export const MISSES_TO_DEFAULT = 3;
export const PALACE_START_GOLD = 1000;
export const BANK_START_GOLD = 5000;
export const BANK_RESERVE_FLOOR = 1000;
// Silver quantity scale: a monthly bank lot is 100 units, not 10;
// at 1-20 silver/unit a 10-unit lot was economically invisible.
export const BANK_TRADE_UNITS = 100;
export const BANK_PORTFOLIO_CAP = 500;
export const BANK_BUY_AT = 0.85;
// Sell proceeds are 0.7x price, so selling at 1.20x base after buying
// at 0.85x base was a structurally losing round trip (0.84 < 0.85).
export const BANK_SELL_AT = 1.43;
export const BUYBACK_START_MULT = 1.2;

export function getMaxLoan(trust: number): number {
  const clampedTrust = Math.max(0, Math.min(100, Math.floor(trust)));
  return 100 + clampedTrust * 19;
}

/**
 * The total obligation of a qard hasan is its principal — exactly,
 * always. (Kept as a named function so every caller states the rule
 * instead of re-deriving it.)
 */
export function computeRepayable(principal: number): number {
  return Math.max(0, Math.floor(principal));
}

/**
 * The retired facility's increase rate, retained ONLY as the bound
 * for the hydrate migration below: an old contract could never have
 * collected more than this fraction above its principal, so the
 * migration refunds at most that much per contract.
 */
const RETIRED_LOAN_INCREASE_RATE = 0.1;

/**
 * Sheikh fix — migration of live old-style contracts. For every
 * stored contract whose written obligation exceeded its principal
 * (an old-style contract), the increase ALREADY COLLECTED above the
 * principal is due back to the debtor: min(paid, the old ceiling) −
 * principal, summed over contracts. Honest new contracts (obligation
 * == principal, paid ≤ principal) contribute exactly 0. The hydrate
 * callers apply the total as one palace → treasury transfer capped
 * by the palace's actual gold; any part the palace cannot return is
 * simply never collected — the debtor owes nothing of it either way.
 */
export function bankLoanMigrationRefundDue(raw: unknown): number {
  if (!Array.isArray(raw)) return 0;
  let total = 0;
  for (const item of raw) {
    if (!item || typeof item !== 'object') continue;
    const loan = item as Partial<BankLoan> & { profit?: unknown };
    const principal = cleanAmount(loan.principal);
    const storedRepayable = cleanAmount(loan.repayable);
    if (principal <= 0 || storedRepayable <= principal) continue;
    const paid = cleanAmount(loan.paidSoFar);
    const oldCeiling = Math.round(principal * (1 + RETIRED_LOAN_INCREASE_RATE));
    const collected = Math.min(paid, oldCeiling);
    if (collected > principal) total += collected - principal;
  }
  return total;
}

export function getScheduledInstallment(
  repayable: number,
  termMonths: LoanTermMonths,
  monthsElapsed: number,
  paidSoFar: number
): number {
  if (monthsElapsed + 1 >= termMonths) {
    return Math.max(0, repayable - paidSoFar);
  }
  return Math.min(repayable - paidSoFar, Math.ceil(repayable / termMonths));
}

export function isEligibleCollateralCube(
  cubes: Cube[],
  cube: Cube,
  palaceCubeId: number | null,
  campCubeId: number | null = null,
  embassyCubeIds?: ReadonlySet<number>,
  shareCubeIds?: ReadonlySet<number>
): boolean {
  if (cube.owner !== 'player') return false;
  // Crew collateral remainder (2026-12-06, Item A completion): built
  // land IS eligible collateral — the old blanket themeId check (from
  // the complaints bundle's diagnosis) excluded every house, farm,
  // bakery, mine and sea, so the picker showed only bare land and the
  // king thought the bank "did not hear about his properties". The
  // bundle removed that check but left four classes wrongly exposed
  // or still dropped; this enumeration is the completed rule:
  //   - Crown landmarks are NOT the king's to pledge: the palace (by
  //     cube id AND theme) and the Diamond & Designs Store
  //     (theme 'diamond_shop', genesis cube 118 on current main —
  //     crown-placed, non-demolishable, cost 0 like the palace).
  //   - A cemetery is never pledgeable: its default remedy is a sale,
  //     and graves are not sold (the Istisna' pledge search in
  //     construction.ts excludes the cemetery for the same reason).
  //   - A house carrying a protected residence right is not
  //     pledgeable: while the right stands the house "may not be
  //     liquidated" (types.ts, B29), and default liquidates.
  //   - Rocky land is excluded only while BARE: the four mines
  //     (iron/copper/gold/gem) are rockyOnly — they can only ever be
  //     built on rocky cubes, so a blanket rocky check drops every
  //     mine the king owns even after the theme check is removed.
  const themes = [cube.themeId, cube.secondThemeId];
  if (themes.includes('palace') || themes.includes('diamond_shop') || themes.includes('signal_tower')) return false;
  if (themes.includes('cemetery')) return false;
  // V3.701: only a STANDING right (widow/minors) blocks pledge —
  // a lapsed object with no holders is no right at all.
  if (cubeHasResidenceRight(cube)) return false;
  if (cube.isRocky && cube.themeId === null && cube.secondThemeId === null) return false;
  if (palaceCubeId !== null && cube.id === palaceCubeId) return false;
  if (campCubeId !== null && cube.id === campCubeId) return false;
  if (embassyCubeIds && embassyCubeIds.has(cube.id)) return false;
  // V3.2277: an estate-record plot is the heirs'
  // property even with the operator seat empty —
  // never the king's to pledge (default liquidates).
  if (shareCubeIds && shareCubeIds.has(cube.id)) return false;
  if (cube.privateOwnerId != null) return false;
  if (cube.collateralLoanId != null) return false;
  return true;
}

/**
 * The collateral value of one cube — bare land at its distance price,
 * built land at land price + the market value of EACH building on it
 * (both slots). The land component is getCubePurchasePrice: the palace
 * never moves, so the distance formula returns exactly the price that
 * was charged at purchase (verified by probe P2) — the recorded
 * purchase price and the re-derived price are the same number, and no
 * separate per-plot registry exists on main. V3.357: this is the ONE
 * valuation every leg agrees on — the picker, the loan check, the
 * default sale and the buyback ask. Before, the default sale priced
 * bare land only, so a mosque pledged at 295 sold for 45 and left a
 * 250 shortfall on the palace, then could be bought back for 54.
 * buildingMarketValue is derivedBuildCost under its own name
 * (construction.ts re-exports the same formula), read directly here —
 * bank.ts cannot import construction.ts (construction imports bank).
 */
export function getCollateralCubeValue(
  cubes: Cube[],
  cube: Cube,
  prices?: PriceMap
): number {
  let value = getCubePurchasePrice(cubes, cube);
  if (cube.themeId !== null) {
    value += derivedBuildCost(cube.themeId, prices);
  }
  if (cube.secondThemeId !== null) {
    value += derivedBuildCost(cube.secondThemeId, prices);
  }
  return value;
}

export function getBankCubeAskPrice(
  cubes: Cube[],
  cube: Cube,
  currentMonth: number,
  prices?: PriceMap
): number {
  // V3.357: the ask is on the same land+building value the pledge
  // was counted and sold at — never bare land under a standing
  // building the buyer would regain for a fraction of its value.
  const plainPrice = getCollateralCubeValue(cubes, cube, prices);
  const seizedMonth = cube.bankSeizedMonth ?? currentMonth;
  const heldMonths = Math.max(0, currentMonth - seizedMonth);
  const clampedHeld = Math.min(12, heldMonths);
  // Linearly decays from 1.2 at 0 months to 1.0 at 12 months held
  const mult = BUYBACK_START_MULT - 0.2 * (clampedHeld / 12);
  return Math.max(plainPrice, Math.round(plainPrice * mult));
}

export function computePeoplesBankNetWorth(
  peoplesBank: PeoplesBank,
  cubes: Cube[],
  prices: Record<string, number>,
  currentMonth: number
): number {
  let total = peoplesBank.gold + (peoplesBank.silver ?? 0) / 100;
  for (const [res, count] of Object.entries(peoplesBank.portfolio)) {
    if (typeof count === 'number' && count > 0) {
      const price = prices[res] ?? BASE_BUY_PRICES[res as TradedResourceKey] ?? 1;
      total += (count * price) / 100; // price is silver
    }
  }
  for (const cube of cubes) {
    if (cube.owner === 'bank') {
      total += getBankCubeAskPrice(cubes, cube, currentMonth, prices as PriceMap);
    }
  }
  return total;
}

export function sanitizeBankCubesOnHydrate(
  cubes: Cube[],
  currentMonth: number
): Cube[] {
  return cubes.map((cube) => {
    if (cube.owner === 'bank') {
      // Mega-audit Tier 3 (E3): the stored ask used to survive at ANY
      // positive value — a forged price of 1 made bank-held land
      // nearly free. The honest ask always lives in [value, value x
      // BUYBACK_START_MULT] on the land+building value (V3.357;
      // getBankCubeAskPrice decays 1.2 -> 1.0 over 12 held months),
      // so clamp into that band; non-finite -> the freshly computed ask.
      const plainPrice = getCollateralCubeValue(cubes, cube);
      const maxAsk = Math.max(
        plainPrice,
        Math.round(plainPrice * BUYBACK_START_MULT)
      );
      const rawAsk = cube.bankAskPrice;
      const ask =
        typeof rawAsk === 'number' && Number.isFinite(rawAsk)
          ? Math.max(plainPrice, Math.min(maxAsk, Math.floor(rawAsk)))
          : maxAsk;
      return {
        ...cube,
        owner: 'bank' as const,
        collateralLoanId: null,
        bankSeizedMonth:
          typeof cube.bankSeizedMonth === 'number' &&
          Number.isFinite(cube.bankSeizedMonth)
            ? Math.max(
                0,
                Math.min(MAX_PLAUSIBLE_TOTAL_MONTHS, Math.trunc(cube.bankSeizedMonth))
              )
            : currentMonth,
        bankAskPrice: ask,
      };
    }
    return {
      ...cube,
      collateralLoanId: cube.collateralLoanId ?? null,
    };
  });
}

/**
 * Mega-audit Tier 3 (E2, RED-14): bankLoans used to pass hydrate
 * completely verbatim — a forged record (principal 1e12, negative
 * paidSoFar, a 10,000-month term) fed the monthly processor unchecked.
 * Every field is now rebuilt: known status only, money cleaned like
 * every gold account, term within the game's real 1..36-month span,
 * counters non-negative, collateral restricted to real cube ids.
 * Records without a usable id are dropped (they can never be acted on).
 *
 * Sheikh fix (audit item 3) — MIGRATION: the stored obligation is
 * NEVER trusted. A qard hasan's obligation is its principal, so
 * `repayable` is recomputed as exactly `principal` (the same
 * never-trust-the-stored-total rule the Istisna' sanitizer applies),
 * the retired `profit` field is dropped, and `paidSoFar` is clamped
 * to the principal: a live old-style contract therefore converts
 * with the increase cancelled on everything not yet paid — the
 * debtor never owes it. The increase an old contract already
 * collected above the principal is refunded separately by the
 * hydrate callers (bankLoanMigrationRefundDue), and a contract whose
 * payments already cover the principal settles as 'repaid' here.
 */
export function sanitizeBankLoansOnHydrate(raw: unknown): BankLoan[] {
  if (!Array.isArray(raw)) return [];
  const out: BankLoan[] = [];
  for (const item of raw) {
    if (!item || typeof item !== 'object') continue;
    const loan = item as Partial<BankLoan>;
    if (typeof loan.id !== 'string' || loan.id.length === 0) continue;
    const principal = cleanAmount(loan.principal);
    const paidSoFar = Math.min(cleanAmount(loan.paidSoFar), principal);
    let status: BankLoan['status'] =
      loan.status === 'repaid' || loan.status === 'defaulted'
        ? loan.status
        : 'active';
    if (status === 'active' && principal > 0 && paidSoFar >= principal) {
      status = 'repaid';
    }
    if (principal <= 0 && status === 'active') {
      status = 'repaid';
    }
    const collateral = Array.isArray(loan.collateralCubeIds)
      ? loan.collateralCubeIds
          .filter(
            (v): v is number =>
              typeof v === 'number' && Number.isFinite(v)
          )
          .map((v) => Math.trunc(v))
          .filter((v) => v >= 0 && v < TOTAL_CUBES)
      : [];
    out.push({
      id: loan.id,
      principal,
      repayable: principal,
      // Honest loans only ever carry a term from LOAN_TERMS (3/6/12);
      // anything else snaps to the longest honest term.
      termMonths: (LOAN_TERMS as readonly number[]).includes(
        typeof loan.termMonths === 'number' ? loan.termMonths : -1
      )
        ? (loan.termMonths as number)
        : 12,
      startMonth: cleanCounter(loan.startMonth, MAX_PLAUSIBLE_TOTAL_MONTHS),
      monthsElapsed: cleanCounter(
        loan.monthsElapsed,
        MAX_PLAUSIBLE_TOTAL_MONTHS
      ),
      collateralCubeIds: [...new Set(collateral)],
      missedCount: cleanCounter(loan.missedCount, 1000),
      deferredDue: Math.min(
        cleanAmount(loan.deferredDue),
        Math.max(0, principal - paidSoFar)
      ),
      paidSoFar,
      status,
    });
  }
  return out;
}

/**
 * Mega-audit Tier 3 (E2): the People's Bank gold account and portfolio
 * used to pass hydrate verbatim (gold uncapped, portfolio quantities
 * unbounded). Cleaned like every other account/stock.
 */
export function sanitizePeoplesBankOnHydrate(raw: unknown): PeoplesBank {
  const fallback: PeoplesBank = {
    gold: 0,
    portfolio: {},
    totalTrades: 0,
    lastTradeMonth: null,
    lastTradeAr: null,
  };
  if (!raw || typeof raw !== 'object' || Array.isArray(raw)) return fallback;
  const bank = raw as Partial<PeoplesBank>;
  const portfolio: Partial<Record<TradedResourceKey, number>> = {};
  if (
    bank.portfolio &&
    typeof bank.portfolio === 'object' &&
    !Array.isArray(bank.portfolio)
  ) {
    for (const res of TRADED_RESOURCES) {
      const qty = cleanStock(
        (bank.portfolio as Record<string, unknown>)[res]
      );
      if (qty > 0) portfolio[res] = qty;
    }
  }
  return {
    gold: cleanAmount(bank.gold),
    silver: typeof bank.silver === 'number' && Number.isFinite(bank.silver) ? Math.min(99.5, Math.max(0, Math.round(bank.silver * 2) / 2)) : 0,
    portfolio,
    totalTrades: cleanCounter(bank.totalTrades, MAX_PLAUSIBLE_TOTAL_MONTHS * 64),
    lastTradeMonth:
      typeof bank.lastTradeMonth === 'number' &&
      Number.isFinite(bank.lastTradeMonth)
        ? Math.max(0, Math.trunc(bank.lastTradeMonth))
        : null,
    lastTradeAr:
      typeof bank.lastTradeAr === 'string'
        ? // V3.820: old saves joined every trade with '، ' into one
          // line; rebuild one trade per visual line.
          bank.lastTradeAr
            .split('\n')
            .flatMap((l) => l.split('، '))
            .map((l) => l.trim())
            .filter(Boolean)
            .join('\n') || null
        : null,
  };
}

// ============================================================================
// B2 & B3. MONTHLY PROCESSOR BANK HOOK
// ============================================================================
export interface ProcessBankMonthInput {
  cubes: Cube[];
  gold: number;
  treasurySilver?: number;
  palaceOfPeople: PalaceOfPeople;
  bankTrust: number;
  bankLoans: BankLoan[];
  peoplesBank: PeoplesBank;
  prices: Record<string, number>;
  dailyBought: Record<string, number>;
  dailySold: Record<string, number>;
  totalMonths: number;
  day: number;
  lastBankNetWorthWarnMonth: number;
  isOffline?: boolean;
}

export interface ProcessBankMonthResult {
  cubes: Cube[];
  gold: number;
  treasurySilver: number;
  palaceOfPeople: PalaceOfPeople;
  bankTrust: number;
  bankLoans: BankLoan[];
  peoplesBank: PeoplesBank;
  dailyBought: Record<string, number>;
  dailySold: Record<string, number>;
  lastBankNetWorthWarnMonth: number;
  ledgerItems: Array<{ kind: 'trade' | 'land'; amount: number; labelAr: string }>;
  officeFaxes: OfficeFax[];
  toastMsg?: { message: string; tone: 'info' | 'success' | 'warning' };
  offlineStats?: {
    loanInstallmentsPaid: number;
    loanDeferredAdded: number;
    bankTradesCount: number;
  };
}

export function processBankMonth(
  input: ProcessBankMonthInput
): ProcessBankMonthResult {
  let cubes = input.cubes.map((c) => ({ ...c }));
  let gold = Math.max(0, Math.floor(input.gold));
  let palaceOfPeople: PalaceOfPeople = {
    ...input.palaceOfPeople,
    gold: Math.max(0, Math.floor(input.palaceOfPeople.gold)),
    heldEstates: Math.max(0, Math.floor(input.palaceOfPeople.heldEstates ?? 0)),
  };
  let bankTrust = Math.max(0, Math.min(100, Math.floor(input.bankTrust)));
  let bankLoans: BankLoan[] = input.bankLoans.map((l) => ({ ...l }));
  let peoplesBank: PeoplesBank = {
    gold: Math.max(0, Math.floor(input.peoplesBank.gold)),
    silver: input.peoplesBank.silver ?? 0,
    portfolio: { ...input.peoplesBank.portfolio },
    totalTrades: input.peoplesBank.totalTrades ?? 0,
    lastTradeMonth: input.peoplesBank.lastTradeMonth ?? null,
    lastTradeAr: input.peoplesBank.lastTradeAr,
  };
  const dailyBought = { ...input.dailyBought };
  const dailySold = { ...input.dailySold };
  let lastBankNetWorthWarnMonth = input.lastBankNetWorthWarnMonth;
  const ledgerItems: Array<{ kind: 'trade' | 'land'; amount: number; labelAr: string }> = [];
  const officeFaxes: OfficeFax[] = [];
  let toastMsg: { message: string; tone: 'info' | 'success' | 'warning' } | undefined;
  const offlineStats = {
    loanInstallmentsPaid: 0,
    loanDeferredAdded: 0,
    bankTradesCount: 0,
  };

  let goldSlice: GoldStateSlice = {
    gold,
    treasurySilver: input.treasurySilver ?? 0,
    citizenWealth: 0,
    palaceOfPeople,
    peoplesBank,
    ledger: [],
    day: input.day,
  };

  // 1. Process active loan installments
  const activeLoanIndex = bankLoans.findIndex((l) => l.status === 'active');
  if (activeLoanIndex !== -1) {
    const loan = bankLoans[activeLoanIndex];
    const scheduled = getScheduledInstallment(
      loan.repayable,
      loan.termMonths as LoanTermMonths,
      loan.monthsElapsed,
      loan.paidSoFar
    );
    const due = Math.min(loan.repayable - loan.paidSoFar, loan.deferredDue + scheduled);

    if (input.isOffline) {
      if (goldSlice.gold >= due) {
        if (due > 0) {
          const tx = transferGold(goldSlice, {
            from: 'treasury',
            to: 'palace',
            amount: due,
            kind: 'trade',
            labelAr: 'قسط القرض الحسن لقصر الشعب',
            exact: true,
          });
          if (tx.ok) {
            goldSlice = tx.state;
          }
        }
        loan.paidSoFar += due;
        loan.deferredDue = 0;
        loan.monthsElapsed += 1;
        offlineStats.loanInstallmentsPaid += due;
        if (due > 0) {
          ledgerItems.push({
            kind: 'trade',
            amount: -due,
            labelAr: formatTransferLabelAr('treasury', 'palace', 'قسط القرض الحسن لقصر الشعب'),
          });
        }
        if (loan.paidSoFar >= loan.repayable) {
          loan.status = 'repaid';
          bankTrust = Math.min(100, bankTrust + TRUST_DELTA_REPAID);
          for (const cid of loan.collateralCubeIds) {
            const cube = cubes[cid];
            if (cube && cube.collateralLoanId === loan.id) {
              cube.collateralLoanId = null;
            }
          }
        }
      } else {
        // Broke offline: defer, no missedCount increment, NO seizure offline
        loan.deferredDue = Math.min(
          loan.repayable - loan.paidSoFar,
          loan.deferredDue + scheduled
        );
        loan.monthsElapsed += 1;
        offlineStats.loanDeferredAdded += scheduled;
      }
    } else {
      // Active play month
      if (goldSlice.gold >= due) {
        if (due > 0) {
          const tx = transferGold(goldSlice, {
            from: 'treasury',
            to: 'palace',
            amount: due,
            kind: 'trade',
            labelAr: 'قسط القرض الحسن لقصر الشعب',
            exact: true,
          });
          if (tx.ok) {
            goldSlice = tx.state;
          }
        }
        loan.paidSoFar += due;
        loan.deferredDue = 0;
        loan.monthsElapsed += 1;
        if (due > 0) {
          ledgerItems.push({
            kind: 'trade',
            amount: -due,
            labelAr: formatTransferLabelAr('treasury', 'palace', 'قسط القرض الحسن لقصر الشعب'),
          });
        }
        if (loan.paidSoFar >= loan.repayable) {
          loan.status = 'repaid';
          bankTrust = Math.min(100, bankTrust + TRUST_DELTA_REPAID);
          for (const cid of loan.collateralCubeIds) {
            const cube = cubes[cid];
            if (cube && cube.collateralLoanId === loan.id) {
              cube.collateralLoanId = null;
            }
          }
          toastMsg = {
            message: 'تم سداد القرض الحسن بالكامل وارتفعت ثقة قصر الشعب',
            tone: 'success',
          };
        }
      } else {
        // Active miss
        loan.missedCount += 1;
        loan.deferredDue = Math.min(
          loan.repayable - loan.paidSoFar,
          loan.deferredDue + scheduled
        );
        loan.monthsElapsed += 1;
        bankTrust = Math.max(0, bankTrust + TRUST_DELTA_MISSED);
        if (loan.missedCount === MISSES_TO_DEFAULT) {
          // The default trust penalty applies ONCE, at the crossing:
          // the market sale below may need later months to complete
          // (the bank buys only what its gold covers), and a retry
          // must never charge the default twice.
          bankTrust = Math.max(0, bankTrust + TRUST_DELTA_DEFAULT);
        }
        officeFaxes.push({
          id: `fax-bank-${input.totalMonths}-${loan.missedCount}`,
          month: input.totalMonths,
          office: 'bank',
          textAr: `قصر الشعب: تعذّر سداد قسط القرض الحسن هذا الشهر\n${missedInstallmentsCountAr(Math.min(loan.missedCount, MISSES_TO_DEFAULT))} من ${installmentsObjectCountAr(MISSES_TO_DEFAULT)}\nعند التعثر الثالث تُباع الأراضي المرهونة\nبقيمة الأرض والمبنى اللي اتحسبت في الرهن ويُسدَّد الدين\nمن ثمنها ويعود الفائض إليك`,
          status: 'unread',
        });

        if (loan.missedCount >= MISSES_TO_DEFAULT) {
          // Sheikh fix (audit item 3) — DEFAULT SALE, replacing the
          // old confiscation (pledged land taken for nothing, then
          // resold to its owner at a markup: profit from default).
          // The sheikh's rule, mirroring the Istisna' pledge sale in
          // construction.ts: the pledged land is SOLD at its real
          // market price — the People's Bank BUYS it and pays the
          // price into the treasury; the debt is settled from the
          // price; any SURPLUS stays with the debtor. Only as much
          // land is sold as the debt needs. Every leg is a ledgered
          // transfer, so world gold is conserved exactly.
          // V3.357: the price is getCollateralCubeValue — the same
          // land+building valuation the loan was granted against
          // (at sale-day prices, so a fallen building value can
          // still leave a shortfall the palace bears). Pricing bare
          // land here sold a 295-pledged mosque for 45.
          const remainingDebt = loan.repayable - loan.paidSoFar;
          let proceeds = 0;
          let soldCount = 0;
          if (remainingDebt > 0) {
            for (const cid of loan.collateralCubeIds) {
              if (proceeds >= remainingDebt) break;
              const cube = cubes[cid];
              if (
                !cube ||
                cube.owner !== 'player' ||
                cube.collateralLoanId !== loan.id
              ) {
                continue;
              }
              const price = getCollateralCubeValue(cubes, cube, input.prices as PriceMap);
              if (price <= 0) continue;
              if (goldSlice.peoplesBank.gold < price) continue;
              const saleTx = transferGold(goldSlice, {
                from: 'bank',
                to: 'treasury',
                amount: price,
                kind: 'land',
                labelAr: 'بيع أرض مرهونة لبنك الشعب بقيمة الأرض والمبنى',
                exact: true,
              });
              if (!saleTx.ok) continue;
              goldSlice = saleTx.state;
              cube.owner = 'bank';
              cube.collateralLoanId = null;
              cube.bankSeizedMonth = input.totalMonths;
              cube.bankAskPrice = Math.round(price * BUYBACK_START_MULT);
              proceeds += price;
              soldCount += 1;
            }
          }
          let settledFromSale = 0;
          if (proceeds > 0) {
            settledFromSale = Math.min(proceeds, remainingDebt);
            const settleTx = transferGold(goldSlice, {
              from: 'treasury',
              to: 'palace',
              amount: settledFromSale,
              kind: 'trade',
              labelAr: 'سداد من ثمن الأراضي المرهونة للقرض الحسن',
              exact: true,
            });
            if (settleTx.ok) {
              goldSlice = settleTx.state;
              loan.paidSoFar += settledFromSale;
            } else {
              // Unreachable by construction (the sale legs just
              // credited this same treasury with >= the settled
              // amount); kept so a failed leg can never be reported
              // as settled.
              settledFromSale = 0;
            }
            ledgerItems.push({
              kind: 'land',
              amount: proceeds,
              labelAr: formatTransferLabelAr(
                'bank',
                'treasury',
                'بيع أراضٍ مرهونة بقيمة الأرض والمبنى'
              ),
            });
            if (settledFromSale > 0) {
              ledgerItems.push({
                kind: 'trade',
                amount: -settledFromSale,
                labelAr: formatTransferLabelAr(
                  'treasury',
                  'palace',
                  'سداد من ثمن الأراضي المرهونة للقرض الحسن'
                ),
              });
            }
          }
          const surplus = Math.max(0, proceeds - settledFromSale);
          const shortfall = Math.max(0, loan.repayable - loan.paidSoFar);
          const anyPledgeLeft = loan.collateralCubeIds.some((cid) => {
            const c = cubes[cid];
            return c && c.collateralLoanId === loan.id;
          });
          if (loan.paidSoFar >= loan.repayable || !anyPledgeLeft) {
            // The debt is settled from the sale, or nothing is left
            // to sell: the contract closes as defaulted. Any
            // shortfall is borne by the Palace of the People (the
            // creditor) — it is never added back onto the debtor, and
            // unsold pledged land is released back to the king.
            loan.status = 'defaulted';
            loan.deferredDue = 0;
            for (const cid of loan.collateralCubeIds) {
              const cube = cubes[cid];
              if (cube && cube.collateralLoanId === loan.id) {
                cube.collateralLoanId = null;
              }
            }
            if (soldCount > 0) {
              officeFaxes.push({
                id: `fax-sale-${input.totalMonths}`,
                month: input.totalMonths,
                office: 'bank',
                textAr:
                  shortfall > 0
                    ? `قصر الشعب: بيعت ${pledgedLandsCountAr(soldCount)} لبنك الشعب بقيمة\nالأرض والمبنى (${proceeds} ذهب) وسُدّد منها ${settledFromSale} ذهب من\nالقرض الحسن، وتحمّل قصر الشعب باقي الدين ${shortfall} ذهب`
                    : `قصر الشعب: بيعت ${pledgedLandsCountAr(soldCount)} لبنك الشعب بقيمة\nالأرض والمبنى (${proceeds} ذهب) وسُدّد منها كامل القرض الحسن\nوبقي لك فائض ${surplus} ذهب في خزنتك`,
                status: 'unread',
              });
              toastMsg = {
                message:
                  shortfall > 0
                    ? `بيعت ${pledgedLandsCountAr(soldCount)} بقيمة الأرض والمبنى ${proceeds} ذهب\nوسُدّد الدين من ثمنها`
                    : `بيعت ${pledgedLandsCountAr(soldCount)} بقيمة الأرض والمبنى ${proceeds} ذهب:\nسُدّد القرض الحسن وبقي لك فائض ${surplus} ذهب`,
                tone: 'warning',
              };
            }
          }
          // Otherwise: pledged land remains but the bank's gold could
          // not cover its price this month — the loan stays active at
          // the default threshold and the sale retries next month.
          // No confiscation ever happens in the meantime.
        }
      }
    }
  }

  // 2. People's Bank monthly bourse trading (B3) — settled against Palace of the People via transferGold
  const trades: string[] = [];
  for (const res of TRADED_RESOURCES) {
    const base = BASE_BUY_PRICES[res];
    if (typeof base !== 'number') continue;
    const price = input.prices[res] ?? base;
    const currentPortfolio = goldSlice.peoplesBank.portfolio[res] ?? 0;
    const buyThreshold = BANK_BUY_AT * base;
    const sellThreshold = BANK_SELL_AT * base;

    // V3.1072: buy only the room left under the portfolio cap —
    // the old gate (current < cap) then added a full lot, so
    // 450 + 100 = 550 broke the 500 cap. Paying only for the
    // units actually received keeps value conserved.
    const buyUnits = Math.min(BANK_TRADE_UNITS, BANK_PORTFOLIO_CAP - currentPortfolio);
    if (
      price <= buyThreshold &&
      buyUnits > 0 &&
      goldSlice.peoplesBank.gold + (goldSlice.peoplesBank.silver ?? 0) / 100 - (buyUnits * price) / 100 > BANK_RESERVE_FLOOR
    ) {
      const cost = buyUnits * price;
      const tx = transferSilverExact(goldSlice, {
        from: 'bank',
        to: 'palace',
        amountSilver: cost,
        kind: 'trade',
        // V3.1924: trade quantity names «وحدة» (oblique dual
        // after the verbal noun) like sibling quantity faces;
        // it printed bare («شراء بنك الشعب 2 السمك»).
        labelAr: `شراء بنك الشعب ${unitsObjectCountAr(buyUnits)} ${nameOrFallbackAr(STRINGS.resources[res], 'resource')}`,
        exact: true,
      });
      if (tx.ok) {
        goldSlice = {
          ...tx.state,
          peoplesBank: {
            ...tx.state.peoplesBank,
            portfolio: {
              ...tx.state.peoplesBank.portfolio,
              [res]: currentPortfolio + buyUnits,
            },
          },
        };
        dailyBought[res] = (dailyBought[res] ?? 0) + buyUnits;
        trades.push(`اشترى ${unitsObjectCountAr(buyUnits)} ${nameOrFallbackAr(STRINGS.resources[res], 'resource')}`);
      }
    } else if (price >= sellThreshold && currentPortfolio >= BANK_TRADE_UNITS) {
      const unitSell = Math.max(0.5, Math.floor(price * 0.7 * 2) / 2); // silver
      const maxUnitsByPalace =
        unitSell > 0
          ? Math.floor(((goldSlice.palaceOfPeople.gold * 100) + (goldSlice.palaceOfPeople.silver ?? 0)) / unitSell)
          : BANK_TRADE_UNITS;
      const unitsToSell = Math.min(
        BANK_TRADE_UNITS,
        currentPortfolio,
        maxUnitsByPalace
      );
      if (unitsToSell > 0) {
        const proceeds = unitsToSell * unitSell;
        let settledOk = true;
        if (proceeds > 0) {
          const tx = transferSilverExact(goldSlice, {
            from: 'palace',
            to: 'bank',
            amountSilver: proceeds,
            kind: 'trade',
            labelAr: `بيع بنك الشعب ${unitsObjectCountAr(unitsToSell)} ${nameOrFallbackAr(STRINGS.resources[res], 'resource')}`,
            exact: true,
          });
          settledOk = tx.ok;
          if (tx.ok) {
            goldSlice = tx.state;
          }
        }
        if (settledOk) {
          goldSlice = {
            ...goldSlice,
            peoplesBank: {
              ...goldSlice.peoplesBank,
              portfolio: {
                ...goldSlice.peoplesBank.portfolio,
                [res]: currentPortfolio - unitsToSell,
              },
            },
          };
          dailySold[res] = (dailySold[res] ?? 0) + unitsToSell;
          trades.push(`باع ${unitsObjectCountAr(unitsToSell)} ${nameOrFallbackAr(STRINGS.resources[res], 'resource')}`);
        }
      }
    }
  }

  gold = goldSlice.gold;
  palaceOfPeople = goldSlice.palaceOfPeople;
  peoplesBank = { ...goldSlice.peoplesBank };

  if (trades.length > 0) {
    // V3.820: each trade its own visual line (joined line ran past
    // 12 words with five trades, far more with a full month).
    peoplesBank.lastTradeAr = trades.join('\n');
    if (input.isOffline) {
      offlineStats.bankTradesCount += trades.length;
    }
  } else {
    peoplesBank.lastTradeAr = 'لم يتداول هذا الشهر';
  }

  // 3. People's Bank scoreboard check (B3)
  const netWorth = computePeoplesBankNetWorth(
    peoplesBank,
    cubes,
    input.prices,
    input.totalMonths
  );
  if (netWorth > 3 * Math.max(1, gold)) {
    if (
      lastBankNetWorthWarnMonth === 0 ||
      // V3.480: a stamp ahead of the processed month is
      // impossible honestly (cleanWarnMonth); it must not
      // silence the fax — the honest 3-month cooldown stands.
      lastBankNetWorthWarnMonth > input.totalMonths ||
      input.totalMonths - lastBankNetWorthWarnMonth >= 3
    ) {
      officeFaxes.push({
        id: `fax-bankwarn-${input.totalMonths}`,
        month: input.totalMonths,
        office: 'bank',
        textAr: `ثروة بنك الشعب (${formatGoldAmountAr(netWorth)}) تجاوزت 3 أضعاف خزنتك\n— بنك الشعب يتفوّق عليك`,
        status: 'unread',
      });
      lastBankNetWorthWarnMonth = input.totalMonths;
    }
  }

  return {
    cubes,
    gold,
    treasurySilver: goldSlice.treasurySilver ?? 0,
    palaceOfPeople,
    bankTrust,
    bankLoans,
    peoplesBank,
    dailyBought,
    dailySold,
    lastBankNetWorthWarnMonth,
    ledgerItems,
    officeFaxes,
    toastMsg,
    offlineStats,
  };
}

// ============================================================================
// B2 & B3. REDUCER ACTIONS: TAKE_LOAN, REPAY_LOAN_FULL, BUYBACK_CUBE
// ============================================================================
/**
 * V3.297 — the actual reason one chosen plot cannot secure the
 * People's Palace qard hasan, in the same exclusion order as
 * isEligibleCollateralCube. Display only: eligibility itself is
 * unchanged, and a null answer means the plot is eligible.
 */
export function collateralIneligibleReasonAr(
  state: GameState,
  cubeId: number
): string | null {
  const cube = state.cubes[cubeId];
  if (!cube) return 'الأرض المختارة مش موجودة — شيلها واختار أرض ملكك تنفع للرهن';
  const title = landDisplayNameAr(cube); // owner 12:16: real land name, never land+number
  const palace = findPalaceCube(state.cubes);
  const palaceCubeId = palace ? palace.id : null;
  const campCubeId = state.camp?.cubeId ?? null;
  const embassyCubeIds =
    state.embassyPlots && state.embassyPlots.length > 0
      ? new Set(state.embassyPlots.map((plot) => plot.cubeId))
      : undefined;
  const shareCubeIds = new Set(
    (state.assetShares ?? []).map((r) => r.cubeId));
  if (isEligibleCollateralCube(state.cubes, cube, palaceCubeId, campCubeId, embassyCubeIds, shareCubeIds)) {
    return null;
  }
  if (cube.owner !== 'player') return `${title} مش ملكك — اختار أرض ملكك للرهن`;
  const themes = [cube.themeId, cube.secondThemeId];
  if (themes.includes('palace') || cube.id === palaceCubeId) return `${title} عليها قصر الملك — القصر ما يترهنش، اختار أرض تانية`;
  if (themes.includes('diamond_shop') || themes.includes('signal_tower')) return `${title} عليها معلم ملكي ما يترهنش — اختار أرض تانية`;
  if (themes.includes('cemetery')) return `${title} عليها مقبرة — المقابر ما تترهنش، اختار أرض تانية`;
  if (cubeHasResidenceRight(cube)) return `${title} عليها حق سكن محمي — ما تنفعش للرهن،\nاختار أرض تانية`;
  if (cube.id === campCubeId) return `${title} عليها المعسكر — ما ينفعش للرهن، اختار أرض تانية`;
  if (embassyCubeIds?.has(cube.id)) return `${title} أرض سفارة — ما تنفعش للرهن، اختار أرض تانية`;
  if (shareCubeIds.has(cube.id)) return `${title} تركة ورثة بأنصبة —\nما تنفعش للرهن، اختار أرض تانية`;
  if (cube.privateOwnerId != null) return `${title} ملك مواطن مش ملكك — اختار أرض ملكك للرهن`;
  if (cube.collateralLoanId != null) return `${title} مرهونة أصلًا — حرّرها الأول أو اختار أرض تانية`;
  if (cube.isRocky && cube.themeId === null && cube.secondThemeId === null) return `${title} أرض صخرية فاضية — ما تنفعش للرهن، اختار أرض تانية`;
  return `${title} ما تنفعش للرهن — شيلها واختار أرض ملكك\nفاضية من الرهن`;
}

export function executeTakeLoan(
  state: GameState,
  action: {
    principal: number;
    termMonths: 3 | 6 | 12;
    collateralCubeIds: number[];
  }
): { state: GameState; success: boolean; errorAr?: string } {
  const principal = Math.floor(action.principal);
  const maxLoanVal = getMaxLoan(state.bankTrust);

  if (principal < MIN_LOAN) {
    return {
      state,
      success: false,
      errorAr: `أقل قرض حسن بقصر الشعب ${MIN_LOAN} ذهب؛ زوّد ${MIN_LOAN - principal} ذهب`,
    };
  }
  if (principal > maxLoanVal) {
    return {
      state,
      success: false,
      errorAr: `أكبر قرض حسن دلوقتي ${maxLoanVal} ذهب، ثقتك ${Math.max(0, Math.min(100, Math.floor(state.bankTrust)))}٪: قلّل ${principal - maxLoanVal} ذهب`,
    };
  }
  if (!LOAN_TERMS.includes(action.termMonths as any)) {
    return {
      state,
      success: false,
      // V3.1869: each term names its months; line stays under 12 words.
      errorAr: `المدة ${LOAN_TERMS.map(monthsCountAr).join(' أو ')} — اختار واحدة`,
    };
  }
  const activeLoan = state.bankLoans.find((l) => l.status === 'active');
  if (activeLoan) {
    const remaining = Math.max(0, activeLoan.repayable - activeLoan.paidSoFar);
    return {
      state,
      success: false,
      errorAr: `عندك قرض حسن قائم من قصر الشعب،\nباقي منه ${remaining} ذهب — سدّده الأول قبل قرض\nجديد`,
    };
  }
  if (!Array.isArray(action.collateralCubeIds) || action.collateralCubeIds.length === 0) {
    return {
      state,
      success: false,
      errorAr: `اختار أرض ملكك للرهن قيمتها ${principal} ذهب على الأقل\nقبل طلب القرض الحسن`,
    };
  }
  const uniqueIds = new Set(action.collateralCubeIds);
  if (uniqueIds.size !== action.collateralCubeIds.length) {
    return {
      state,
      success: false,
      errorAr: 'في أرض مختارة أكتر من مرة للرهن — سيب\nكل أرض مرة واحدة بس',
    };
  }

  const palace = findPalaceCube(state.cubes);
  const palaceCubeId = palace ? palace.id : null;

  const campCubeId = state.camp?.cubeId ?? null;
  const embassyCubeIds =
    state.embassyPlots && state.embassyPlots.length > 0
      ? new Set(state.embassyPlots.map((p) => p.cubeId))
      : undefined;
  const shareCubeIds = new Set(
    (state.assetShares ?? []).map((r) => r.cubeId));
  let collateralTotalValue = 0;
  for (const cid of action.collateralCubeIds) {
    const cube = state.cubes[cid];
    if (
      !cube ||
      !isEligibleCollateralCube(
        state.cubes,
        cube,
        palaceCubeId,
        campCubeId,
        embassyCubeIds,
        shareCubeIds
      )
    ) {
      return {
        state,
        success: false,
        errorAr: collateralIneligibleReasonAr(state, cid) ?? 'أرض من المختارة ما تنفعش للرهن — شيلها واختار\nأرض ملكك فاضية من الرهن',
      };
    }
    collateralTotalValue += getCollateralCubeValue(
      state.cubes,
      cube,
      state.prices
    );
  }

  if (collateralTotalValue < principal) {
    return {
      state,
      success: false,
      errorAr: `قيمة الأرض المختارة للرهن ${collateralTotalValue} ذهب،\nوالقرض ${principal} ذهب — ناقص رهن بقيمة ${principal - collateralTotalValue} ذهب،\nاختار أرض تانية أو قلّل القرض`,
    };
  }
  if (state.palaceOfPeople.gold < principal) {
    const palaceGold = Math.max(0, Math.floor(state.palaceOfPeople.gold));
    const palaceTotal = Math.max(0, state.palaceOfPeople.gold)
      + (state.palaceOfPeople.silver ?? 0) / 100;
    return {
      state,
      success: false,
      errorAr: palaceGold >= MIN_LOAN
        ? `ذهب قصر الشعب ${formatGoldAmountAr(palaceTotal)}،\nوالقرض ${principal} ذهب — ناقص ${formatGoldAmountAr(principal - palaceTotal)}،\nقلّل القرض لـ${palaceGold} ذهب أو استنى ذهب القصر يزيد`
        : `ذهب قصر الشعب ${formatGoldAmountAr(palaceTotal)}،\nوأقل قرض حسن ${MIN_LOAN} ذهب — ناقص ${formatGoldAmountAr(MIN_LOAN - palaceTotal)}\nاستنى ذهب القصر يزيد على الأقل`,
    };
  }

  const loanId = `loan-${state.totalMonths}-${Date.now()}`;
  // Qard hasan: the obligation is the principal itself — no
  // increase is written into the contract at signing or ever after.
  const repayable = computeRepayable(principal);
  const newLoan: BankLoan = {
    id: loanId,
    principal,
    repayable,
    paidSoFar: 0,
    termMonths: action.termMonths,
    monthsElapsed: 0,
    missedCount: 0,
    deferredDue: 0,
    collateralCubeIds: [...action.collateralCubeIds],
    status: 'active',
    startMonth: state.totalMonths,
  };

  const nextCubes = state.cubes.map((c) =>
    uniqueIds.has(c.id) ? { ...c, collateralLoanId: loanId } : c
  );

  const tx = transferGold(state, {
    from: 'palace',
    to: 'treasury',
    amount: principal,
    kind: 'trade',
    labelAr: 'قرض حسن من قصر الشعب',
    exact: true,
  });
  if (!tx.ok) {
    const palaceTotal = Math.max(0, state.palaceOfPeople.gold)
      + (state.palaceOfPeople.silver ?? 0) / 100;
    return {
      state,
      success: false,
      errorAr: `ذهب قصر الشعب ${formatGoldAmountAr(palaceTotal)} ما كفاش\nقرض ${principal} ذهب — قلّل القرض\nأو استنى ذهب القصر يزيد\nناقص ${formatGoldAmountAr(Math.max(0, principal - palaceTotal))}`,
    };
  }

  return {
    state: {
      ...tx.state,
      cubes: nextCubes,
      bankLoans: [...state.bankLoans, newLoan],
    },
    success: true,
  };
}

export function executeRepayLoanFull(state: GameState): {
  state: GameState;
  success: boolean;
  errorAr?: string;
} {
  const activeLoan = state.bankLoans.find((l) => l.status === 'active');
  if (!activeLoan) {
    return { state, success: false, errorAr: 'مفيش قرض حسن قائم من قصر الشعب تدفعه دلوقتي' };
  }

  const remaining = activeLoan.repayable - activeLoan.paidSoFar;
  // V3.1613: silver may already cover a fractional remaining while
  // whole gold does not — name the blocker, never a negative amount.
  const treasuryExact = treasuryExactGold(state.gold, state.treasurySilver);
  const loanShortfall = remaining - treasuryExact;
  const loanShortfallAr =
    `باقي القرض الحسن لقصر الشعب ${formatGoldAmountAr(remaining)}،\n` +
    `وذهبك ${formatGoldAmountAr(treasuryExact)} — ` +
    (loanShortfall > 0
      ? `ناقصك ${formatGoldAmountAr(loanShortfall)} عشان تدفع\nالكل`
      : 'السداد بذهب كامل، زوّد ذهبك');
  if (state.gold < remaining) {
    return {
      state,
      success: false,
      errorAr: loanShortfallAr,
    };
  }

  const collateralSet = new Set(activeLoan.collateralCubeIds);
  const nextCubes = state.cubes.map((c) =>
    collateralSet.has(c.id) && c.collateralLoanId === activeLoan.id
      ? { ...c, collateralLoanId: null }
      : c
  );

  const updatedLoans = state.bankLoans.map((l) =>
    l.id === activeLoan.id
      ? {
          ...l,
          paidSoFar: l.repayable,
          status: 'repaid' as const,
          deferredDue: 0,
        }
      : l
  );

  let nextState = state;
  if (remaining > 0) {
    const tx = transferGold(state, {
      from: 'treasury',
      to: 'palace',
      amount: remaining,
      kind: 'trade',
      labelAr: 'سداد كامل مبكر للقرض الحسن',
      exact: true,
    });
    if (!tx.ok) {
      return {
      state,
      success: false,
      errorAr: loanShortfallAr,
    };
    }
    nextState = tx.state;
  }

  return {
    state: {
      ...nextState,
      cubes: nextCubes,
      bankTrust: Math.min(100, state.bankTrust + TRUST_DELTA_REPAID),
      bankLoans: updatedLoans,
    },
    success: true,
  };
}

export function executeBuybackCube(
  state: GameState,
  cubeId: number
): { state: GameState; success: boolean; errorAr?: string } {
  const cube = state.cubes[cubeId];
  if (!cube || cube.owner !== 'bank') {
    return {
      state,
      success: false,
      errorAr: 'الأرض دي مش عند بنك الشعب دلوقتي — الاسترداد\nبس لأرض اشتراها البنك بعد تعثر قرض حسن',
    };
  }

  const askPrice = getBankCubeAskPrice(state.cubes, cube, state.totalMonths, state.prices);
  // V3.1613: same whole-gold shortfall face as the qard repay above.
  const treasuryExact = treasuryExactGold(state.gold, state.treasurySilver);
  const buybackShortfall = askPrice - treasuryExact;
  const buybackShortfallAr =
    `سعر استرداد الأرض من بنك الشعب ${askPrice} ذهب،\n` +
    `وذهبك ${formatGoldAmountAr(treasuryExact)} — ` +
    (buybackShortfall > 0
      ? `ناقصك ${formatGoldAmountAr(buybackShortfall)}`
      : 'الاسترداد بذهب كامل، زوّد ذهبك');
  if (state.gold < askPrice) {
    return {
      state,
      success: false,
      errorAr: buybackShortfallAr,
    };
  }

  const nextCubes = state.cubes.map((c) =>
    c.id === cubeId
      ? {
          ...c,
          owner: 'player' as const,
          collateralLoanId: null,
          bankSeizedMonth: null,
          bankAskPrice: null,
        }
      : c
  );

  const tx = transferGold(state, {
    from: 'treasury',
    to: 'bank',
    amount: askPrice,
    kind: 'land',
    labelAr: 'استرداد أرض من بنك الشعب',
    exact: true,
  });
  if (!tx.ok) {
    return {
      state,
      success: false,
      errorAr: buybackShortfallAr,
    };
  }

  return {
    state: {
      ...tx.state,
      cubes: nextCubes,
    },
    success: true,
  };
}
