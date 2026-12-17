import {
  GRAND_MARKET_SELL_BONUS,
  SELL_PRICE_RATIO,
  TRADE_BATCH_QUANTITIES,
  TRADE_OFFICE_BUY_DISCOUNT,
  TRADED_RESOURCES,
} from './constants';
import { playerLevelFromState } from './personalGoals';
import { formatSilverAr } from './silver';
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
  const treasurySilver =
    Math.max(0, Math.floor(state.gold)) * 100 +
    Math.max(0, Math.floor(state.treasurySilver ?? 0));
  const palaceSilver =
    Math.max(0, Math.floor(state.palaceOfPeople.gold)) * 100 +
    Math.max(0, Math.floor(state.palaceOfPeople.silver ?? 0));
  const book = state.bourseReceipts;
  const hasTradeOffice = state.cubes.some(
    (c) => c.owner === 'player' &&
      (c.themeId === 'trade_office' || c.secondThemeId === 'trade_office')
  );
  const hasGrandMarket = state.cubes.some(
    (c) => c.owner === 'player' &&
      (c.themeId === 'grand_market' || c.secondThemeId === 'grand_market')
  );
  const sellPct = Math.round(SELL_PRICE_RATIO * 100);
  const linesAr: string[] = [
    `السعر: ${TRADED_RESOURCES.length} سلعة بأسعار فضة حية، وسعر البيع ${sellPct}٪ من سعر الشراء${hasGrandMarket ? ` وسوق المدينة عندك بيرفع البيع ${Math.round(GRAND_MARKET_SELL_BONUS * 100)}٪ فوقه` : `، وسوق المدينة لو اتبنى يرفع البيع ${Math.round(GRAND_MARKET_SELL_BONUS * 100)}٪ فوقه`}${hasTradeOffice ? `، ومكتب التجارة عندك بيخفض الشراء ${Math.round(TRADE_OFFICE_BUY_DISCOUNT * 100)}٪` : `، ومكتب التجارة لو اتبنى يخفض الشراء ${Math.round(TRADE_OFFICE_BUY_DISCOUNT * 100)}٪`}. مؤشر الغلاء دلوقتي ${state.inflationIndex}.`,
    `حركة السعر: الصفقة بتتنفذ بسعر ما قبلها، وبعدها في نفس الثانية ضغطها بيحرك السعر على قد صافي الطلب والعرض وندرة المخزون، وآخر اليوم تسوية تانية بصافي طلبات اليوم — مفيش حد لحجم التداول، والسقف الوحيد سقف أمان ضد التزوير.`,
    `الصفقة: أزرار ${TRADE_BATCH_QUANTITIES.join(' و')} وأقصى، والشراء من ذهب الخزينة وفضتها (${formatSilverAr(treasurySilver)} مع بعض) للمخزن المركزي بس وبيقف عند مكان التخزين الفاضي، والبيع من مخزون المخزن بس. التنفيذ فوري وبيتسجل بإيصال، ولو المكان أو صندوق القصر ما كفاش الكمية المطلوبة التنفيذ جزئي وبيتقال لك اتنفذ كام من كام.`,
    `المصدر: فضة الشراء بتروح لصندوق قصر الشعب، وفضة البيع بتيجي منه — وعنده دلوقتي ${formatSilverAr(palaceSilver)} مع بعض، فلو أقل من تمن بيعك البيع بيتنفذ جزئي على قد اللي معاه. البضاعة اللي تشتريها بتدخل مخزنك من غير بائع مسمى ولا مخزون مقابل مثبت — دي مش سوق اللاعبين، وسوق اللاعبين مكانه لوحده.`,
    `اليوم والسجل: اشتريت ${boughtToday} وبعت ${soldToday} وحدة النهاردة في كل السلع، ودفتر الإيصالات مسجل ${book?.totalDeals ?? 0} صفقة لحظية بمجموع ${book?.totalQty ?? 0} وحدة و${book?.totalSilver ?? 0} فضة من أول التسجيل. مفيش رسم صفقة بيروح لصندوق المهام دلوقتي.`,
    isWorldBourse
      ? `بورصة العالم: اللي شايفه آخر سعر عالم محفوظ، وصفقتك نفسها بتتسوى في مملكتك بس — مش بتسجل حجمها في بورصة العالم ومش بتحرك سعر العالم دلوقتي. مستواك الفعّال ${level} والبورصة بتفتح من المستوى 2، وفتح الشاشة لوحده ما بيبيعش ولا بيشتري.`
      : `دي بورصة مملكتك: أسعارها من صفقات مملكتك وسلاسلها ومحلاتها، مش سعر عالم ولا سوق لاعبين. مستواك الفعّال ${level} والبورصة بتفتح من المستوى 2، وفتح الشاشة لوحده ما بيبيعش ولا بيشتري.`,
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
