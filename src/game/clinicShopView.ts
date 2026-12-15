import { getClothingShopStatus } from './chains';
import {
  getFoodShopStatus,
  RETAIL_FOOD_AR,
  SHELF_FOOD_KEYS,
} from './foodChannel';
import {
  CLINIC_MEDICINE_CAPACITY,
  CLINIC_PATIENTS_PER_MONTH,
  DISEASE_BY_ID,
  getClinicPanelView,
  isIncubating,
  MEDICINE_IMPORT_PRICE,
} from './health';
import { makeSlotKey } from './production';
import type { GameState, SlotIndex, ThemeId } from './types';

// ── V3.334 clinic/shop medicine/doctor/shelf honesty ──────────────
// One view over the same state the inspector panels read: the
// clinic's own medicine stock and last-month record, the kingdom's
// sick split by whether their disease needs medicine at all, and
// the shop shelf (food incl. bread, clothes, shoes) with what is
// still on the road. It declares the limits the numbers alone
// hide: medicine is imported monthly from the treasury to the
// People's Palace with no named pharmacy or seller, and it is NOT
// a good on the shop shelf; treatment runs once a month, sickest
// first, at most CLINIC_PATIENTS_PER_MONTH per staffed clinic, and
// a cold needs no medicine; the fee is paid by the patient then his
// adult household to the treasury and what nobody can pay is waived
// and counted, never minted; a shelf with stock still sells
// nothing without a seller or while maintenance is unpaid, and
// inbound goods are not on the shelf yet; the warehouse is
// wholesale only and never sells a household directly. No numbers
// changed.
export interface ClinicShopMedicineDoctorShelfView {
  titleAr: string;
  linesAr: string[];
  themeId: ThemeId | null;
  isClinic: boolean;
  isShop: boolean;
  staffed: boolean;
  degraded: boolean;
  medicineStock: number;
  medicineCapacity: number;
  kingdomSick: number;
  needingMedicine: number;
  noMedicineNeeded: number;
  treatedLastMonth: number;
  waitingLastMonth: number;
  hasLastMonthRecord: boolean;
  shelfTotal: number;
  shelfBread: number;
  inboundTotal: number;
  clothes: number;
  shoes: number;
}

export function clinicShopMedicineDoctorShelfView(
  state: GameState,
  cubeId: number,
  slot: SlotIndex,
  staffed: boolean
): ClinicShopMedicineDoctorShelfView {
  const cube = state.cubes[cubeId];
  const themeId = cube ? (slot === 0 ? cube.themeId : cube.secondThemeId) : null;
  const isClinic = themeId === 'clinic';
  const isShop =
    themeId === 'shop' || themeId === 'grand_market' || themeId === 'clothing_shop';
  const degraded = Boolean(cube?.degraded);
  const clinic = getClinicPanelView({
    cubes: state.cubes,
    citizens: state.citizens,
    health: state.health,
    staffedSlots: new Set(staffed ? [makeSlotKey(cubeId, slot)] : []),
    cubeId,
    slot,
    totalMonths: state.totalMonths,
    treasuryGold: state.gold,
  });
  let needingMedicine = 0;
  let noMedicineNeeded = 0;
  for (const c of state.citizens) {
    if (!c.illness || isIncubating(c.illness, state.totalMonths)) continue;
    const def = DISEASE_BY_ID.get(c.illness.diseaseId);
    if (def && def.medicineUnits > 0) needingMedicine += 1;
    else noMedicineNeeded += 1;
  }
  const food =
    themeId === 'shop' || themeId === 'grand_market'
      ? getFoodShopStatus(state.chains, cubeId, slot)
      : null;
  const clothing =
    themeId === 'clothing_shop'
      ? getClothingShopStatus(state.chains, cubeId, slot)
      : null;
  const shelfTotal = food?.totalOnShelf ?? 0;
  const shelfBread = food?.shelf.bread ?? 0;
  const inboundTotal = food
    ? [...SHELF_FOOD_KEYS, 'bread' as const].reduce(
        (sum, good) => sum + (food.inbound[good] ?? 0),
        0
      )
    : (clothing?.inbound.clothes ?? 0) + (clothing?.inbound.shoes ?? 0);
  const clothes = clothing?.store.clothes ?? 0;
  const shoes = clothing?.store.shoes ?? 0;
  const sellerAr = degraded
    ? 'الصيانة مش مدفوعة، فالمكان واقف ومش بيبيع ولا بيعالج لحد ما تتدفع'
    : staffed
      ? 'فيه حد شغال في المكان دلوقتي'
      : 'مفيش حد شغال في المكان دلوقتي، فاللي على الرف أو في العيادة مش بيتباع ولا بيتعالج بيه حد';

  const linesAr: string[] = isClinic
    ? [
        `الدواء: مخزون العيادة دي ${clinic.stock} من ${CLINIC_MEDICINE_CAPACITY} وحدة، وبيستورد أول الشهر من خزينة المملكة بـ${MEDICINE_IMPORT_PRICE} ذهب للوحدة وفلوسه بتروح لقصر الشعب — مفيش صيدلية مسماة ولا بائع دواء معروف، والدواء مش سلعة على رف المحل. الاستيراد بيحصل حتى لو العيادة من غير طبيب أو واقفة صيانة.`,
        `الطبيب: ${staffed ? 'فيه طبيب شغال في العيادة دي' : 'مفيش طبيب في العيادة دي'}، و${sellerAr}. أدوات الطبيب عدّته بس، مش شرط علاج، وفتح اللوحة لوحده ما بيعالجش حد.`,
        `المرضى: في المملكة ${clinic.kingdomSick} مريض ظهرت أعراضه، منهم ${needingMedicine} محتاج دواء العيادة و${noMedicineNeeded} مرضه خفيف مش محتاج دواء. اللي لسه في فترة الحضانة مش محسوبين هنا.`,
        `العلاج: مرة واحدة في الشهر، الأشد مرضًا الأول، وبحد أقصى ${CLINIC_PATIENTS_PER_MONTH} مريض للعيادة الشغالة، وكل مريض بيستهلك وحدات دواء مرضه من مخزون العيادة. ${clinic.hasLastMonthRecord ? `الشهر اللي فات اتعالج هنا ${clinic.treatedLastMonth} واستنى ${clinic.waitingLastMonth} من غير علاج.` : 'لسه مفيش شهر علاج مسجل للعيادة دي، فمفيش رقم شهر فات يتقال.'}`,
        `الرسوم: المريض يدفع الأول وبعده أهله الكبار في بيته، والفلوس بتروح لخزينة المملكة، واللي محدش يقدر يدفعه بيتلغي وبيتحسب ملغي — مفيش ذهب بيتصنع من العدم.`,
        `الرف: رف المحل حاجة تانية — أكل وملابس وأحذية للبيع للمواطنين، والدواء مش بيتباع من عليه. مخزن المملكة بالجملة بس ومش بيبيع للأسرة مباشرة.`,
      ]
    : [
        `الرف: ${food ? `على رف المحل ده ${shelfTotal} وحدة أكل، منها ${shelfBread} ${RETAIL_FOOD_AR.bread}، و${inboundTotal} وحدة لسه في الطريق ومش على الرف لحد ما توصل.` : `على رف المحل ده ${clothes} لبس و${shoes} حذاء، و${inboundTotal} وحدة لسه في الطريق ومش على الرف لحد ما توصل.`} اللي في مخزن المملكة مش على الرف ومش بيتباع للأسرة مباشرة — المخزن بالجملة بس.`,
        `البائع: ${sellerAr}. رف مليان من غير بائع أو بصيانة مش مدفوعة مش معناه إن المواطنين بيشتروا دلوقتي.`,
        `البيع: المواطن يشتري من الرف بفلوسه، واللي مش على الرف مش بيتباع حتى لو موجود في المخزن أو في الطريق. مبيعات الملابس والأحذية المعروضة في اللوحة للمملكة كلها، مش للمحل ده لوحده.`,
        `الدواء: مش سلعة على رف المحل — دواء العيادة مخزون لوحده بيستورد من خزينة المملكة أول الشهر، ومفيش صيدلية مسماة ولا بائع دواء معروف.`,
        `الطبيب: مكانه العيادة بس، وبيعالج مرة في الشهر الأشد مرضًا الأول وبحد أقصى ${CLINIC_PATIENTS_PER_MONTH} مريض للعيادة الشغالة. في المملكة دلوقتي ${clinic.kingdomSick} مريض ظهرت أعراضه، منهم ${needingMedicine} محتاج دواء و${noMedicineNeeded} مرضه خفيف مش محتاج دواء.`,
        `الحدود: فتح اللوحة ما بيبيعش ولا بيعالج، واللي في الطريق مش وصول مضمون بتاريخ، والرف الفاضي سببه النقل أو المخزن أو المنتج — مش رقم بيتخترع.`,
      ];

  return {
    titleAr: 'العيادة والمحل — دواء وطبيب ورف',
    linesAr,
    themeId,
    isClinic,
    isShop,
    staffed,
    degraded,
    medicineStock: clinic.stock,
    medicineCapacity: CLINIC_MEDICINE_CAPACITY,
    kingdomSick: clinic.kingdomSick,
    needingMedicine,
    noMedicineNeeded,
    treatedLastMonth: clinic.treatedLastMonth,
    waitingLastMonth: clinic.waitingLastMonth,
    hasLastMonthRecord: clinic.hasLastMonthRecord,
    shelfTotal,
    shelfBread,
    inboundTotal,
    clothes,
    shoes,
  };
}
