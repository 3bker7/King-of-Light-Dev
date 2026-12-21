import { getClothingShopStatus } from './chains';
import {
  citizensCountAr, countedNounAr, countedVerbAr,
  OUTFIT_SET_COUNT_FORMS_AR,
  UNIT_COUNT_FORMS_AR, yearsCountAr,
  type CountNounFormsAr,
} from './countNounAr';
import { ageYears } from './citizens';
import { derivedClothingPrice, derivedShoesPrice } from './pricing';
import { computeStaffing, makeSlotKey } from './production';
import { formatSilverAr, purseValueSilver } from './silver';
import type { GameState, SlotIndex } from './types';
import {
  CLOTHING_BUY_RESERVE,
  currentOutfit,
  currentShoes,
  getWardrobe,
  MAX_OUTFITS_PER_CITIZEN,
  OUTFIT_WEAR_PER_MONTH,
  wearableWardrobeOutfitIndex,
  WEAR_MAX,
} from './wardrobe';

const SHOP_COUNT_FORMS_AR: CountNounFormsAr = {
  one: 'محل', two: 'محلان', few: 'محلات', many: 'محلًا',
};
const SHOES_COUNT_FORMS_AR: CountNounFormsAr = {
  one: 'حذاء', two: 'حذاءان', few: 'أحذية', many: 'حذاءً',
};
const WEARABLE_OUTFIT_COUNT_FORMS_AR: CountNounFormsAr = {
  one: 'طقم صالح', two: 'طقمان صالحان',
  few: 'أطقم صالحة', many: 'طقمًا صالحًا',
};
const unitsCountAr = (n: number | null): string =>
  `${n} ${countedNounAr(n ?? 0, UNIT_COUNT_FORMS_AR)}`;
const shopsCountAr = (n: number): string =>
  `${n} ${countedNounAr(n, SHOP_COUNT_FORMS_AR)}`;

// ── V3.341 citizen clothing purchase/wear/wear-out honesty ─────────
// One view over the same state the citizen card and the clothing
// shop panel read, and the same gates the monthly spending pass
// applies: age 15+, no wearable outfit/shoes actually worn, the
// household not short of food in that same pass, purse covering the
// live bourse price while keeping the 10-gold reserve (plus any
// wage reserve an employer owes), and a staffed, non-degraded
// clothing shop on kingdom land with shelf stock. It declares the
// limits the old texts hid: there is no instant buy button and no
// reservation, citizens are served in id order so stock can run out
// before a given citizen and no date is promised; the whole price
// goes to the citizen shop owner or the kingdom treasury and the
// People's Palace gets zero from this sale, and buying from one's
// own shop moves no money while the stock still falls; wear ages
// only what is worn, a wearable outfit sitting in the wardrobe does
// not age and (V3.353) is put on in the monthly pass before any new
// purchase, so a full wardrobe sheds a worn-out outfit when a new
// purchase lands — a purchase never happens while a wearable spare
// exists. No numbers changed.
export interface CitizenClothingPurchaseWearView {
  titleAr: string;
  linesAr: string[];
  citizenCount: number;
  wearingOutfitCount: number;
  wearingShoesCount: number;
  barefootCount: number;
  adultCount: number;
  needingOutfitCount: number;
  needingShoesCount: number;
  clothingShopCount: number;
  sellingShopCount: number;
  sellingClothesStock: number;
  sellingShoesStock: number;
  sellingInboundClothes: number;
  sellingInboundShoes: number;
  outfitPriceSilver: number;
  shoesPriceSilver: number;
  soldOutfitsKingdom: number;
  soldShoesKingdom: number;
  citizenAge: number | null;
  citizenPurseSilver: number | null;
  citizenWageReserveGold: number | null;
  citizenRequiredReserveGold: number | null;
  citizenNeedsOutfit: boolean | null;
  citizenNeedsShoes: boolean | null;
  citizenOutfitShortfallSilver: number | null;
  citizenShoesShortfallSilver: number | null;
  thisShopSelling: boolean | null;
  thisShopClothes: number | null;
  thisShopShoes: number | null;
  thisShopOwnerIsCitizen: boolean | null;
}

export function citizenClothingPurchaseWearView(
  state: GameState,
  opts: {
    citizenId?: number | null;
    cubeId?: number | null;
    slot?: SlotIndex | null;
    staffedSlots?: Set<string>;
  } = {},
): CitizenClothingPurchaseWearView {
  const citizens = state.citizens ?? [];
  const citizenIds = new Set(citizens.map((c) => c.id));
  const staffedSlots =
    opts.staffedSlots ??
    computeStaffing(state.cubes, state.population, citizens).staffedSlots;

  let wearingOutfitCount = 0;
  let wearingShoesCount = 0;
  let adultCount = 0;
  let needingOutfitCount = 0;
  let needingShoesCount = 0;
  for (const citizen of citizens) {
    const outfit = currentOutfit(citizen);
    const shoes = currentShoes(citizen);
    if (outfit) wearingOutfitCount += 1;
    if (shoes) wearingShoesCount += 1;
    if (ageYears(citizen, state.totalMonths) >= 15) {
      adultCount += 1;
      // V3.353: a wearable spare is worn in the monthly pass before
      // buying, so its owner does not need (or pay for) a new outfit.
      if (!outfit && wearableWardrobeOutfitIndex(getWardrobe(citizen)) < 0)
        needingOutfitCount += 1;
      if (!shoes) needingShoesCount += 1;
    }
  }

  // Every clothing-shop slot on the map vs the subset the monthly
  // pass can actually buy from: kingdom land, not degraded, staffed.
  let clothingShopCount = 0;
  let sellingShopCount = 0;
  let sellingClothesStock = 0;
  let sellingShoesStock = 0;
  let sellingInboundClothes = 0;
  let sellingInboundShoes = 0;
  let thisShopSelling: boolean | null = null;
  let thisShopClothes: number | null = null;
  let thisShopShoes: number | null = null;
  let thisShopOwnerIsCitizen: boolean | null = null;
  let thisShopBlockAr = '';
  for (const cube of state.cubes) {
    const slots: Array<{ slot: SlotIndex; themeId: typeof cube.themeId }> = [
      { slot: 0, themeId: cube.themeId },
      { slot: 1, themeId: cube.secondThemeId },
    ];
    for (const s of slots) {
      if (s.themeId !== 'clothing_shop') continue;
      clothingShopCount += 1;
      const selling =
        cube.owner === 'player' &&
        !cube.degraded &&
        staffedSlots.has(makeSlotKey(cube.id, s.slot));
      const status = getClothingShopStatus(state.chains, cube.id, s.slot);
      if (selling && status) {
        sellingShopCount += 1;
        sellingClothesStock += Math.max(0, status.store.clothes);
        sellingShoesStock += Math.max(0, status.store.shoes);
        sellingInboundClothes += Math.max(0, status.inbound.clothes);
        sellingInboundShoes += Math.max(0, status.inbound.shoes);
      }
      if (opts.cubeId === cube.id && opts.slot === s.slot) {
        thisShopSelling = selling;
        thisShopClothes = status ? Math.max(0, status.store.clothes) : 0;
        thisShopShoes = status ? Math.max(0, status.store.shoes) : 0;
        thisShopOwnerIsCitizen =
          typeof cube.privateOwnerId === 'number' &&
          citizenIds.has(cube.privateOwnerId);
        thisShopBlockAr =
          cube.owner !== 'player'
            ? 'مش على أرض المملكة'
            : cube.degraded
              ? 'متدهور لحد ما صيانته تتسدد'
              : !staffedSlots.has(makeSlotKey(cube.id, s.slot))
                ? 'مفيش بائع مشغّل فيه'
                : '';
      }
    }
  }

  const outfitPriceSilver = derivedClothingPrice(state.prices);
  const shoesPriceSilver = derivedShoesPrice(state.prices);
  const soldOutfitsKingdom = Math.max(
    0,
    state.chains?.totals?.clothesSoldToCitizens ?? 0,
  );
  const soldShoesKingdom = Math.max(
    0,
    state.chains?.totals?.shoesSoldToCitizens ?? 0,
  );

  // The citizen in focus: his own age, purse and reserve, costed at
  // today's prices exactly as the monthly gate costs them — a
  // calculation, never a promise, because the food gate, the price
  // and the shelf are all settled inside the monthly pass.
  const citizen =
    opts.citizenId != null
      ? citizens.find((c) => c.id === opts.citizenId) ?? null
      : null;
  let citizenAge: number | null = null;
  let citizenPurseSilver: number | null = null;
  let citizenWageReserveGold: number | null = null;
  let citizenRequiredReserveGold: number | null = null;
  let citizenNeedsOutfit: boolean | null = null;
  let citizenNeedsShoes: boolean | null = null;
  let citizenOutfitShortfallSilver: number | null = null;
  let citizenShoesShortfallSilver: number | null = null;
  let citizenLinesAr: string[] = [];
  if (citizen) {
    citizenAge = ageYears(citizen, state.totalMonths);
    citizenPurseSilver = purseValueSilver({
      gold: citizen.wealth,
      silver: citizen.wageSilver ?? 0,
    });
    citizenWageReserveGold = 0;
    for (const ad of state.privateAds ?? []) {
      if (ad.ownerId !== citizen.id) continue;
      citizenWageReserveGold +=
        (ad.filledBy != null ? Math.max(0, ad.wage) : 0) +
        Math.max(0, ad.unpaidWage ?? 0);
    }
    citizenRequiredReserveGold = CLOTHING_BUY_RESERVE + citizenWageReserveGold;
    citizenNeedsOutfit =
      citizenAge >= 15 &&
      !currentOutfit(citizen) &&
      wearableWardrobeOutfitIndex(getWardrobe(citizen)) < 0;
    citizenNeedsShoes = citizenAge >= 15 && !currentShoes(citizen);
    citizenOutfitShortfallSilver = Math.max(
      0,
      outfitPriceSilver + citizenRequiredReserveGold * 100 - citizenPurseSilver,
    );
    citizenShoesShortfallSilver = Math.max(
      0,
      shoesPriceSilver + citizenRequiredReserveGold * 100 - citizenPurseSilver,
    );
    const wardrobe = getWardrobe(citizen);
    const wearableNotWorn = wardrobe.outfits.filter(
      (o, i) => o.wear < WEAR_MAX && i !== wardrobe.current,
    ).length;
    // V3.840: each fact its own visual line under 12 words.
    citizenLinesAr = [
      `المواطن ده عمره ${yearsCountAr(citizenAge)}`,
      // V3.1553: purse/shortfall pass 100 silver routinely (gold
      // wealth + reserve) — name gold and silver, never raw count.
      `محفظته ${formatSilverAr(citizenPurseSilver)}`,
      `احتياطيه المطلوب ${citizenRequiredReserveGold} ذهب`,
      'منه 10 ذهب أساسي',
      ...(citizenWageReserveGold > 0
        ? [`ومنه ${citizenWageReserveGold} ذهب أجور عليه`]
        : []),
      ...(citizenAge < 15
        ? ['لسه تحت 15 سنة فمش هيشتري', 'ملابس ولا أحذية بنفسه دلوقتي']
        : [
            ...(citizenNeedsOutfit
              ? [
                  'محتاج طقم',
                  ...(citizenOutfitShortfallSilver > 0
                    ? [`ناقصه ${formatSilverAr(citizenOutfitShortfallSilver)}`,
                       'فوق الاحتياطي بسعر النهارده']
                    : ['محفظته تكفيه فوق الاحتياطي', 'بسعر النهارده']),
                ]
              : wearableNotWorn > 0 && !currentOutfit(citizen)
                ? ['عنده صالح بخزانته', 'هيلبسه شهريًا', 'مش هيشتري طقم']
                : ['لابس طقم صالح', 'فمش هيشتري طقم']),
            ...(citizenNeedsShoes
              ? [
                  'محتاج حذاء',
                  ...(citizenShoesShortfallSilver > 0
                    ? [`ناقصه ${formatSilverAr(citizenShoesShortfallSilver)}`,
                       'فوق الاحتياطي بسعر النهارده']
                    : ['محفظته تكفيه فوق الاحتياطي', 'بسعر النهارده']),
                ]
              : ['لابس حذاء صالح', 'فمش هيشتري حذاء']),
          ]),
      ...(wearableNotWorn > 0
        ? [`في خزانته ${wearableNotWorn} ${countedNounAr(wearableNotWorn, WEARABLE_OUTFIT_COUNT_FORMS_AR)}`, 'مش لابسه دلوقتي']
        : []),
      'حساب النهارده، مش وعد شراء',
      'الأكل والسعر والمخزون يحسموا',
    ];
  }

  // V3.840: aggregate and shop facts each on their own short line.
  const linesAr = [
    `${countedVerbAr(citizens.length, 'المواطن', 'المواطنان', 'المواطنون')} ${citizensCountAr(citizens.length)}`,
    `${countedVerbAr(wearingOutfitCount, 'لابس', 'لابسان', 'لابسين')} طقم مشترى ${citizensCountAr(wearingOutfitCount)}`,
    `${countedVerbAr(wearingShoesCount, 'لابس', 'لابسان', 'لابسين')} حذاء ${citizensCountAr(wearingShoesCount)}`,
    `${countedVerbAr(citizens.length - wearingShoesCount, 'حافي', 'حافيان', 'حفاة')} ${citizensCountAr(citizens.length - wearingShoesCount)}`,
    `من 15 سنة ${citizensCountAr(adultCount)}`,
    `${countedVerbAr(needingOutfitCount, 'محتاج', 'محتاجان', 'محتاجين')} طقم ${citizensCountAr(needingOutfitCount)}`,
    `${countedVerbAr(needingShoesCount, 'محتاج', 'محتاجان', 'محتاجين')} حذاء ${citizensCountAr(needingShoesCount)}`,
    'المحتاج: بلا صالح لابسه أو بخزانته',
    `محلات ملابس ${shopsCountAr(clothingShopCount)}`,
    `مشغّل ببائع للشهر ${shopsCountAr(sellingShopCount)}`,
    'مش متدهور، بأرض المملكة',
    'الرف الفاضي مش بيبيع',
    `على رفوفها ملابس ${unitsCountAr(sellingClothesStock)}`,
    `على رفوفها أحذية ${unitsCountAr(sellingShoesStock)}`,
    ...(sellingInboundClothes + sellingInboundShoes > 0
      ? [
          `في الطريق ملابس ${unitsCountAr(sellingInboundClothes)}`,
          `في الطريق أحذية ${unitsCountAr(sellingInboundShoes)}`,
          'الطريق مش على الرف',
          'ومش بيتباع لحد ما يوصل',
          // V3.1024: in-transit counters carry the dated limit.
          'ومش وصول مضمون بتاريخ',
        ]
      : []),
    `الطقم ${formatSilverAr(outfitPriceSilver)}`,
    `الحذاء ${formatSilverAr(shoesPriceSilver)}`,
    ...(thisShopSelling !== null
      ? [
          thisShopSelling ? 'المحل ده مشغّل ببائع' : 'المحل ده مش بيبيع دلوقتي',
          ...(thisShopSelling ? [] : [`سبب الوقف: ${thisShopBlockAr}`]),
          `على رفه ملابس ${unitsCountAr(thisShopClothes)}`,
          `على رفه أحذية ${unitsCountAr(thisShopShoes)}`,
          thisShopOwnerIsCitizen
            ? 'ثمن بيعه لصاحبه المواطن'
            : 'ثمن بيعه لخزينة المملكة',
        ]
      : []),
    'الشراء شهريًا، بلا زر فوري',
    'من 15 سنة بلا طقم صالح',
    'وبلا حذاء صالح لابسه',
    'وأسرته مش ناقصها أكل',
    'المحفظة تكفي ويبقى 10 ذهب',
    'ويزيد باحتياطي أجور صاحب الشغل',
    'الطقم والحذاء معًا ممكن',
    'أقرب محل مخزّن بترتيب المواطنين',
    'المخزون ممكن يخلص، بلا تاريخ مضمون',
    'البيع ينقص المخزون ويلبس فورًا',
    'الثمن لصاحب المحل أو الخزينة',
    'قصر الشعب صفر من البيع',
    'من محله: لا فلوس تتحرك',
    `اتباع بالمملكة: ${soldOutfitsKingdom} ${countedNounAr(soldOutfitsKingdom, OUTFIT_SET_COUNT_FORMS_AR)} و${soldShoesKingdom} ${countedNounAr(soldShoesKingdom, SHOES_COUNT_FORMS_AR)}`,
    `الاهتراء ${OUTFIT_WEAR_PER_MONTH}% شهريًا للابسه بس`,
    'اللي بالخزانة مش بيهتري',
    `عند ${WEAR_MAX}% يبطل صالحًا`,
    'يلبس صالح خزانته في نفس الشهر',
    'وإلا لبس عمل وثروة',
    'الحذاء المهتري يعني حافي',
    'الاستبدال بنفس شهر الاهتراء ممكن',
    `الخزانة آخرها ${MAX_OUTFITS_PER_CITIZEN} أطقم`,
    'لا شراء وفيه طقم صالح',
    'الجديد بمليانة يشيل مهتريًا',
    'الحذاء زوج، الجديد يستبدل القديم',
    ...citizenLinesAr,
  ];

  return {
    titleAr: 'ملابس المواطن — شراء ولبس واهتراء',
    linesAr,
    citizenCount: citizens.length,
    wearingOutfitCount,
    wearingShoesCount,
    barefootCount: citizens.length - wearingShoesCount,
    adultCount,
    needingOutfitCount,
    needingShoesCount,
    clothingShopCount,
    sellingShopCount,
    sellingClothesStock,
    sellingShoesStock,
    sellingInboundClothes,
    sellingInboundShoes,
    outfitPriceSilver,
    shoesPriceSilver,
    soldOutfitsKingdom,
    soldShoesKingdom,
    citizenAge,
    citizenPurseSilver,
    citizenWageReserveGold,
    citizenRequiredReserveGold,
    citizenNeedsOutfit,
    citizenNeedsShoes,
    citizenOutfitShortfallSilver,
    citizenShoesShortfallSilver,
    thisShopSelling,
    thisShopClothes,
    thisShopShoes,
    thisShopOwnerIsCitizen,
  };
}
