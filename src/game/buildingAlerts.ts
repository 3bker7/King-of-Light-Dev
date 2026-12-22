// V3.324 — alerts problem/cause/fix honesty: one view declares
// what each "!" really means and what its routes do not guarantee;
// degraded upkeep is one cube-level alert naming its real payer
// (crown treasury + palace valve in settlement order, or the
// private owner's own wallet), a warehouse-covered shortage opens
// no purchase route, and a waiting private project prices its
// derived build + material/import total against the owner's funds.
// No numbers or alert logic changed beyond those truth fixes.
// V3.56 — yellow "!" alerts, derived live from real state.
// V3.61 — ONE derivation for badge AND card, with exact wanted amounts:
// the 3D badge (WorldEngine) and the Inspector card both read this, so
// a badge can never stand silent inside (owner V3.60 mosque photo) and
// a card never appears without its badge. Every alert states exactly
// what is wanted from real logic: unpaid upkeep in gold against the
// live treasury, crew needed/have/missing (partial crew included),
// the named missing input with cycle need vs warehouse stock, the
// investment applicant with land/project/reserve/grant breakdown, or
// the private owner with build cost vs his wealth. Nothing is stored:
// solve the problem in state and badge + card vanish together.
import { BASE_BUY_PRICES, THEMES } from './constants';
import { computeUpkeepDue } from './classes';
import { derivedBuildCost } from './pricing';
import { formatGoldAmountAr, treasuryExactGold } from './silver';
import { STRINGS } from './strings';
import { computeEmploymentCounts } from './workerCounts';
import {
  alertsCountAr, alliesCountAr, plotsCountAr,
  timesCountAr, unitsCountAr, unitsObjectCountAr, unitsObjectOfAr, workersCountAr,
  workersObjectCountAr,
} from './countNounAr';
import type {
  Citizen,
  Cube,
  LandRequest,
  PriceMap,
  ShortageReason,
  ThemeId,
  TradedResourceKey,
  Warehouse,
} from './types';

export type BuildingAlertKind =
  | 'unstaffed'
  | 'degraded'
  | 'shortage'
  | 'land_request'
  | 'project_waiting';

export interface BuildingAlert {
  cubeId: number;
  slot: 0 | 1;
  themeId: ThemeId | null;
  kind: BuildingAlertKind;
  titleAr: string;
  detailAr: string;
  remedyAr: string;
  /** V3.194: the real missing input for a shortage alert, so the
   *  "!" route boxes can build/buy/request exactly that — never a
   *  generic or impossible route (residents are not for sale). */
  missingResource?: TradedResourceKey | null;
  missingQty?: number;
  /** V3.324: who really pays a degraded cube's upkeep. */
  upkeepPayer?: 'crown' | 'private_owner';
}

/** V3.194 (احمد): tapping "!" opens four choice boxes whose routes
 *  depend on the case — shortage offers build/buy/request for the
 *  missing input; unstaffed offers housing/advisor (never "buy
 *  residents"); upkeep offers treasury/bourse/advisor. Every route
 *  is a real surface/action, first box always goes to the place. */
export type AlertRouteId =
  | 'go' | 'build' | 'bourse' | 'request'
  | 'house' | 'advisor' | 'embassy' | 'kingdom';

export interface AlertRoute {
  id: AlertRouteId;
  labelAr: string;
  hintAr: string;
  resource?: TradedResourceKey;
  quantity?: number;
  themeId?: ThemeId;
  /** V3.359: set when the route's place is level-locked — the
   *  button renders disabled with this reason named before any
   *  press, never a silent no-op or a lock bypass. */
  lockedReasonAr?: string;
}

const SHORTAGE_RESOURCE: Record<Exclude<ShortageReason, null>, TradedResourceKey | null> = {
  no_water: 'water', no_crops: 'crops', no_wheat: 'wheat',
  no_seeds: 'seeds', no_flour: 'flour', no_cotton: null,
  no_fruit: 'fruit', no_cloth: null, no_hide: 'hide',
  no_leather: 'leather', no_iron: 'iron', no_wood: 'wood',
  no_iron_wood: 'iron',
  no_bread_protein: 'bread', no_gold_gem: 'goldOre',
  no_surplus_food: 'crops', loss_making: null,
};

/** V3.257: composite shortage reasons name two possible inputs —
 *  the route must follow the input that is ACTUALLY short, by
 *  comparing the building's own inputs against warehouse stock,
 *  never the first candidate by default (wood-only shortage was
 *  routed to iron). Returns every actually-missing candidate so
 *  the remedy can name them all; the route follows the first. */
const COMPOSITE_SHORTAGE_INPUTS: Partial<
  Record<Exclude<ShortageReason, null>, TradedResourceKey[]>
> = {
  no_iron_wood: ['iron', 'wood'],
  no_bread_protein: ['bread', 'lamb', 'beef'],
  no_gold_gem: ['goldOre', 'gem'],
};

export interface ActualShortageInput {
  resource: TradedResourceKey;
  quantity: number;
  /** Every candidate input actually below its cycle need. */
  missing: Array<{ resource: TradedResourceKey; quantity: number }>;
}

export function actualShortageInput(
  themeId: ThemeId | null,
  shortage: Exclude<ShortageReason, null>,
  warehouse?: Warehouse
): ActualShortageInput | null {
  const candidates = COMPOSITE_SHORTAGE_INPUTS[shortage];
  const inputs = themeId ? (THEMES[themeId]?.inputs ?? []) : [];
  if (candidates && warehouse && inputs.length > 0) {
    const missing = inputs
      .filter((inp) => candidates.includes(inp.resource))
      .map((inp) => ({
        resource: inp.resource,
        quantity: inp.amount - Math.max(0, Math.floor(warehouse[inp.resource] ?? 0)),
      }))
      .filter((m) => m.quantity > 0);
    if (missing.length > 0) {
      return { resource: missing[0].resource, quantity: missing[0].quantity, missing };
    }
    // Stock now covers every candidate: the stored shortage is
    // stale, so no material route is honest.
    return null;
  }
  const fallback = SHORTAGE_RESOURCE[shortage];
  // V3.324: follow the input actually below its cycle need in the
  // central warehouse. A covered mapped input opens no purchase
  // route (the stamp may be waiting on the building's own store,
  // transport, crew or upkeep — buying another unit solves none).
  if (warehouse && inputs.length > 0) {
    const missing = inputs
      .map((inp) => ({
        resource: inp.resource,
        quantity: inp.amount - Math.max(0, Math.floor(warehouse[inp.resource] ?? 0)),
      }))
      .filter((m) => m.quantity > 0);
    const mapped = fallback
      ? missing.find((m) => m.resource === fallback)
      : undefined;
    if (mapped) return { resource: mapped.resource, quantity: mapped.quantity, missing };
    if (fallback && inputs.some((i) => i.resource === fallback)) {
      // Mapped input covered; another input may still be short.
      if (missing.length > 0) {
        return { resource: missing[0].resource, quantity: missing[0].quantity, missing };
      }
      return null;
    }
    if (!fallback && missing.length > 0) {
      return { resource: missing[0].resource, quantity: missing[0].quantity, missing };
    }
    if (!fallback) return null;
  }
  if (!fallback) return null;
  const matchInput = inputs.find((i) => i.resource === fallback);
  const stock = warehouse
    ? Math.max(0, Math.floor(warehouse[fallback] ?? 0))
    : 0;
  const quantity = matchInput ? Math.max(1, matchInput.amount - stock) : 1;
  return { resource: fallback, quantity, missing: [{ resource: fallback, quantity }] };
}

export function alertRoutes(
  alert: BuildingAlert,
  playerLevel = 2,
  isDeveloper = false
): AlertRoute[] {
  const go: AlertRoute = {
    id: 'go', labelAr: 'الذهاب للمكان المقصود',
    hintAr: 'الكاميرا تتحرك للمبنى نفسه بس، من غير حل أو صرف',
  };
  // V3.359: the bourse opens at level 2 everywhere else (panel,
  // advisor gate, material card, TRADE_RESOURCE) — an alert route
  // must not silently open nothing at level 1, nor instant-buy
  // around the lock. Locked routes name the reason up front.
  const bourseLocked = !isDeveloper && playerLevel < 2;
  const bourseLockReasonAr =
    `البورصة تفتح في المستوى 2 ومستواك الآن ${Math.max(1, Math.floor(playerLevel) || 1)}`;
  const openBourse = (hintAr: string): AlertRoute => bourseLocked
    ? {
        id: 'bourse', labelAr: 'فتح البورصة — مقفول',
        hintAr: `${bourseLockReasonAr}\nفالزر ده مش هيفتحها لسه`,
        lockedReasonAr: bourseLockReasonAr,
      }
    : { id: 'bourse', labelAr: 'فتح البورصة', hintAr };
  const res = alert.missingResource ?? null;
  const qty = Math.max(1, alert.missingQty ?? 1);
  const resAr = res ? (RESOURCE_AR[res] ?? res) : '';
  switch (alert.kind) {
    case 'shortage':
      if (res) return [
        go,
        { id: 'build', labelAr: `جهّز بناء مصدر ${resAr}`, hintAr: 'يجهز المنتج بقائمة البناء، مش بيبنيه فورًا', resource: res },
        bourseLocked
          ? { id: 'bourse', labelAr: 'شراء من البورصة — مقفول', hintAr: `${bourseLockReasonAr}\nفالشراء الفوري مش متاح لسه؛\nابنِ المصدر أو انشر طلب شراء`, lockedReasonAr: bourseLockReasonAr }
          : { id: 'bourse', labelAr: 'شراء من البورصة', hintAr: `شراء ${unitsObjectCountAr(qty)} ${resAr} فورًا للمخزن المركزي بسعر البورصة،\nولسه وصوله للمبنى على النقل أو المحل`, resource: res, quantity: qty },
        { id: 'request', labelAr: 'نشر طلب شراء', hintAr: 'ضمان محجوز، بلا تاريخ تسليم مضمون', resource: res, quantity: qty },
      ];
      return [
        go,
        { id: 'advisor', labelAr: 'فتح المستشار', hintAr: 'بيفتح المستشار بس، مش بيصلح التوقف بنفسه' },
        openBourse('بيفتح البورصة للأسعار بس، الشراء قرارك'),
        { id: 'embassy', labelAr: 'السفارات الثنائية', hintAr: 'بيفتح السفارات بس، من غير إرسال أو تسليم مضمون' },
      ];
    case 'unstaffed':
      // Residents cannot be bought — housing, jobs and advice only.
      return [
        go,
        { id: 'house', labelAr: 'جهّز بيتًا', hintAr: 'يجهز بيتًا؛ السكان مش للشراء، بلا وصول مضمون', themeId: 'house' },
        { id: 'advisor', labelAr: 'فتح المستشار', hintAr: 'بيفتح المستشار بس؛ التعيين تلقائي ومش بيتم من الزر' },
        { id: 'build', labelAr: 'جهّز محلًا', hintAr: 'يجهز محلًا، مش بيبنيه ولا يجيب سكان فورًا', themeId: 'shop' },
      ];
    case 'degraded':
      if (alert.upkeepPayer === 'private_owner') return [
        go,
        { id: 'advisor', labelAr: 'فتح المستشار', hintAr: 'حالة صاحب المشروع؛ صيانته من ماله هو مش من خزينتك' },
        openBourse('أسعار بس، مش بيدفع صيانة صاحب المشروع'),
        { id: 'embassy', labelAr: 'السفارات الثنائية', hintAr: 'بيفتح السفارات بس، من غير دفع أو تسليم مضمون' },
      ];
      return [
        go,
        { id: 'kingdom', labelAr: 'خزينة المملكة', hintAr: 'بيفتح الخزينة بس؛ الصيانة بتتدفع شهريًا مش فورًا من الزر' },
        openBourse('بيع فائض باختيارك لتوفير ذهب الصيانة'),
        { id: 'advisor', labelAr: 'فتح المستشار', hintAr: 'حالة المال واللي عليك، من غير دفع بنفسه' },
      ];
    case 'land_request':
      return [
        go,
        { id: 'advisor', labelAr: 'قرار الاستثمار', hintAr: 'القرار نفسه من المستشار: قبول أو رفض' },
        { id: 'build', labelAr: 'جهّز المشروع بنفسك', hintAr: 'يجهز المشروع، مش بيقبل الطلب ولا يلغيه', themeId: alert.themeId ?? undefined },
        { id: 'embassy', labelAr: 'السفارات الثنائية', hintAr: 'بيفتح السفارات بس، من غير مساعدة مضمونة' },
      ];
    case 'project_waiting':
      return [
        go,
        { id: 'advisor', labelAr: 'فتح المستشار', hintAr: 'بيفتح المستشار بس؛ البناء على صاحب المشروع شهريًا' },
        openBourse('بيفتح البورصة للأسعار بس، مش بيدفع لصاحب المشروع'),
        { id: 'embassy', labelAr: 'السفارات الثنائية', hintAr: 'بيفتح السفارات بس، من غير مساعدة مضمونة' },
      ];
  }
}

export interface BuildingAlertProblemCauseFixView {
  total: number;
  cubes: number;
  selectedTotal: number;
  counts: Record<BuildingAlertKind, number>;
  linesAr: string[];
}

/** V3.324: one honest view the Inspector renders above the alert
 *  cards of the selected cube — problem, cause and fix limits for
 *  every kind, from the same live derivation as badge and card. */
export function buildingAlertProblemCauseFixView(input: {
  alerts: readonly BuildingAlert[];
  selectedCubeId?: number | null;
  alliedCount?: number;
}): BuildingAlertProblemCauseFixView {
  const counts: Record<BuildingAlertKind, number> = {
    unstaffed: 0, degraded: 0, shortage: 0,
    land_request: 0, project_waiting: 0,
  };
  const cubeIds = new Set<number>();
  for (const a of input.alerts) {
    counts[a.kind]++;
    cubeIds.add(a.cubeId);
  }
  const selectedTotal = input.selectedCubeId == null
    ? 0
    : input.alerts.filter((a) => a.cubeId === input.selectedCubeId).length;
  const alliedCount = input.alliedCount ?? 0;
  const linesAr: string[] = [
    // V3.1674: every count names its unit; the old glued line
    // printed bare kind counts with no unit at all.
    // V3.1695: counted-noun form follows the count (3-10 plural,
    // 2 dual) instead of the fixed 11-99 form for every count.
    `${alertsCountAr(input.alerts.length)} على ${plotsCountAr(cubeIds.size)}؛ هنا ${alertsCountAr(selectedTotal)}`,
    `صيانة ${alertsCountAr(counts.degraded)} · طاقم ${alertsCountAr(counts.unstaffed)} · مدخل ${alertsCountAr(counts.shortage)}`,
    `استثمار ${alertsCountAr(counts.land_request)} · خاص ${alertsCountAr(counts.project_waiting)}`,
    'مش مخزن ولا وعد، ما بيصرفش؛ حل تنبيه واحد ما بيمسحش.',
    'الصيانة تنبيه واحد للقطعة؛ المملكة شهريًا، والخاص من مال صاحبه.',
    'نقص الطاقم بالأرقام؛ التعيين تلقائي، والسكان مش للشراء، بلا تاريخ مضمون.',
    'المخزن المركزي مغطي؟ المشكلة نقل أو طاقم أو صيانة، مش شراء.',
    alliedCount > 0
      ? `طلب الاستثمار بالمستشار؛ طلب الحليف عند ${alliesCountAr(alliedCount)} بلا تسليم مضمون.`
      : 'طلب الاستثمار بالمستشار؛ من غير حليف، السفارات الثنائية بس.',
    'المشروع الخاص شهريًا بقدرة صاحبه؛ تكرار الفشل بيرجع الأرض للتاج.',
  ];
  return {
    total: input.alerts.length,
    cubes: cubeIds.size,
    selectedTotal,
    counts,
    linesAr,
  };
}

const SHORTAGE_LABEL_AR: Record<Exclude<ShortageReason, null>, string> = {
  no_water: 'لا توجد مياه كافية',
  no_crops: 'لا توجد محاصيل كافية',
  no_wheat: 'لا يوجد قمح كافٍ',
  no_seeds: 'لا بذور قمح — يشتريها الفلاح من أقرب محل',
  no_flour: 'لا يوجد دقيق كافٍ',
  no_cotton: 'لا يوجد قطن كافٍ',
  no_fruit: 'لا توجد فاكهة كافية للمنحل',
  no_cloth: 'لا يوجد قماش كافٍ',
  no_hide: 'لا يوجد جلد خام كافٍ',
  no_leather: 'لا يوجد جلد مدبوغ كافٍ',
  no_iron: 'لا يوجد حديد كافٍ',
  no_wood: 'لا يوجد خشب كافٍ',
  no_iron_wood: 'ينقص الحديد أو الخشب',
  no_bread_protein: 'ينقص الخبز أو اللحم',
  no_gold_gem: 'ينقص خام الذهب أو الأحجار الكريمة',
  no_surplus_food: 'لا يوجد فائض طعام فوق حاجة السكان',
  loss_making: 'متوقف بقرار صاحبه — المدخلات أغلى من المنتج الآن',
};

const RESOURCE_AR: Record<string, string> = {
  water: 'مياه', crops: 'محاصيل', wheat: 'قمح', flour: 'دقيق',
  cotton: 'قطن', flax: 'كتان', cloth: 'قماش', hide: 'جلد خام',
  leather: 'جلد مدبوغ', iron: 'حديد', wood: 'خشب', bread: 'خبز',
  fish: 'سمك', fruit: 'فاكهة', dates: 'تمر', honey: 'عسل', tea: 'شاي', wool: 'صوف', brick: 'طوب', glass: 'زجاج', coal: 'فحم', steel: 'صلب', rubber: 'مطاط', gears: 'تروس', lamb: 'لحم ضأن', beef: 'لحم بقر',
  stone: 'حجر', copper: 'نحاس', clothes: 'ملابس', shoes: 'أحذية',
  // V3.1769: the six traded resources this map missed fell
  // back to their raw English key on the alert face.
  goldOre: 'خام الذهب', gem: 'أحجار كريمة', tools: 'أدوات',
  jewelry: 'مجوهرات', oil: 'بترول', seeds: 'بذور القمح',
};

/**
 * Exact amount in its real denomination: a fractional gold figure
 * is gold+silver («11 ذهب و25 فضة»), never bare decimal gold
 * («11.25 ذهب») — the same face every other card uses.
 */
function fmtGold(n: number): string {
  return formatGoldAmountAr(n);
}

export function deriveBuildingAlerts(input: {
  cubes: readonly Cube[];
  citizens: readonly Citizen[];
  landRequests: readonly LandRequest[];
  /** Live treasury, for the exact degraded-upkeep wanted amount. */
  gold?: number;
  treasurySilver?: number;
  palaceGold?: number;
  palaceSilver?: number;
  prices?: PriceMap;
  population?: number;
  totalMonths?: number;
  warehouse?: Warehouse;
  /** computeStaffing's staffed slots (`cubeId:slot`); when present the
   *  unstaffed verdict is the engine's own, not a second guess. */
  staffedSlots?: ReadonlySet<string>;
  /** V3.2266: name records for a land-request applicant who
   *  died or left while his request stands (pruned only at
   *  the monthly pass / hydrate / approve-lapse). */
  eternalRecord?: readonly unknown[];
  departureRecord?: readonly unknown[];
}): BuildingAlert[] {
  const alerts: BuildingAlert[] = [];
  const citizenById = new Map(input.citizens.map((c) => [c.id, c]));
  // V3.629: real crew per exact slot — a registered adult seat
  // in that slot of a standing building. Raw job records counted
  // a child holder, a worker seated in the other slot, and a
  // crew in a degraded stopped building as working, hiding the
  // alert or falsifying its crew/missing counts.
  const cubeById = new Map(input.cubes.map((c) => [c.id, c]));
  const crew = new Map<string, number>();
  const employment = computeEmploymentCounts(
    input.cubes, input.citizens, input.totalMonths
  );
  for (const [key, seated] of employment.bySlot) {
    const cube = cubeById.get(Number(key.split(':')[0]));
    if (cube && cube.owner === 'player' && !cube.degraded) {
      crew.set(key, seated.length);
    }
  }
  const requestByCube = new Map(input.landRequests.map((r) => [r.cubeId, r]));
  // V3.324: next settlement's upkeep from the same function the
  // monthly processor charges (it settles month totalMonths + 1),
  // at today's population/land/building counts — balances and
  // counts can still move before that boundary.
  const upkeep = computeUpkeepDue(
    input.cubes as Cube[],
    input.population ?? input.citizens.length,
    input.totalMonths === undefined ? undefined : input.totalMonths + 1
  );
  const crownUpkeepTotal = upkeep.kingdomTerms + input.cubes.reduce(
    (sum, c) => typeof c.privateOwnerId === 'number'
      ? sum
      : sum + (upkeep.perCube.get(c.id) ?? 0),
    0
  );
  // V3.1624: exact purses (forged silver clamped 99.5, NaN and
  // negative zero) — raw silver invented/hid/subtracted gold.
  const treasuryValue = typeof input.gold === 'number'
    ? treasuryExactGold(input.gold, input.treasurySilver)
    : null;
  const palaceValue = typeof input.palaceGold === 'number'
    ? treasuryExactGold(input.palaceGold, input.palaceSilver)
    : null;

  for (const cube of input.cubes) {
    // V3.95: a pending investment request may target a NEUTRAL
    // purchasable plot — its yellow "!" must still stand there (the
    // owner saw requests in the advisor with no badge on the land).
    if (cube.owner !== 'player' && !requestByCube.has(cube.id)) continue;
    const slots: Array<{ slot: 0 | 1; themeId: ThemeId | null; shortage: ShortageReason }> = [
      { slot: 0, themeId: cube.themeId, shortage: cube.shortage },
      { slot: 1, themeId: cube.secondThemeId, shortage: cube.secondShortage },
    ];
    let alerted = false;
    // V3.324: degraded is one cube-level flag — one alert naming
    // every building on the plot and its real payer, never one
    // duplicate per slot each claiming the whole cube due.
    if (cube.degraded && (cube.themeId || cube.secondThemeId)) {
      const nameList = [cube.themeId, cube.secondThemeId]
        .filter((t): t is ThemeId => Boolean(t))
        .map((t) => STRINGS.themes[t]?.name ?? t);
      const names = nameList.join(' و');
      // V3.845: each building name its own visual line — two long
      // names joined reached 12 words (احمد law 2026-12-17).
      const namesAr = nameList.join('\n');
      const due = upkeep.perCube.get(cube.id) ?? 0;
      const privateOwnerId = typeof cube.privateOwnerId === 'number'
        ? cube.privateOwnerId : null;
      if (privateOwnerId !== null) {
        const owner = citizenById.get(privateOwnerId);
        const ownerFunds = owner
          ? treasuryExactGold(owner.wealth, owner.wageSilver)
          : 0;
        const shortfall = Math.max(0, due - ownerFunds);
        alerts.push({
          cubeId: cube.id, slot: 0, themeId: cube.themeId ?? cube.secondThemeId,
          kind: 'degraded', upkeepPayer: 'private_owner',
          titleAr: `${names} متوقف عن العمل`,
          detailAr: `${namesAr}\nصيانة القطعة غير مدفوعة.\nالمطلوب مع دفع الشهر الجاي ${fmtGold(due)}،\nودي صيانة صاحب المشروع الخاص ${owner?.name ?? 'المواطن'} من ماله\nهو (معاه ${fmtGold(ownerFunds)} دلوقتي)،\nمش من خزينة المملكة ولا قصر الشعب،\nفهي خارج الخدمة حتى تُدفع.`,
          remedyAr: shortfall > 0
            ? `صاحب المشروع ناقصه ${fmtGold(shortfall)} على الأقل على صيانة\nالشهر الجاية؛ الدفع من ماله مع دفع الشهر،\nوأزرار الطريق بتفتح أماكن بس ومش بتدفع عنه.`
            : 'مال صاحب المشروع يكفي صيانة القطعة دلوقتي،\nوبتتدفع من ماله في الشهر الجاية لو فضل يكفي؛\nأزرار الطريق بتفتح أماكن بس ومش بتدفع عنه.',
        });
      } else {
        // V3.845: treasury/palace/total each own visual line —
        // joined they reached 19 words (احمد law 2026-12-17).
        const fundsAr = treasuryValue !== null
          ? `\nخزينتك ${fmtGold(treasuryValue)}.${palaceValue !== null ? `\nقصر الشعب ${fmtGold(palaceValue)}.` : ''}\nصيانة المملكة كلها في الدفعة دي\n${fmtGold(crownUpkeepTotal)} بعدد النهاردة.`
          : '';
        alerts.push({
          cubeId: cube.id, slot: 0, themeId: cube.themeId ?? cube.secondThemeId,
          kind: 'degraded', upkeepPayer: 'crown',
          titleAr: `${names} متوقف عن العمل`,
          detailAr: `${namesAr}\nصيانة القطعة غير مدفوعة.\nالمطلوب مع دفع الشهر الجاي ${fmtGold(due)}.${fundsAr}\nفهي خارج الخدمة حتى تُدفع.`,
          remedyAr: 'الصيانة بتتدفع شهريًا من الخزينة وقصر الشعب بترتيب\nالدفع، مش فورًا من الزر؛\nرصيد النهاردة مش ضمان لأن الأجور واللي عليك والأعداد ممكن\nتتحرك قبل الدفع.',
        });
      }
      alerted = true;
    }
    for (const { slot, themeId, shortage } of slots) {
      if (!themeId) continue;
      const name = STRINGS.themes[themeId]?.name ?? themeId;
      const workers = THEMES[themeId]?.workers ?? 0;
      const staffed = crew.get(`${cube.id}:${slot}`) ?? 0;
      const poolUnstaffed = input.staffedSlots
        ? !input.staffedSlots.has(`${cube.id}:${slot}`)
        : staffed < workers;
      if (workers > 0 && poolUnstaffed) {
        const missing = Math.max(0, workers - staffed);
        alerts.push({
          cubeId: cube.id, slot, themeId, kind: 'unstaffed',
          titleAr: `${name} بلا طاقم كامل`,
          // V3.1724: counted forms («2 عاملان», «3 عمال»).
          // V3.1917: the seated count names its workers too; it
          // printed bare («ويعمل فيه 1 الآن») beside named
          // needed/missing counts.
          // V3.1928: needed/missing are amounts after a verb
          // («يحتاج 2 عاملين», «ينقص 2 عاملين»); the seated
          // subject stays nominative («يعمل فيه 2 عاملان»).
          detailAr: missing > 0
            ? `${name} يحتاج ${workersObjectCountAr(workers)} ليعمل،\nويعمل فيه ${workersCountAr(staffed)} الآن — من جوه ينقص\n${workersObjectCountAr(missing)} بالضبط.`
            : `${name} يحتاج ${workersObjectCountAr(workers)} ومعيّن فيه ${workersCountAr(staffed)}،\nلكن توزيع العمالة لم يعتمد طاقمه كاملاً بعد —\nمن جوه عايز اعتماد الطاقم.`,
          remedyAr: 'الحل سكان بالغين بلا عمل يتعينوا تلقائيًا أو سكن\nوخدمات تجذبهم؛ السكان مش للشراء ومفيش تاريخ تعيين مضمون.',
        });
        alerted = true;
        // V3.292: a shortage on the same building stays visible too.
      }
      if (shortage) {
        const inputs = THEMES[themeId]?.inputs ?? [];
        const exact = input.warehouse && inputs.length > 0
          ? inputs
              .map((inp) => {
                const stock = Math.max(0, Math.floor(input.warehouse![inp.resource] ?? 0));
                // V3.1674: stock and shortage name «وحدة» like the
                // stewardship stock line; they ended bare.
                // V3.1928: the cycle amount names its units too
                // («يحتاج 2 وحدتي قمح» since V3.2011), and the shortage amount
                // after «ينقص» takes the oblique dual.
                return `يحتاج ${unitsObjectOfAr(inp.amount, RESOURCE_AR[inp.resource] ?? inp.resource)} في الدورة\nوبالمخزن ${unitsCountAr(stock)} — ينقص ${unitsObjectCountAr(Math.max(0, inp.amount - stock))}`;
              })
              .join('\n')
          : null;
        // V3.257: route to the input actually short (inputs vs
        // stock), and name every actually-missing input.
        const actual = actualShortageInput(themeId, shortage, input.warehouse);
        const missingNames = actual
          ? actual.missing.map((m) => RESOURCE_AR[m.resource] ?? m.resource).join(' و')
          : null;
        alerts.push({
          cubeId: cube.id, slot, themeId, kind: 'shortage',
          missingResource: actual?.resource ?? null,
          missingQty: actual?.quantity ?? 1,
          titleAr: `${name} متوقف لنقص مدخل`,
          // V3.794: every visual line under 12 words (احمد law);
          // header, each exact input, and the tail on own lines.
          detailAr: exact
            ? `${name}: ${SHORTAGE_LABEL_AR[shortage]}\n${exact}\n${actual ? 'الإنتاج متوقف حتى يتوفر الناقص ويوصل للمبنى.' : 'المخزن المركزي مغطي المدخل دلوقتي، مش شراء جديد.\nالتوقف عند مخزن المبنى أو النقل أو الطاقم أو الصيانة.'}`
            : `${name}: ${SHORTAGE_LABEL_AR[shortage]}\nالإنتاج متوقف حتى يتوفر.`,
          remedyAr: missingNames
            ? `وفّر ${missingNames} الناقص من منتجه أو من السوق،\nووصوله للمخزن المركزي مش معناه إنه وصل للمبنى فورًا.`
            : 'راجع مخزن المبنى والنقل والطاقم والصيانة من المستشار؛\nشراء مدخل مغطى في المخزن المركزي مش هيصلح التوقف.',
        });
        alerted = true;
      }
    }
    if (alerted) continue;
    // Empty plot: a pending investment request or a private project
    // waiting to build is what this plot wants.
    const req = requestByCube.get(cube.id);
    if (req && !cube.themeId) {
      const applicant = citizenById.get(req.citizenId);
      // V3.2266: an absent applicant is named from the
      // eternal/departure records (last well-formed entry
      // each, mirroring V3.2264) with a status suffix and
      // past-tense «طلب بناء» — never «مواطن يريد بناء»
      // for a man no longer here.
      const recordedName = (record: readonly unknown[] | undefined) => {
        const entries = Array.isArray(record) ? record : [];
        for (let i = entries.length - 1; i >= 0; i--) {
          const rec = entries[i] as
            { citizenId?: unknown; name?: unknown } | null;
          if (rec && rec.citizenId === req.citizenId &&
            typeof rec.name === 'string' && rec.name.trim()) {
            return rec.name;
          }
        }
        return null;
      };
      const themeNameAr =
        STRINGS.themes[req.businessThemeId]?.name ?? req.businessThemeId;
      const deadName = applicant ? null : recordedName(input.eternalRecord);
      const departedName = applicant || deadName
        ? null : recordedName(input.departureRecord);
      const applicantLineAr = applicant
        ? `${applicant.name} يريد بناء ${themeNameAr} هنا`
        : deadName
          ? `${deadName} · متوفى\nطلب بناء ${themeNameAr} هنا`
          : departedName
            ? `${departedName} · غادر المملكة\nطلب بناء ${themeNameAr} هنا`
            : `مواطن مش موجود دلوقتي\nطلب بناء ${themeNameAr} هنا`;
      const grantAsk = req.grantAsk ?? 0;
      const projectCost = req.projectCost ?? Math.max(0, req.totalCost - req.price);
      const reserveGold = req.reserveGold ?? 0;
      alerts.push({
        cubeId: cube.id, slot: 0, themeId: req.businessThemeId, kind: 'land_request',
        titleAr: 'طلب استثمار ينتظر قرارك',
        // V3.866: applicant/building and the reason each own visual
        // line — joined they reached 16 words (احمد law 2026-12-17).
        // V3.971: the grant beside land+project+reserve must
        // declare it covers the land+project deficit only —
        // reserve and working capital are never financed.
        detailAr: `${applicantLineAr}\n${req.reasonAr} .\nالأرض ${req.price} ذهب + المشروع ${projectCost} ذهب + احتياطي ${reserveGold} ذهب،\nيمتلك ${req.selfContribution} ذهب${grantAsk > 0 ?` ويطلب منحة ${grantAsk} ذهب بالضبط` : ' ولا يطلب منحة'}.\nالمنحة لعجز الأرض والمشروع بس،\nالاحتياطي ومال التشغيل مش مموّلين.`,
        remedyAr: 'اقبل أو ارفض من قسم «طلبات استثمار المواطنين» في\nالمستشار؛ بناء المشروع بنفسك بيجهزه لو مؤهل ومش بيقبل\nالطلب ولا بيلغيه.',
      });
      // V3.292: a private project waiting on the same plot is not hidden.
    }
    if (!cube.themeId && typeof cube.privateOwnerId === 'number' && cube.privateIntendedTheme) {
      const owner = citizenById.get(cube.privateOwnerId);
      const buildCost = derivedBuildCost(cube.privateIntendedTheme, input.prices);
      // V3.324: the owner's real bill is derived build + material
      // warehouse charge + import charge, against wealth + wage
      // silver — the same formula private construction charges.
      let materialSilver = 0;
      const matCosts = THEMES[cube.privateIntendedTheme]?.materialCosts ?? {};
      for (const [res, needed] of Object.entries(matCosts) as Array<[TradedResourceKey, number]>) {
        if (needed <= 0) continue;
        const have = input.warehouse
          ? Math.max(0, input.warehouse[res] ?? 0) : 0;
        const fromWh = Math.min(have, needed);
        const missing = needed - fromWh;
        const unitPrice = input.prices?.[res] ?? BASE_BUY_PRICES[res] ?? 1;
        materialSilver += fromWh * unitPrice;
        if (missing > 0) materialSilver += Math.round(missing * unitPrice * 1.25 * 2) / 2;
      }
      const totalGold = buildCost + materialSilver / 100;
      const ownerFunds = owner
        ? treasuryExactGold(owner.wealth, owner.wageSilver)
        : null;
      const retries = cube.privateBuildRetries ?? 0;
      alerts.push({
        cubeId: cube.id, slot: 0, themeId: cube.privateIntendedTheme, kind: 'project_waiting',
        titleAr: 'مشروع خاص ينتظر البناء',
        // V3.866: bill parts, owner funds, shortfall and retries
        // each own visual line — joined they reached 13 words
        // (احمد law 2026-12-17).
        detailAr: `${owner?.name ?? 'مواطن'} اشترى هذه الأرض لبناء ${STRINGS.themes[cube.privateIntendedTheme]?.name ?? cube.privateIntendedTheme} ولم يُبنَ\nبعد — فاتورته دلوقتي ${fmtGold(totalGold)}\nبناء ${fmtGold(buildCost)} وخامات واستيراد ${fmtGold(materialSilver / 100)}${ownerFunds !== null ?`\nومعاه ${fmtGold(ownerFunds)}${ownerFunds < totalGold ? `\nينقصه ${fmtGold(totalGold - ownerFunds)}` : ''}` : ''}\nمحاولات البناء الفاشلة المسجلة ${timesCountAr(retries)}.`,
        remedyAr: 'بيتبني تلقائيًا في المحاولة الشهرية لو الأرض صالحة وصاحبه\nيقدر على الفاتورة كلها؛ أزرار الطريق بتفتح أماكن بس\nومش بتدفع عنه، وتكرار الفشل بيرجع الأرض للتاج.',
      });
    }
  }
  return alerts;
}

export function alertForCube(
  alerts: readonly BuildingAlert[],
  cubeId: number
): BuildingAlert | null {
  return alerts.find((a) => a.cubeId === cubeId) ?? null;
}

/** V3.292: every simultaneous alert for one cube — multiplicity
 *  must never hide a real problem behind the first one. */
export function alertsForCube(
  alerts: readonly BuildingAlert[],
  cubeId: number
): BuildingAlert[] {
  return alerts.filter((a) => a.cubeId === cubeId);
}

/** V3.57 — live signal signature: any change in requests, grant
 *  asks, treasury (grant affordability) or building alerts changes
 *  this string, so every surface can re-derive the instant state
 *  moves — no stored copies, no manual refresh anywhere. */
export function liveSignalSignature(input: {
  cubes: readonly Cube[];
  citizens: readonly Citizen[];
  landRequests: readonly LandRequest[];
  gold: number;
}): string {
  const req = input.landRequests
    .map((r) => `${r.id}:${r.citizenId}:${r.cubeId}:${r.grantAsk ?? 0}`)
    .join(',');
  const alerts = deriveBuildingAlerts(input)
    .map((a) => `${a.cubeId}:${a.slot}:${a.kind}`)
    .join(',');
  return `${Math.floor(input.gold)}|${req}|${alerts}`;
}
