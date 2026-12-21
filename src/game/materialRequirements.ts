// V3.487 detail-text slice 5: lines split under 12 words.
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
import {
  MATERIAL_PRODUCER_THEME, STORAGE_BASE_PER_GOOD, THEMES, getStorageHeadroom,
} from './constants';
import { getEffectiveBuyPrice } from './economy';
import { STRINGS } from './strings';
import { formatSilverAr } from './silver';
import {
  alliesCountAr, countedVerbAr, requestsCountAr, typesCountAr,
  typesObjectCountAr, unitsCountAr,
} from './countNounAr';
import type {
  Citizen,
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

// ── V3.1475 aggregate buy-all block honesty ────────────────────────
// The «اشترِ الناقص من البورصة» button disables when the treasury
// cannot cover the whole missing cost or storage cannot fit it,
// but its face showed only the total silver — the binding reason
// lived in the folded details or behind picking a chip. Name the
// real blocker on the card face: exact silver shortfall, storage
// not fitting, or both. Silent when buyable or nothing missing.
export function materialBuyAllBlockLineAr(view: {
  missingTypes: number;
  totalBuySilver: number;
  treasurySilver: number;
  canAffordBuyAll: boolean;
  fitsAllStorage: boolean;
}): string | null {
  if (view.missingTypes <= 0) return null;
  const moneyShort = !view.canAffordBuyAll;
  const storageShort = !view.fitsAllStorage;
  if (!moneyShort && !storageShort) return null;
  // V3.1554: the shortfall routinely passes one gold; name gold
  // and silver, never the raw silver count.
  const shortSilver = formatSilverAr(
    view.totalBuySilver - view.treasurySilver);
  if (moneyShort && storageShort) {
    return `ناقصك ${shortSilver} ومساحة التخزين ما تكفيش`;
  }
  if (moneyShort) {
    return `ناقصك ${shortSilver} عشان تشتري الناقص كله`;
  }
  return 'مساحة التخزين ما تكفيش الناقص كله دلوقتي';
}

export function materialRequirementsView(input: {
  themeId: ThemeId;
  level: 1 | 2;
  isDeveloper?: boolean;
  warehouse: Warehouse;
  /** Treasury gold, may carry the silver remainder as a fraction. */
  gold: number;
  prices: PriceMap;
  cubes: Cube[];
  citizens?: readonly Citizen[];
  materialRequests?: MaterialRequest[];
  alliedCount?: number;
}): MaterialRequirementsView {
  const { themeId, level, warehouse, gold, prices, cubes } = input;
  const isDeveloper = input.isDeveloper ?? false;
  const bindsNow = level >= 2 || isDeveloper;
  const requests = input.materialRequests ?? [];
  const alliedCount = input.alliedCount ?? 0;
  // V3.1625: callers pass exact gold + treasurySilver/100 and the
  // silver remainder settles in half steps; rounding to whole
  // silver invented half a silver and claimed «تكفي» while short.
  // Floor to the half step (never invent), NaN/negative read zero.
  const treasurySilver = Number.isFinite(gold)
    ? Math.max(0, Math.floor(gold * 200 + 1e-9) / 2)
    : 0;

  const entries: MaterialRequirementEntry[] = (
    Object.entries(THEMES[themeId].materialCosts ?? {}) as Array<
      [TradedResourceKey, number]
    >
  )
    .filter(([, amt]) => amt > 0)
    .map(([resource, needed]) => {
      const have = warehouse[resource] ?? 0;
      const missing = Math.max(0, needed - have);
      const unitBuySilver = getEffectiveBuyPrice(prices[resource], cubes, input.citizens);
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
        `مطلوب لبناء ${buildingName}: ${typesCountAr(entries.length)} خامة.`,
        `المغطى ${typesCountAr(entries.length - missingEntries.length)} · الناقص ${typesCountAr(missingEntries.length)} · ${unitsCountAr(missingUnits)}.`,
        'مخزن المملكة المركزي بس، والخصم بالوضع الناجح.',
        'خامات المحلات والبيوت ما تتحسبش.',
        'الاختيار وفتح الطرق بلا خصم.',
        ...(missingEntries.length === 0
          ? [
              'مفيش ناقص ومفيش طرق شراء لازمة.',
              'ضغط المغطاة بيأكد تغطيتها بس.',
            ]
          : [
              `شراء الناقص: ${formatSilverAr(totalBuySilver)} من البورصة.`,
              `خزينتك ${formatSilverAr(treasurySilver)}${treasurySilver >= totalBuySilver ? ' — تكفي' : ' — ما تكفيش'}.`,
            ]),
        'طريق البناء يجهّز مبنى المنتج.',
        'مش بيبنيه ولا بيطلع الخامة فورًا.',
        'المنتج قد ينقصه ذهب أو عمال.',
        'قد يقفل أو تنقصه مدخلات.',
        'الإنتاج بياخد وقته الطبيعي.',
        'البورصة تسلّم بمخزنك فورًا.',
        'الفضة بتروح لقصر الشعب.',
        'مفيش بائع أو مخزون مقابل معروف.',
        'السعر لحظي وبيتحرك باستمرار.',
        'الشراء يقف عند سعة التخزين.',
        `سعة المركزي ${unitsCountAr(STORAGE_BASE_PER_GOOD)} لكل خامة.`,
        'المخزن المبني ما بيرفعهاش.',
        'مساحة ناقصة: الزر يقفل، لا جزئي.',
        'طلب السوق يحجز ضمانه عند النشر.',
        'التنفيذ من محل خاص.',
        'لازم يكفي الكمية كلها مرة.',
        'ولازم مساحة التخزين تستوعبها.',
        'بنراجع المساحة لوحدنا كل مرة.',
        'مساحة ناقصة: النشر يترفض قبل الحجز.',
        'امتلاء بعد النشر: انتظار بالضمان.',
        'مفيش تنفيذ فوق السعة أبدًا.',
        'مش سوق اللاعبين المشترك، مفيش تاريخ تسليم مضمون.',
        'الإلغاء بيرجع الضمان كله.',
        ...(alliedCount > 0
          ? [
              `طلب الحليف مسجل، مستني الحليف (${alliesCountAr(alliedCount)}).`,
              'مفيش إرسال أو تسليم مضمون.',
              'الإلغاء بيرجع الضمان كله.',
            ]
          : [
              'مش بيتسجل من غير حليف.',
              'الزر بيفتح السفارات بس.',
              'بلا حجز ضمان أو وعد.',
            ]),
        ...(openCount > 0
          ? [
              `${countedVerbAr(openCount, 'طلب مفتوح', 'طلبان مفتوحان', 'طلبات مفتوحة')} ${requestsCountAr(openCount)} · ضمان ${formatSilverAr(openEscrow)}.`,
              'تكرار نفس الخامة والجهة يترفض.',
            ]
          : []),
      ]
    : [
        `خامات ${buildingName} للشرح والمتابعة دلوقتي.`,
        'مطلوبة من المستوى 2 بس، مفيش خصم.',
        'البناء دلوقتي من غيرها تمامًا.',
        'المحسوب مخزن المملكة المركزي.',
        `سعة المركزي ${unitsCountAr(STORAGE_BASE_PER_GOOD)} لكل خامة.`,
        'المخزن المبني ما بيرفعهاش.',
        `المغطى ${typesCountAr(entries.length - missingEntries.length)} من ${typesObjectCountAr(entries.length)}.`,
        `الناقص ${typesCountAr(missingEntries.length)} · ${unitsCountAr(missingUnits)}.`,
        'الناقص بأربع طرق من المستوى 2.',
        'بناء المنتج، شراء فوري من البورصة.',
        'طلب سوق بضمان، طلب حليف مسجل.',
        'حدود كل طريق معلنة وقتها.',
        'التسليم المضمون: الشراء الفوري بس.',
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
