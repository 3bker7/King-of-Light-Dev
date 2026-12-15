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
import { THEMES } from './constants';
import { computeUpkeepDue } from './classes';
import { derivedBuildCost } from './pricing';
import { STRINGS } from './strings';
import type {
  Citizen,
  Cube,
  LandRequest,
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
  if (!fallback) return null;
  const matchInput = inputs.find((i) => i.resource === fallback);
  const stock = warehouse
    ? Math.max(0, Math.floor(warehouse[fallback] ?? 0))
    : 0;
  const quantity = matchInput ? Math.max(1, matchInput.amount - stock) : 1;
  return { resource: fallback, quantity, missing: [{ resource: fallback, quantity }] };
}

export function alertRoutes(alert: BuildingAlert): AlertRoute[] {
  const go: AlertRoute = {
    id: 'go', labelAr: 'الذهاب للمكان المقصود',
    hintAr: 'الكاميرا تتحرك للمبنى نفسه',
  };
  const res = alert.missingResource ?? null;
  const qty = Math.max(1, alert.missingQty ?? 1);
  const resAr = res ? (RESOURCE_AR[res] ?? res) : '';
  switch (alert.kind) {
    case 'shortage':
      if (res) return [
        go,
        { id: 'build', labelAr: `بناء مصدر ${resAr}`, hintAr: 'منتج المدخل الناقص نفسه', resource: res },
        { id: 'bourse', labelAr: 'شراء من البورصة', hintAr: `شراء ${qty} ${resAr} الناقص بسعر البورصة`, resource: res, quantity: qty },
        { id: 'request', labelAr: 'نشر طلب شراء', hintAr: 'في السوق أو من التحالف بضمان فضة', resource: res, quantity: qty },
      ];
      return [
        go,
        { id: 'advisor', labelAr: 'فتح المستشار', hintAr: 'سبب التوقف والحل من واقع المملكة' },
        { id: 'bourse', labelAr: 'فتح البورصة', hintAr: 'أسعار المدخلات والمنتج الآن' },
        { id: 'embassy', labelAr: 'التحالف والسفارات', hintAr: 'طلب مساعدة من الحلفاء' },
      ];
    case 'unstaffed':
      // Residents cannot be bought — housing, jobs and advice only.
      return [
        go,
        { id: 'house', labelAr: 'بناء بيت', hintAr: 'سكن جديد يجذب سكاناً بالغين', themeId: 'house' },
        { id: 'advisor', labelAr: 'فتح المستشار', hintAr: 'طلبات الاستثمار والوظائف الشاغرة' },
        { id: 'build', labelAr: 'بناء محل', hintAr: 'أكل وخدمات تثبّت السكان وتجذبهم', themeId: 'shop' },
      ];
    case 'degraded':
      return [
        go,
        { id: 'kingdom', labelAr: 'خزينة المملكة', hintAr: 'الصيانة تُدفع من الخزينة' },
        { id: 'bourse', labelAr: 'فتح البورصة', hintAr: 'بيع فائض لتوفير ذهب الصيانة' },
        { id: 'advisor', labelAr: 'فتح المستشار', hintAr: 'حالة المال والالتزامات' },
      ];
    case 'land_request':
      return [
        go,
        { id: 'advisor', labelAr: 'قرار الاستثمار', hintAr: 'قبول أو رفض من المستشار' },
        { id: 'build', labelAr: 'بناء المشروع بنفسك', hintAr: 'نفس المشروع المطلوب هنا', themeId: alert.themeId ?? undefined },
        { id: 'embassy', labelAr: 'التحالف والسفارات', hintAr: 'شركاء وحلفاء من الخارج' },
      ];
    case 'project_waiting':
      return [
        go,
        { id: 'advisor', labelAr: 'فتح المستشار', hintAr: 'حالة المشروع الخاص وصاحبه' },
        { id: 'bourse', labelAr: 'فتح البورصة', hintAr: 'أسعار خامات البناء الآن' },
        { id: 'embassy', labelAr: 'التحالف والسفارات', hintAr: 'طلب مساعدة من الحلفاء' },
      ];
  }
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
};

/** Exact gold figure, no rounding theatre: 0.5 stays 0.5, 12 stays 12. */
function fmtGold(n: number): string {
  const v = Math.round(n * 100) / 100;
  return Number.isInteger(v) ? String(v) : String(v);
}

export function deriveBuildingAlerts(input: {
  cubes: readonly Cube[];
  citizens: readonly Citizen[];
  landRequests: readonly LandRequest[];
  /** Live treasury, for the exact degraded-upkeep wanted amount. */
  gold?: number;
  population?: number;
  totalMonths?: number;
  warehouse?: Warehouse;
  /** computeStaffing's staffed slots (`cubeId:slot`); when present the
   *  unstaffed verdict is the engine's own, not a second guess. */
  staffedSlots?: ReadonlySet<string>;
}): BuildingAlert[] {
  const alerts: BuildingAlert[] = [];
  const citizenById = new Map(input.citizens.map((c) => [c.id, c]));
  // Real crew per (cube, theme) from citizens' actual jobs.
  const crew = new Map<string, number>();
  for (const c of input.citizens) {
    if (c.jobCubeId !== null && c.jobThemeId) {
      const k = `${c.jobCubeId}:${c.jobThemeId}`;
      crew.set(k, (crew.get(k) ?? 0) + 1);
    }
  }
  const requestByCube = new Map(input.landRequests.map((r) => [r.cubeId, r]));
  // Exact per-cube upkeep from the same function settlement charges.
  const upkeep = computeUpkeepDue(
    input.cubes as Cube[],
    input.population ?? input.citizens.length,
    input.totalMonths
  );
  const treasury = typeof input.gold === 'number' ? Math.floor(input.gold) : null;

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
    for (const { slot, themeId, shortage } of slots) {
      if (!themeId) continue;
      const name = STRINGS.themes[themeId]?.name ?? themeId;
      const workers = THEMES[themeId]?.workers ?? 0;
      const staffed = crew.get(`${cube.id}:${themeId}`) ?? 0;
      if (cube.degraded) {
        const due = upkeep.perCube.get(cube.id) ?? 0;
        const treasuryAr = treasury !== null ? ` والخزينة ${treasury} ذهب` : '';
        const shortfall = treasury !== null ? Math.max(0, due - treasury) : due;
        alerts.push({
          cubeId: cube.id, slot, themeId, kind: 'degraded',
          titleAr: `${name} متوقف عن العمل`,
          detailAr: `${name}: صيانة المبنى غير مدفوعة — المطلوب بالضبط ${fmtGold(due)} ذهب صيانة شهرية${treasuryAr}، فهو خارج الخدمة حتى تُدفع.`,
          remedyAr: shortfall > 0
            ? `وفّر ${fmtGold(shortfall)} ذهب على الأقل في الخزينة لتُدفع صيانة ${name} (${fmtGold(due)} ذهب) مع صيانة الشهر القادم ويعود للعمل.`
            : `الخزينة تكفي الآن — تُدفع صيانة ${name} (${fmtGold(due)} ذهب) مع صيانة الشهر القادم ويعود للعمل.`,
        });
        alerted = true;
        // V3.292: do not hide simultaneous unstaffed/shortage alerts.
      }
      const poolUnstaffed = input.staffedSlots
        ? !input.staffedSlots.has(`${cube.id}:${slot}`)
        : staffed < workers;
      if (workers > 0 && poolUnstaffed) {
        const missing = Math.max(0, workers - staffed);
        alerts.push({
          cubeId: cube.id, slot, themeId, kind: 'unstaffed',
          titleAr: `${name} بلا طاقم كامل`,
          detailAr: missing > 0
            ? `${name} يحتاج ${workers} عامل ليعمل، ويعمل فيه ${staffed} الآن — من جوه ينقص ${missing} عامل بالضبط.`
            : `${name} يحتاج ${workers} عامل ومعيّن فيه ${staffed}، لكن توزيع العمالة لم يعتمد طاقمه كاملاً بعد — من جوه عايز اعتماد الطاقم.`,
          remedyAr: 'وفّر سكاناً بالغين بلا عمل أو مساكن جديدة ليُعيَّن طاقمه كاملاً.',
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
                return `يحتاج ${inp.amount} ${RESOURCE_AR[inp.resource] ?? inp.resource} في الدورة وبالمخزن ${stock} — ينقص ${Math.max(0, inp.amount - stock)}`;
              })
              .join('؛ ')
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
          detailAr: exact
            ? `${name}: ${SHORTAGE_LABEL_AR[shortage]} — ${exact}. الإنتاج متوقف حتى يتوفر.`
            : `${name}: ${SHORTAGE_LABEL_AR[shortage]} — الإنتاج متوقف حتى يتوفر.`,
          remedyAr: missingNames
            ? `وفّر ${missingNames} الناقص من منتجه أو من السوق.`
            : 'وفّر المدخل الناقص من منتجه أو من السوق.',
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
      const grantAsk = req.grantAsk ?? 0;
      const projectCost = req.projectCost ?? Math.max(0, req.totalCost - req.price);
      const reserveGold = req.reserveGold ?? 0;
      alerts.push({
        cubeId: cube.id, slot: 0, themeId: req.businessThemeId, kind: 'land_request',
        titleAr: 'طلب استثمار ينتظر قرارك',
        detailAr: `${applicant?.name ?? 'مواطن'} يريد بناء ${STRINGS.themes[req.businessThemeId]?.name ?? req.businessThemeId} هنا — ${req.reasonAr}. الأرض ${req.price} + المشروع ${projectCost} + احتياطي ${reserveGold} ذهب، يمتلك ${req.selfContribution}${grantAsk > 0 ? ` ويطلب منحة ${grantAsk} ذهب بالضبط` : ' ولا يطلب منحة'}.`,
        remedyAr: 'اقبل أو ارفض من قسم «طلبات استثمار المواطنين» في المستشار.',
      });
      // V3.292: a private project waiting on the same plot is not hidden.
    }
    if (!cube.themeId && typeof cube.privateOwnerId === 'number' && cube.privateIntendedTheme) {
      const owner = citizenById.get(cube.privateOwnerId);
      const buildCost = derivedBuildCost(cube.privateIntendedTheme);
      const wealth = owner ? Math.max(0, Math.floor(owner.wealth)) : null;
      alerts.push({
        cubeId: cube.id, slot: 0, themeId: cube.privateIntendedTheme, kind: 'project_waiting',
        titleAr: 'مشروع خاص ينتظر البناء',
        detailAr: `${owner?.name ?? 'مواطن'} اشترى هذه الأرض لبناء ${STRINGS.themes[cube.privateIntendedTheme]?.name ?? cube.privateIntendedTheme} ولم يُبنَ بعد — تكلفة البناء الأساسية ${buildCost} ذهب${wealth !== null ? ` ويمتلك ${wealth} ذهب${wealth < buildCost ? ` — ينقصه ${buildCost - wealth} ذهب على الأقل` : ''}` : ''}.`,
        remedyAr: 'يُبنى تلقائياً متى قدر صاحبه على تكلفة البناء والخامات.',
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
