import { getClothingShopStatus } from './chains';
import { ageYears } from './citizens';
import { derivedClothingPrice, derivedShoesPrice } from './pricing';
import { computeStaffing, makeSlotKey } from './production';
import { purseValueSilver } from './silver';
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
  let citizenLineAr: string | null = null;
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
    citizenLineAr =
      `المواطن ده: عمره ${citizenAge} سنة، محفظته ${citizenPurseSilver} فضة، ` +
      `احتياطيه المطلوب ${citizenRequiredReserveGold} ذهب (10 أساسي` +
      `${citizenWageReserveGold > 0 ? ` + ${citizenWageReserveGold} أجور عليه` : ''})؛ ` +
      (citizenAge < 15
        ? 'لسه تحت 15 سنة فمش هيشتري ملابس ولا أحذية بنفسه دلوقتي'
        : `${citizenNeedsOutfit ? `محتاج طقم${citizenOutfitShortfallSilver > 0 ? ` وناقصه ${citizenOutfitShortfallSilver} فضة فوق الاحتياطي بسعر النهارده` : ' ومحفظته تكفيه فوق الاحتياطي بسعر النهارده'}` : wearableNotWorn > 0 && !currentOutfit(citizen) ? 'عنده طقم صالح في خزانته هيلبسه في معالجة الشهر قبل أي شراء فمش هيشتري طقم' : 'لابس طقم صالح فمش هيشتري طقم'}، ` +
          `${citizenNeedsShoes ? `محتاج حذاء${citizenShoesShortfallSilver > 0 ? ` وناقصه ${citizenShoesShortfallSilver} فضة فوق الاحتياطي بسعر النهارده` : ' ومحفظته تكفيه فوق الاحتياطي بسعر النهارده'}` : 'لابس حذاء صالح فمش هيشتري حذاء'}`) +
      `${wearableNotWorn > 0 ? `؛ في خزانته ${wearableNotWorn} طقم صالح مش لابسه دلوقتي` : ''}` +
      ' — ده حساب النهارده مش وعد شراء، لأن شرط أكل أسرته وسعر يوم المعالجة والمخزون وقتها بيحسموا';
  }

  const linesAr = [
    `المواطنين ${citizens.length}: لابسين طقم مشترى ${wearingOutfitCount}، ` +
      `لابسين حذاء ${wearingShoesCount} وحفاة ${citizens.length - wearingShoesCount}؛ ` +
      `من 15 سنة ${adultCount}، محتاجين طقم ${needingOutfitCount} وحذاء ${needingShoesCount} ` +
      '(المحتاج يعني بلا لابس صالح وبلا طقم صالح في خزانته يلبسه في معالجة الشهر قبل الشراء)',
    `محلات ملابس ${clothingShopCount}، اللي يبيع فعلًا في معالجة الشهر ${sellingShopCount} ` +
      '(مشغّل ومش متدهور وعلى أرض المملكة)، على رفوفها ملابس ' +
      `${sellingClothesStock} وأحذية ${sellingShoesStock}` +
      `${sellingInboundClothes + sellingInboundShoes > 0 ? `، وفي الطريق ملابس ${sellingInboundClothes} وأحذية ${sellingInboundShoes} وده مش على الرف ومش بيتباع لحد ما يوصل` : ''}` +
      `؛ سعر الطقم النهارده ${outfitPriceSilver} فضة والحذاء ${shoesPriceSilver} فضة بسعر البورصة الحي` +
      (thisShopSelling !== null
        ? `؛ المحل ده ${thisShopSelling ? 'بيبيع' : `مش بيبيع دلوقتي (${thisShopBlockAr})`}، على رفه ملابس ${thisShopClothes} وأحذية ${thisShopShoes}، وثمن بيعه ${thisShopOwnerIsCitizen ? 'لصاحبه المواطن' : 'لخزينة المملكة'}`
        : ''),
    'الشراء في معالجة الشهر بس ومفيش زر شراء فوري ولا حجز: من 15 سنة، بلا طقم صالح لابسه ولا في خزانته وبلا حذاء لابسه صالح، ' +
      'أسرته مش ناقصها أكل في نفس المعالجة، ومحفظته تكفي السعر ويفضل معاه احتياطي 10 ذهب على الأقل ' +
      '(ويزيد باحتياطي أجور لو صاحب شغل)؛ يقدر يشتري طقم وحذاء في نفس الشهر لو الاتنين ناقصين، ' +
      'وأقرب محل مخزّن يخدمه وبترتيب المواطنين فالمخزون ممكن يخلص قبله ومفيش تاريخ مضمون',
    'عند البيع المخزون بينقص واحد وبيلبس فورًا؛ الثمن كله لصاحب المحل المواطن أو لخزينة المملكة لو محل الملك، ' +
      'وقصر الشعب صفر من البيع ده، ولو اشترى من محله هو مفيش فلوس بتتحرك والمخزون بينقص برضه؛ ' +
      `اتباع في المملكة كلها أطقم ${soldOutfitsKingdom} وأحذية ${soldShoesKingdom} وده رقم المملكة مش محل واحد`,
    `الاهتراء ${OUTFIT_WEAR_PER_MONTH}% في كل معالجة شهر للابسه بس، واللي في الخزانة مش لابسه ما بيهتريش؛ ` +
      `عند ${WEAR_MAX}% بيبطل صالح ويلبس الصالح من خزانته في نفس المعالجة لو موجود وإلا يرجع للبس العمل والثروة، والحذاء المهتري يخليه حافي، ` +
      'والاستبدال ممكن في نفس معالجة الشهر اللي وصل فيها 100%؛ ' +
      `الخزانة آخرها ${MAX_OUTFITS_PER_CITIZEN} أطقم: الشراء ما بيحصلش وفيه طقم صالح، وشراء جديد وهي مليانة يشيل مهتري؛ ` +
      'الحذاء زوج واحد والجديد يستبدل القديم',
    ...(citizenLineAr ? [citizenLineAr] : []),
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
