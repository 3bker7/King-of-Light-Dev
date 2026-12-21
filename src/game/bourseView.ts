import {
  GRAND_MARKET_SELL_BONUS,
  SELL_PRICE_RATIO,
  TRADE_BATCH_QUANTITIES,
  TRADE_OFFICE_BUY_DISCOUNT,
  TRADED_RESOURCES,
} from './constants';
import { getEffectiveBuyPrice, getSellPrice } from './economy';
import { playerLevelFromState } from './personalGoals';
import { formatSilverAr } from './silver';
import { countedVerbAr, dealsCountAr, goodsCountAr, pointsCountAr, unitsCountAr, unitsObjectCountAr } from './countNounAr';
import type { GameState } from './types';

// ── V3.333 bourse price/deal/source honesty ───────────────────────
// One view over the same state the bourse panel reads: the traded
// goods and their live silver prices, today's bought/sold volumes,
// the receipt book aggregates, and the two purses a king's trade
// actually settles between (treasury and People's Palace). It
// declares the limits the numbers alone hide: a buy's silver goes
// to the People's Palace and the goods land in the central
// warehouse with NO named seller and NO proven counterpart stock —
// this is not the player market; a sell is paid by the People's
// Palace fund, so a short palace fills the sale only in part; a
// buy stops at the storage room left; the price moves in the same
// second after the deal settles at the pre-deal price, and the
// daily rollover settles the day's net demand again; the world
// panel shows the last saved world price while the deal itself
// settles locally and records no world volume. No numbers changed.
export interface BoursePriceDealSourceView {
  titleAr: string;
  linesAr: string[];
  level: number;
  resourceCount: number;
  boughtToday: number;
  soldToday: number;
  treasurySilver: number;
  palaceSilver: number;
  totalDeals: number;
  totalQty: number;
  totalSilver: number;
  hasTradeOffice: boolean;
  hasGrandMarket: boolean;
  isWorldBourse: boolean;
}

/** V3.1626: one exact purse reader for the bourse face and its
 * buy/sell limits — whole gold plus the half-silver remainder,
 * forged silver clamped at 99.5, NaN/negative read zero so raw
 * silver can neither invent gold nor hide a real treasury. */
export function boursePurseSilver(
  gold: number, silver: number | undefined
): number {
  const whole = Number.isFinite(gold) ? Math.max(0, Math.floor(gold)) : 0;
  const rest = typeof silver === 'number' && Number.isFinite(silver)
    ? Math.min(99.5, Math.max(0, Math.round(silver * 2) / 2))
    : 0;
  return whole * 100 + rest;
}

/** Units a purse truly affords at a silver unit price. */
export function bourseAffordableUnits(
  gold: number, silver: number | undefined, priceSilver: number
): number {
  if (!(priceSilver > 0) || !Number.isFinite(priceSilver)) return 0;
  return Math.floor(boursePurseSilver(gold, silver) / priceSilver);
}

/** V3.1627: cash behind a shop's standing bourse requests — the
 *  treasury purse or the citizen owner's purse, read exactly like
 *  every other bourse purse. Raw silver here invented shop buying
 *  power (forged), poisoned requests (NaN) or hid real gold
 *  (negative); unknown owners hold no cash. */
export function bourseCashSilverOf(state: GameState, owner: string): number {
  if (owner === 'treasury') {
    return boursePurseSilver(state.gold, state.treasurySilver);
  }
  const c = state.citizens.find((x) => x.id === owner);
  return c ? boursePurseSilver(c.wealth, c.wageSilver) : 0;
}

export function boursePriceDealSourceView(
  state: GameState,
  isWorldBourse = false
): BoursePriceDealSourceView {
  const level = playerLevelFromState(state);
  const boughtToday = TRADED_RESOURCES.reduce(
    (sum, r) => sum + Math.max(0, Math.floor(state.dailyBought[r] ?? 0)),
    0
  );
  const soldToday = TRADED_RESOURCES.reduce(
    (sum, r) => sum + Math.max(0, Math.floor(state.dailySold[r] ?? 0)),
    0
  );
  // V3.1524: purses settle in half-silver steps — keep the half,
  // forged purse clamped under one gold like every silver remainder.
  // V3.1626: NaN silver/gold read zero, never poison the purse.
  const treasurySilver = boursePurseSilver(state.gold, state.treasurySilver);
  const palaceSilver = boursePurseSilver(
    state.palaceOfPeople.gold, state.palaceOfPeople.silver);
  const book = state.bourseReceipts;
  // V3.1317: same working definition as the price engine — a
  // stopped or unstaffed office/market grants no discount/bonus,
  // so the panel must not claim one.
  const hasTradeOffice =
    getEffectiveBuyPrice(100, state.cubes, state.citizens) < 100;
  const hasGrandMarket =
    getSellPrice(100, state.cubes, state.citizens) > getSellPrice(100);
  const degradedTheme = (themeId: string) => state.cubes.some(
    (c) => c.owner === 'player' && c.degraded &&
      (c.themeId === themeId || c.secondThemeId === themeId)
  );
  const sellPct = Math.round(SELL_PRICE_RATIO * 100);
  const linesAr: string[] = [
    `${goodsCountAr(TRADED_RESOURCES.length)} بأسعار فضة حية.`,
    `سعر البيع ${sellPct}٪ من الشراء.`,
    hasGrandMarket
      ? `سوق المدينة يرفع البيع ${Math.round(GRAND_MARKET_SELL_BONUS * 100)}٪.`
      : degradedTheme('grand_market')
        ? 'سوق المدينة متوقف صيانة — بلا مكافأة.'
        : `سوق المدينة شغال بطاقمه: +${Math.round(GRAND_MARKET_SELL_BONUS * 100)}٪ بيع.`,
    hasTradeOffice
      ? `مكتب التجارة يخفض الشراء ${Math.round(TRADE_OFFICE_BUY_DISCOUNT * 100)}٪.`
      : degradedTheme('trade_office')
        ? 'مكتب التجارة متوقف صيانة — بلا خصم.'
        : `مكتب التجارة شغال بطاقمه: -${Math.round(TRADE_OFFICE_BUY_DISCOUNT * 100)}٪ شراء.`,
    `الغلاء دلوقتي ${pointsCountAr(state.inflationIndex)}.`,
    'الصفقة بسعر ما قبلها.',
    'ضغطها يحرك السعر نفس الثانية.',
    'حسب صافي الطلب والعرض والندرة.',
    'آخر اليوم: حساب طلب اليوم وعرضه.',
    'مفيش حد لحجم التداول.',
    'السقف الوحيد: أمان ضد التزوير.',
    `أزرار ${TRADE_BATCH_QUANTITIES.join(' و')} وأقصى.`,
    `الشراء من الخزينة: ${formatSilverAr(treasurySilver)}.`,
    'البضاعة للمخزن المركزي بس.',
    'يقف عند مكان التخزين الفاضي.',
    'البيع من مخزون المخزن بس.',
    'التنفيذ فوري وبإيصال.',
    'نقص المكان أو الصندوق: تنفيذ جزئي.',
    'وبيتقال اتنفذ كام من كام.',
    'فضة الشراء لقصر الشعب.',
    'فضة البيع من قصر الشعب.',
    `عنده دلوقتي ${formatSilverAr(palaceSilver)}.`,
    'أقل من تمنك: بيع جزئي.',
    'مشترياتك بلا بائع مسمى.',
    'ولا مخزون مقابل معروف.',
    'دي مش سوق اللاعبين.',
    'سوق اللاعبين مكانه لوحده.',
    `اليوم: اشتريت ${unitsObjectCountAr(boughtToday)} · بعت ${unitsObjectCountAr(soldToday)}.`,
    `${countedVerbAr(book?.totalDeals ?? 0, 'الإيصال', 'الإيصالان', 'الإيصالات')}: ${dealsCountAr(book?.totalDeals ?? 0)}.`,
    `${countedVerbAr(book?.totalDeals ?? 0, 'مجموعه', 'مجموعهما', 'مجموعها')} ${unitsCountAr(book?.totalQty ?? 0)}.`,
    // V3.1561: receipt totals accumulate exact half-silver deal
    // prices past one gold — name gold and silver, not raw silver.
    `و${formatSilverAr(book?.totalSilver ?? 0)} مسجلة.`,
    'مفيش رسم صفقة دلوقتي.',
    ...(isWorldBourse
      ? [
          'المعروض: آخر سعر عالم محفوظ.',
          'صفقتك تتسوى بمملكتك بس.',
          'مش بتسجل حجمًا عالميًا.',
          'ومش بتحرك سعر العالم.',
        ]
      : [
          'دي بورصة مملكتك.',
          'أسعارها من صفقاتها وسلاسلها ومحلاتها.',
          'مش سعر عالم ولا لاعبين.',
        ]),
    `الأعلى من مستوييك ${level}.`,
    'البورصة تفتح من المستوى 2.',
    'فتح الشاشة ما بيبيعش ولا يشتري.',
  ];
  return {
    titleAr: 'البورصة — سعر وصفقة ومصدر',
    linesAr,
    level,
    resourceCount: TRADED_RESOURCES.length,
    boughtToday,
    soldToday,
    treasurySilver,
    palaceSilver,
    totalDeals: book?.totalDeals ?? 0,
    totalQty: book?.totalQty ?? 0,
    totalSilver: book?.totalSilver ?? 0,
    hasTradeOffice,
    hasGrandMarket,
    isWorldBourse,
  };
}

// ── V3.1474 buy batch limit honesty ───────────────────────────────
// The buy row is +1 / +10 / max (TRADE_BATCH_QUANTITIES). When
// gold+silver affords only 1-9 units, +10 sits disabled with no
// explanation: the zero-buy line covers maxBuy<=0 and the storage
// line covers storageRoom<affordableBuy, but the money-limited
// partial case said nothing. Name the real affordable count then;
// stay silent when +10 is reachable, when nothing is affordable
// (already explained), and when storage is the limiter (the
// storage line already speaks). A money/storage tie still speaks,
// because the storage line needs storageRoom<affordableBuy.
export function bourseBuyBatchLimitLineAr(
  maxBuy: number,
  affordableBuy: number,
  storageRoom: number
): string | null {
  const batch = Math.max(...TRADE_BATCH_QUANTITIES);
  if (maxBuy <= 0 || maxBuy >= batch) return null;
  if (affordableBuy > storageRoom) return null;
  return `ذهبك وفضتك يكفيان ${unitsCountAr(maxBuy)} بس دلوقتي`;
}

// ── V3.1476 sell batch limit honesty ──────────────────────────────
// Mirror of the buy side: when stock is only 1-9 units, -10 sits
// disabled with no explanation: the no-sell line covers
// maxSell<=0 and the palace line covers palaceMaxSell<maxSell,
// but the stock-limited partial case said nothing. Name the real
// stock count then; stay silent when -10 is reachable, when
// nothing can sell (already explained), and when the palace fund
// is the limiter (its line already speaks). A stock/palace tie
// still speaks, because the palace line needs palaceMaxSell<maxSell.
export function bourseSellBatchLimitLineAr(
  maxSell: number,
  palaceMaxSell: number
): string | null {
  const batch = Math.max(...TRADE_BATCH_QUANTITIES);
  if (maxSell <= 0 || maxSell >= batch) return null;
  if (palaceMaxSell < maxSell) return null;
  return `مخزونك من السلعة دي ${unitsCountAr(maxSell)} بس دلوقتي`;
}
