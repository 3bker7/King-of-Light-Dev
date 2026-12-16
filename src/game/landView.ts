import { getBankCubeAskPrice, getCollateralCubeValue } from './bank';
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
        ? 'الأرض دي عند بنك الشعب، اشتراها بعد تعثر قرض حسن، وملكيتها مش ليك لحد ما تستردها.'
        : ownerKind === 'private'
          ? `الأرض دي ملكية خاصة للمواطن ${privateOwner?.name ?? 'غير معروف'} جوه حدود المملكة — مش أرض خزينة تتصرف فيها ولا تهد مشروعها.`
          : ownerKind === 'player'
            ? 'الأرض دي ملكك وضمن حدود المملكة.'
            : 'الأرض دي محايدة، مش ملك حد مسمى في اللعبة.';

  const priceAr = cube?.naturalFeature
    ? `السعر: دي ${cube.naturalFeature === 'forest' ? 'غابة' : 'بحر'} جاهز، وسعر استخدامه ربع (${Math.round(NATURAL_FEATURE_PRICE_RATIO * 100)}٪) سعر الأرض المكافئة (${formatGoldAmountAr(landEquivalentPrice)}) = ${formatGoldAmountAr(purchasePrice)}، وبعد الشراء بيشتغل على طول بعمالك.`
    : `سعر الأرض دي ${formatGoldAmountAr(purchasePrice)}.`;

  const fundingAr = purchasable
    ? plan.ok
      ? `التمويل دلوقتي: من خزنتك ${formatGoldAmountAr(plan.fromTreasury)}${plan.fromValve > 0 ? ` وصمام قصر الشعب بيكمل ${formatGoldAmountAr(plan.fromValve)}` : ''}، والفلوس بتروح لقصر الشعب. الاستصناع ما بيمولش أرض أبدًا.`
      : `التمويل دلوقتي مش مكفي: خزنتك وصمام قصر الشعب مع بعض ناقصهم ${formatGoldAmountAr(plan.shortfall)}، فالشراء هيترفض كله من غير خصم جزئي. الاستصناع ما بيمولش أرض أبدًا.`
    : `التمويل لو بقت قابلة للشراء: خزنتك ذهب وفضة الأول، وبعدها صمام قصر الشعب — متاح منه دلوقتي ${formatGoldAmountAr(valveRoom)} — والاستصناع ما بيمولش أرض أبدًا، والنقص بيرفض الشراء كله من غير خصم جزئي.`;

  const resourceOnly =
    cube?.naturalFeature === 'forest' ||
    cube?.naturalFeature === 'sea' ||
    cube?.themeId === 'forest' ||
    cube?.themeId === 'sea';
  const buildableAr = !cube
    ? ''
    : cube.naturalFeature === 'forest' || cube.themeId === 'forest'
      ? 'أرض مورد بس: غابة لقطع الخشب، ما يتبنيش عليها بيت ولا مبنى.'
      : cube.naturalFeature === 'sea' || cube.themeId === 'sea'
        ? 'أرض مورد بس: بحر لصيد السمك، ما يتبنيش عليه بيت ولا مبنى — الكوبري بس يعدي فوقه.'
        : cube.themeId
          ? 'الأرض دي عليها مبنى قائم، مش أرض فاضية للبناء.'
          : 'أرض فاضية قابلة للبناء بعد الشراء.';

  const linesAr: string[] = [
    buildableAr,
    `الملك: خريطة المملكة ${GRID_SIZE}×${GRID_SIZE} = ${state.cubes.length} أرض، منهم ${playerPlots} ملكك (جواهم ${privatePlots} ملكية خاصة لمواطنين) و${neutralPlots} محايدة (جواهم ${villagePlots} قرية مستقلة) و${bankPlots} عند بنك الشعب. ${ownerAr}`,
    `السعر: سعر الأرض حساب مسافة إداري، مش عرض وطلب ولا تفاوض: أساسه ${CUBE_PURCHASE_BASE_COST} ذهب وبيزيد ${Math.round(CUBE_DISTANCE_PRICE_STEP * 100)}٪ مع كل خطوة بعد عن القصر وبيتقرب لأقرب ${CUBE_PRICE_ROUND_STEP}. الأرض دي على بعد ${distanceToPalace} خطوة من القصر. ${priceAr} مفيش بائع مسمى، والفلوس بتتسوى لقصر الشعب.`,
    purchasable
      ? `الشراء: الأرض دي ملاصقة لأرضك وقابلة للشراء دلوقتي، وفي المملكة ${purchasablePlots} أرض قابلة للشراء اللحظة دي. الشراء المتعدد بحد أقصى ${BULK_BUY_MAX_CUBES} أرض في المرة، وبيتسلسل من أرض لأرض، واللي ما ينفعش في دوره بيتم تخطيه وبيتسمى بسببه.`
      : ownerKind === 'village'
        ? `الشراء: القرية ما بتتشريش؛ بتنضم مجانًا لو لاصقت أرضك وفضلت سمعتك ${VILLAGE_JOIN_MIN_REPUTATION} أو أكتر لمدة ${VILLAGE_JOIN_REQUIRED_DAYS} يوم — تقدمها دلوقتي ${cube?.villageLoyaltyDays ?? 0} من ${VILLAGE_JOIN_REQUIRED_DAYS} وسمعتك ${Math.floor(state.reputation)} — ولو شرط وقع العد بيتصفر، وبتنضم ببيتين جاهزين.`
        : ownerKind === 'bank'
          ? `الشراء: استردادها من بنك الشعب بسعر ${formatGoldAmountAr(bankAskPrice ?? 0)} دلوقتي — بينزل من ١٫٢ ضعف قيمة الأرض والمبنى (${formatGoldAmountAr(bankCollateralValue ?? 0)}) لقيمتها خلال 12 شهر، وهي عند البنك من ${bankHeldMonths ?? 0} شهر — والاسترداد من ذهب خزنتك بس، لا فضة ولا صمام ولا استصناع.`
          : ownerKind === 'neutral'
            ? `الشراء: الأرض دي مش ملاصقة لأرضك، فمش قابلة للشراء دلوقتي؛ وسّع أرضك لحد ما تلامسها. في المملكة ${purchasablePlots} أرض قابلة للشراء اللحظة دي، والشراء المتعدد بحد أقصى ${BULK_BUY_MAX_CUBES} أرض في المرة وبيتسلسل من أرض لأرض.`
            : `الشراء: مفيش شراء للأرض دي لأنها مش محايدة. اللي بيتباع هو الأرض المحايدة الملاصقة لأرضك بس، وفي المملكة ${purchasablePlots} أرض قابلة للشراء اللحظة دي.`,
    fundingAr,
    `الحدود: صمام قصر الشعب بيفتح من ذهب القصر فوق احتياطي ${PALACE_CONSTRUCTION_RESERVE} ذهب وبحد أقصى ${VALVE_CONSTRUCTION_MONTHLY_CAP} ذهب في الشهر. شراء الأرض العادية ما بيبنيش ولا بينتج لوحده — البناء خطوة تانية بفلوسها${cube?.isRocky ? '، والأرض دي صخرية فهي للمناجم اللي بتحتاج صخر' : ''}. ومفيش في اللعبة دلوقتي بيع أرضك لسوق ولا تأجير أرض لحد.`,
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
