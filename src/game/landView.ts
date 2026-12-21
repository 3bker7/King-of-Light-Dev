import {
  BUYBACK_START_MULT,
  getBankCubeAskPrice,
  getCollateralCubeValue,
} from './bank';
import {
  CUBE_DISTANCE_PRICE_STEP,
  CUBE_PRICE_ROUND_STEP,
  CUBE_PURCHASE_BASE_COST,
  GRID_SIZE,
  PALACE_CONSTRUCTION_RESERVE,
  VALVE_CONSTRUCTION_MONTHLY_CAP,
  VILLAGE_JOIN_MIN_REPUTATION,
  VILLAGE_JOIN_REQUIRED_DAYS,
} from './constants';
import {
  computeValveConstructionRoom,
  planConstructionFunding,
} from './construction';
import {
  BULK_BUY_MAX_CUBES,
  getCubePurchasePrice,
  getLandEquivalentPrice,
  getManhattanDistanceToPalace,
  isAdjacentToOwned,
  isPurchasableNeutralCube,
  NATURAL_FEATURE_PRICE_RATIO,
} from './production';
import {
  daysCountAr,
  independentVillagesCountAr,
  landsCountAr,
  monthsCountAr,
  neutralPlotsCountAr,
  plotsCountAr,
  privatePlotsCountAr,
  purchasableLandsCountAr,
  sinceDaysCountAr,
  sinceMonthsCountAr,
  stepsCountAr,
} from './countNounAr';
import { formatGoldAmountAr } from './silver';
import type { GameState } from './types';

// ── V3.336 land ownership/price/purchase honesty ─────────────────
// One view over the same cubes and funding plan the land panel
// and the BUY_CUBE engine read. It declares the limits the price
// alone hides: the price is an administrative distance formula
// (base 30 gold, +15% per step from the palace, rounded to the
// nearest 5; a ready forest/sea is a quarter of its equivalent
// land), not supply and demand, not negotiated, and there is no
// named seller — the money settles into the People's Palace.
// Only neutral non-village land orthogonally adjacent to owned
// land can be bought; a village is never bought, it joins free
// after adjacency plus reputation 55+ for 2 days (the count
// resets the day either condition breaks) and arrives with two
// houses. Funding is treasury gold+silver first, then the palace
// valve (palace gold above its 500 reserve, at most 600 a month);
// istisna never finances land, and a shortfall rejects the whole
// purchase with no partial deduction. Multi-buy caps at 20,
// chains through earlier picks, and skips-and-names what cannot
// be bought at its turn. Bank-held land (seized after a qard
// hasan default) is bought back at an ask decaying from 1.2x to
// 1.0x the plain land price over 12 months, from treasury gold
// only. Buying ordinary land builds nothing and produces
// nothing by itself; a bought forest/sea activates at once.
// There is no selling your land to a market and no land rent.
// No numbers changed.
export interface LandOwnershipPricePurchaseView {
  titleAr: string;
  linesAr: string[];
  totalPlots: number;
  playerPlots: number;
  neutralPlots: number;
  bankPlots: number;
  villagePlots: number;
  privatePlots: number;
  purchasablePlots: number;
  ownerKind: 'player' | 'neutral' | 'bank' | 'village' | 'private' | 'missing';
  privateOwnerNameAr: string | null;
  distanceToPalace: number;
  landEquivalentPrice: number;
  purchasePrice: number;
  purchasable: boolean;
  adjacentToOwned: boolean;
  fundingOk: boolean;
  fromTreasury: number;
  fromValve: number;
  shortfall: number;
  valveRoom: number;
  bankAskPrice: number | null;
  bankHeldMonths: number | null;
  villageLoyaltyDays: number | null;
  /** V3.404: said before paying — buildable land or resource only. */
  buildableAr: string;
  resourceOnly: boolean;
}

export function landOwnershipPricePurchaseView(
  state: GameState,
  cubeId: number
): LandOwnershipPricePurchaseView {
  const cube = state.cubes.find((c) => c.id === cubeId) ?? null;

  let playerPlots = 0;
  let neutralPlots = 0;
  let bankPlots = 0;
  let villagePlots = 0;
  let privatePlots = 0;
  let purchasablePlots = 0;
  for (const c of state.cubes) {
    if (c.owner === 'player') playerPlots += 1;
    else if (c.owner === 'bank') bankPlots += 1;
    else neutralPlots += 1;
    if (c.isVillage) villagePlots += 1;
    if (typeof c.privateOwnerId === 'number') privatePlots += 1;
    if (isPurchasableNeutralCube(state.cubes, c)) purchasablePlots += 1;
  }

  const privateOwner =
    cube && typeof cube.privateOwnerId === 'number'
      ? state.citizens.find((c) => c.id === cube.privateOwnerId) ?? null
      : null;
  const ownerKind: LandOwnershipPricePurchaseView['ownerKind'] = !cube
    ? 'missing'
    : cube.isVillage
      ? 'village'
      : cube.owner === 'bank'
        ? 'bank'
        : typeof cube.privateOwnerId === 'number'
          ? 'private'
          : cube.owner;

  const distanceToPalace = cube
    ? getManhattanDistanceToPalace(state.cubes, cube)
    : 0;
  const landEquivalentPrice = cube
    ? getLandEquivalentPrice(state.cubes, cube)
    : 0;
  const purchasePrice = cube ? getCubePurchasePrice(state.cubes, cube) : 0;
  const purchasable = cube
    ? isPurchasableNeutralCube(state.cubes, cube)
    : false;
  const adjacentToOwned = cube
    ? isAdjacentToOwned(state.cubes, cube)
    : false;

  const plan = planConstructionFunding(state, purchasePrice, null);
  const valveRoom = computeValveConstructionRoom(state);

  const bankAskPrice =
    cube && cube.owner === 'bank'
      ? getBankCubeAskPrice(state.cubes, cube, state.totalMonths, state.prices)
      : null;
  const bankCollateralValue =
    cube && cube.owner === 'bank'
      ? getCollateralCubeValue(state.cubes, cube, state.prices)
      : null;
  const bankHeldMonths =
    cube && cube.owner === 'bank'
      ? Math.max(
          0,
          state.totalMonths - (cube.bankSeizedMonth ?? state.totalMonths)
        )
      : null;

  const ownerAr = !cube
    ? 'الأرض دي مش موجودة في خريطة المملكة دلوقتي.'
    : ownerKind === 'village'
      ? `الأرض دي قرية مستقلة${cube.villageName ? ` — ${cube.villageName}` : ''}، مش أرض للبيع.`
      : ownerKind === 'bank'
        ? 'الأرض دي عند بنك الشعب،\nاشتراها بعد تعثر قرض حسن،\nوملكيتها مش ليك لحد ما تستردها.'
        : ownerKind === 'private'
          ? `الأرض دي ملكية خاصة للمواطن ${privateOwner?.name ?? 'غير معروف'} جوه حدود المملكة\n— مش أرض خزينة\nولا تهد مشروعها.`
          : ownerKind === 'player'
            ? 'الأرض دي ملكك وضمن حدود المملكة.'
            : 'الأرض دي محايدة، مش ملك حد مسمى في اللعبة.';

  const priceAr = cube?.naturalFeature
    ? `السعر: دي ${cube.naturalFeature === 'forest' ? 'غابة' : 'بحر'} جاهز، \nوسعر استخدامه ربع (${Math.round(NATURAL_FEATURE_PRICE_RATIO * 100)}٪) \nسعر الأرض المكافئة (${formatGoldAmountAr(landEquivalentPrice)}) = ${formatGoldAmountAr(purchasePrice)}، \nبعد الشراء يشتغل بعمالك.`
    : `سعر الأرض دي ${formatGoldAmountAr(purchasePrice)}.`;

  const fundingAr = purchasable
    ? plan.ok
      ? `التمويل دلوقتي: من خزنتك ${formatGoldAmountAr(plan.fromTreasury)}${plan.fromValve > 0 ? `\nوقصر الشعب بيكمل ${formatGoldAmountAr(plan.fromValve)}` : ''}\nوالفلوس بتروح لقصر الشعب.\nالاستصناع ما بيمولش أرض أبدًا.`
      : `التمويل دلوقتي مش مكفي: خزنتك وقصر الشعب مع\nبعض ناقصهم ${formatGoldAmountAr(plan.shortfall)} ، فالشراء هيترفض كله من غير\nخصم جزئي. الاستصناع ما بيمولش أرض أبدًا.`
    : `التمويل لو بقت قابلة للشراء:\nخزنتك ذهب وفضة الأول، وبعدها قصر الشعب —\nمتاح منه دلوقتي ${formatGoldAmountAr(valveRoom)} — والاستصناع ما بيمولش أرض\nأبدًا، والنقص بيرفض الشراء كله من غير خصم جزئي.`;

  // V3.586: both slots — a sea, forest or building in the second
  // slot stands on this land exactly as in the first (V3.573/V3.575);
  // the land face must never declare it empty buildable land.
  const hasForest =
    cube?.naturalFeature === 'forest' ||
    cube?.themeId === 'forest' ||
    cube?.secondThemeId === 'forest';
  const hasSea =
    cube?.naturalFeature === 'sea' ||
    cube?.themeId === 'sea' ||
    cube?.secondThemeId === 'sea';
  const resourceOnly = hasForest || hasSea;
  const buildableAr = !cube
    ? ''
    : hasForest
      ? 'أرض مورد بس: غابة لقطع الخشب،\nما يتبنيش عليها بيت ولا مبنى.'
      : hasSea
        ? 'أرض مورد بس: بحر لصيد السمك،\nما يتبنيش عليه بيت ولا مبنى — الكوبري بس\nيعدي فوقه.'
        : cube.themeId || cube.secondThemeId
          ? 'الأرض دي عليها مبنى قائم، مش أرض فاضية للبناء.'
          : 'أرض فاضية قابلة للبناء بعد الشراء.';

  const linesAr: string[] = [
    buildableAr,
    `الملك: خريطة المملكة ${landsCountAr(GRID_SIZE)} × ${landsCountAr(GRID_SIZE)} = ${landsCountAr(state.cubes.length)}،\nمنهم ${plotsCountAr(playerPlots)} ملكك، جواهم ${privatePlotsCountAr(privatePlots)}\nو${neutralPlotsCountAr(neutralPlots)}، جواهم ${independentVillagesCountAr(villagePlots)}\nو${plotsCountAr(bankPlots)} عند بنك الشعب.\n${ownerAr}`,
    `السعر: أساسه ${CUBE_PURCHASE_BASE_COST} ذهب، يزيد ${Math.round(CUBE_DISTANCE_PRICE_STEP * 100)}٪ كل خطوة\nبعد عن القصر. بعدها ${stepsCountAr(distanceToPalace)}.\n${priceAr} حساب مسافة إداري، مش عرض وطلب،\nومفيش بائع مسمى.`,
    purchasable
      ? `الشراء: الأرض دي ملاصقة لأرضك وقابلة للشراء دلوقتي،\nوفي المملكة ${purchasableLandsCountAr(purchasablePlots)} اللحظة دي.\nالشراء المتعدد بحد أقصى ${landsCountAr(BULK_BUY_MAX_CUBES)} في المرة،\nوبيتسلسل من أرض لأرض، واللي ما ينفعش في دوره\nبيتم تخطيه وبيتسمى بسببه.`
      : ownerKind === 'village'
        ? `الشراء: القرية ما بتتشريش؛ بتنضم مجانًا لو لاصقت أرضك\nوفضلت سمعتك ${VILLAGE_JOIN_MIN_REPUTATION} من 100 أو أكتر\nلمدة ${sinceDaysCountAr(VILLAGE_JOIN_REQUIRED_DAYS)} — تقدمها دلوقتي ${daysCountAr(cube?.villageLoyaltyDays ?? 0)} من ${sinceDaysCountAr(VILLAGE_JOIN_REQUIRED_DAYS)}\nوسمعتك ${Math.floor(state.reputation)} من 100 — ولو شرط وقع\nالعد بيتصفر، وبتنضم ببيتين جاهزين.`
        : ownerKind === 'bank'
          ? `الشراء: استردادها من بنك الشعب بسعر ${formatGoldAmountAr(bankAskPrice ?? 0)} دلوقتي —\nبينزل من ${Math.round(BUYBACK_START_MULT * 100)}٪ من\nقيمة الأرض والمبنى (${formatGoldAmountAr(bankCollateralValue ?? 0)})\nلقيمتها خلال ${monthsCountAr(12)}، وهي عند البنك\nمن ${sinceMonthsCountAr(bankHeldMonths ?? 0)} — والاسترداد من ذهب خزنتك بس،\nلا فضة ولا قصر الشعب ولا استصناع.`
          : ownerKind === 'neutral'
            ? `الشراء: الأرض دي مش ملاصقة لأرضك،\nفمش قابلة للشراء دلوقتي؛ وسّع أرضك لحد ما تلامسها.\nفي المملكة ${purchasableLandsCountAr(purchasablePlots)} اللحظة دي،\nوالشراء المتعدد بحد أقصى ${landsCountAr(BULK_BUY_MAX_CUBES)} في المرة وبيتسلسل\nمن أرض لأرض.`
            : `الشراء: مفيش شراء للأرض دي لأنها مش محايدة.\nاللي بيتباع هو الأرض المحايدة الملاصقة لأرضك بس،\nوفي المملكة ${purchasableLandsCountAr(purchasablePlots)} اللحظة دي.`,
    fundingAr,
    `الحدود: قصر الشعب\nبيساعد من ذهب القصر\nفوق احتياطي ${PALACE_CONSTRUCTION_RESERVE} ذهب \nوبحد أقصى ${VALVE_CONSTRUCTION_MONTHLY_CAP} ذهب في الشهر. شراء الأرض ما بيبنيش\nالبناء خطوة تانية بفلوسها${cube?.isRocky ? '.\nالأرض دي صخرية، فهي للمناجم\nاللي بتحتاج صخر' : ''}.\nومفيش بيع أرضك لسوق\nولا تأجير أرض لحد.`,
  ];

  return {
    titleAr: 'الأراضي — ملك وسعر وشراء',
    linesAr,
    totalPlots: state.cubes.length,
    playerPlots,
    neutralPlots,
    bankPlots,
    villagePlots,
    privatePlots,
    purchasablePlots,
    ownerKind,
    privateOwnerNameAr: privateOwner?.name ?? null,
    distanceToPalace,
    landEquivalentPrice,
    purchasePrice,
    purchasable,
    adjacentToOwned,
    fundingOk: plan.ok,
    fromTreasury: plan.fromTreasury,
    fromValve: plan.fromValve,
    shortfall: plan.shortfall,
    valveRoom,
    bankAskPrice,
    bankHeldMonths,
    villageLoyaltyDays: cube?.isVillage ? cube.villageLoyaltyDays : null,
    buildableAr,
    resourceOnly,
  };
}
