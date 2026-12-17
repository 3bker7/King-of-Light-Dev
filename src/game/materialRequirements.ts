// V3.323 — materials required/missing/route honesty. One view the
// material card renders for every building: what is required, what
// the central warehouse actually holds, what is missing, and what
// each of the four routes really does and does not guarantee.
// Materials bind only from level 2 and are deducted only on a
// successful placement; a covered material has no missing quantity
// and opens no purchase routes. The producer route only navigates
// to that building, the bourse route settles instantly into the
// warehouse against treasury silver paid to the palace (no named
// seller or stock counterparty is proven), a market request escrows
// silver and fulfils only from a real local private store, and an
// alliance request is recorded only awaiting the ally. No numbers
// or material logic changed.
import { MATERIAL_PRODUCER_THEME, THEMES, getStorageHeadroom } from './constants';
import { getEffectiveBuyPrice } from './economy';
import { STRINGS } from './strings';
import { formatSilverAr } from './silver';
import type {
  Cube,
  MaterialRequest,
  PriceMap,
  ThemeId,
  TradedResourceKey,
  Warehouse,
} from './types';

export interface MaterialRequirementEntry {
  resource: TradedResourceKey;
  needed: number;
  have: number;
  missing: number;
  covered: boolean;
  /** Exact bourse unit price in silver (may carry a half). */
  unitBuySilver: number;
  /** Exact bourse cost of the missing quantity. */
  buySilver: number;
  /** Request escrow: the engine rounds the unit price up front. */
  requestSilver: number;
  producer?: ThemeId;
  storageHeadroom: number;
  fitsStorage: boolean;
  openMarketRequests: number;
  openAllianceRequests: number;
  openEscrowSilver: number;
}

export interface MaterialRequirementsView {
  themeId: ThemeId;
  level: 1 | 2;
  bindsNow: boolean;
  entries: MaterialRequirementEntry[];
  requiredTypes: number;
  coveredTypes: number;
  missingTypes: number;
  missingUnits: number;
  totalBuySilver: number;
  totalRequestSilver: number;
  treasurySilver: number;
  canAffordBuyAll: boolean;
  fitsAllStorage: boolean;
  alliedCount: number;
  linesAr: string[];
}

const fmtSilver = (v: number) =>
  Number.isInteger(v) ? `${v}` : v.toFixed(1);

export function materialRequirementsView(input: {
  themeId: ThemeId;
  level: 1 | 2;
  isDeveloper?: boolean;
  warehouse: Warehouse;
  /** Treasury gold, may carry the silver remainder as a fraction. */
  gold: number;
  prices: PriceMap;
  cubes: Cube[];
  materialRequests?: MaterialRequest[];
  alliedCount?: number;
}): MaterialRequirementsView {
  const { themeId, level, warehouse, gold, prices, cubes } = input;
  const isDeveloper = input.isDeveloper ?? false;
  const bindsNow = level >= 2 || isDeveloper;
  const requests = input.materialRequests ?? [];
  const alliedCount = input.alliedCount ?? 0;
  const treasurySilver = Math.max(0, Math.round(gold * 100));

  const entries: MaterialRequirementEntry[] = (
    Object.entries(THEMES[themeId].materialCosts ?? {}) as Array<
      [TradedResourceKey, number]
    >
  )
    .filter(([, amt]) => amt > 0)
    .map(([resource, needed]) => {
      const have = warehouse[resource] ?? 0;
      const missing = Math.max(0, needed - have);
      const unitBuySilver = getEffectiveBuyPrice(prices[resource], cubes);
      const open = requests.filter(
        (r) => r.resource === resource && r.status === 'open'
      );
      const storageHeadroom = getStorageHeadroom(cubes, warehouse, resource);
      return {
        resource,
        needed,
        have,
        missing,
        covered: missing === 0,
        unitBuySilver,
        buySilver: unitBuySilver * missing,
        requestSilver: Math.max(1, Math.round(unitBuySilver)) * missing,
        producer: MATERIAL_PRODUCER_THEME[resource],
        storageHeadroom,
        fitsStorage: storageHeadroom >= missing,
        openMarketRequests: open.filter((r) => r.channel === 'market').length,
        openAllianceRequests: open.filter((r) => r.channel === 'alliance').length,
        openEscrowSilver: open.reduce((s, r) => s + r.escrowSilver, 0),
      };
    });

  const missingEntries = entries.filter((e) => e.missing > 0);
  const totalBuySilver = missingEntries.reduce((s, e) => s + e.buySilver, 0);
  const totalRequestSilver = missingEntries.reduce(
    (s, e) => s + e.requestSilver, 0);
  const missingUnits = missingEntries.reduce((s, e) => s + e.missing, 0);
  const fitsAllStorage = missingEntries.every((e) => e.fitsStorage);
  const openCount = entries.reduce(
    (s, e) => s + e.openMarketRequests + e.openAllianceRequests, 0);
  const openEscrow = entries.reduce((s, e) => s + e.openEscrowSilver, 0);
  const buildingName = STRINGS.themes[themeId].name;

  const linesAr: string[] = bindsNow
    ? [
        `مطلوب لبناء ${buildingName}: ${entries.length} نوع خامة، المغطى منها ${entries.length - missingEntries.length} والناقص ${missingEntries.length} نوع بمجموع ${missingUnits} وحدة.`,
        'المحسوب هو مخزن المملكة المركزي بس: خامات المحلات وبيوت المواطنين ما بتتحسبش هنا، والخامة بتتخصم عند الوضع الناجح على الأرض بس — اختيار المبنى أو فتح الطرق ما بيخصمش.',
        missingEntries.length === 0
          ? 'كل الخامات مغطاة: مفيش ناقص ومفيش طرق شراء لازمة، والضغط على خامة مغطاة بيأكد تغطيتها بس.'
          : `شراء الناقص كله من البورصة دلوقتي بـ${fmtSilver(totalBuySilver)} فضة، وخزينتك فيها ${formatSilverAr(treasurySilver)} بالذهب والفضة معًا${treasurySilver >= totalBuySilver ? ' — تكفي' : ' — ما تكفيش'}.`,
        'طريق البناء بيوديك لمبنى المنتج في قائمة البناء وبيجهزه لو مؤهل، مش بيبنيه ولا بيطلع الخامة فورًا: المنتج نفسه ممكن يكون مقفل أو ناقص ذهب أو خامات أو أرض أو عمال أو مدخلات، والإنتاج بياخد وقته.',
        'طريق البورصة بيسلّم في مخزنك فورًا وفضته بتروح لقصر الشعب، ومفيش بائع أو مخزون مقابل مسمى مثبت وراه؛ السعر المعروض لحظي وبيتحرك، والشراء بيقف عند سعة تخزين الخامة فلو المساحة ما تكفيش الناقص الزر بيقفل بدل شراء جزئي صامت.',
        'طلب السوق بيحجز ضمانه من خزينتك وقت النشر وبيتنفذ بس من مخزون محل خاص محلي يكفي الكمية كلها مرة واحدة ومساحة تخزين الخامة تستوعبها، وبيتعاد فحصه كل نبضة؛ النشر بيترفض قبل حجز الضمان لو المساحة ما تكفيش، ولو المخزن امتلأ بعد النشر الطلب بيستنى مفتوح بضمانه من غير تنفيذ فوق السعة. ده مش سوق اللاعبين المشترك ومفيش تاريخ تسليم مضمون، والإلغاء بيرجع الضمان كله.',
        alliedCount > 0
          ? `طلب التحالف بيتسجل عندك بضمان محجوز ومستني تنفيذ الحليف (${alliedCount})، ومفيش إرسال أو تسليم مضمون وراه؛ والإلغاء بيرجع الضمان كله.`
          : 'طلب التحالف مش بيتسجل من غير حليف: الزر بيفتح السفارات بس، من غير حجز ضمان ولا وعد تسليم.',
        ...(openCount > 0
          ? [`عندك ${openCount} طلب مفتوح على خامات المبنى ده بضمان محجوز ${openEscrow} فضة، والطلب المكرر لنفس الخامة في نفس الجهة بيترفض.`]
          : []),
      ]
    : [
        `خامات ${buildingName} دي مطلوبة من المستوى 2 بس: دلوقتي البناء من غيرها ومفيش خصم، والبطاقة للشرح ومتابعة اللي عندك في مخزن المملكة المركزي.`,
        `عندك دلوقتي ${entries.length - missingEntries.length} نوع مغطى من ${entries.length}، والناقص ${missingEntries.length} نوع بمجموع ${missingUnits} وحدة لو اتطلبت النهاردة.`,
        'من المستوى 2 الناقص بييجي بأربع طرق: بناء المنتج، شراء فوري من البورصة، طلب سوق بضمان من مخزون محلي خاص، أو طلب تحالف مسجل مستني الحليف — وكل طريق حدوده معلنة وقتها، ومفيش طريق بيضمن التسليم إلا الشراء الفوري.',
      ];

  return {
    themeId,
    level,
    bindsNow,
    entries,
    requiredTypes: entries.length,
    coveredTypes: entries.length - missingEntries.length,
    missingTypes: missingEntries.length,
    missingUnits,
    totalBuySilver,
    totalRequestSilver,
    treasurySilver,
    canAffordBuyAll: totalBuySilver > 0 && treasurySilver >= totalBuySilver,
    fitsAllStorage,
    alliedCount,
    linesAr,
  };
}
