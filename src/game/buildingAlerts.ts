// V3.56 — yellow "!" alerts, derived live from real state.
//
// One pure derivation feeds every surface: the floating badge in the
// 3D world, the card that opens when the king presses it, and (V3.57)
// any live list. Nothing is stored: solve the problem in state and
// the alert — badge and card alike — is gone on the next derivation.
// Every alert names exactly what is wanted inside: the missing crew
// count, the missing input, the unpaid upkeep, the applicant and his
// grant ask, or the private owner waiting to build.
import { THEMES } from './constants';
import { STRINGS } from './strings';
import type { Citizen, Cube, LandRequest, ShortageReason, ThemeId } from './types';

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
}

const SHORTAGE_LABEL_AR: Record<Exclude<ShortageReason, null>, string> = {
  no_water: 'لا توجد مياه كافية',
  no_crops: 'لا توجد محاصيل كافية',
  no_wheat: 'لا يوجد قمح كافٍ',
  no_flour: 'لا يوجد دقيق كافٍ',
  no_cotton: 'لا يوجد قطن كافٍ',
  no_cloth: 'لا يوجد قماش كافٍ',
  no_hide: 'لا يوجد جلد خام كافٍ',
  no_leather: 'لا يوجد جلد مدبوغ كافٍ',
  no_iron: 'لا يوجد حديد كافٍ',
  no_wood: 'لا يوجد خشب كافٍ',
  no_iron_wood: 'ينقص الحديد أو الخشب',
  no_bread_protein: 'ينقص الخبز أو اللحم',
  no_gold_gem: 'ينقص خام الذهب أو الأحجار الكريمة',
  no_surplus_food: 'لا يوجد فائض طعام فوق حاجة السكان',
};

export function deriveBuildingAlerts(input: {
  cubes: readonly Cube[];
  citizens: readonly Citizen[];
  landRequests: readonly LandRequest[];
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

  for (const cube of input.cubes) {
    if (cube.owner !== 'player') continue;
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
        alerts.push({
          cubeId: cube.id, slot, themeId, kind: 'degraded',
          titleAr: `${name} متوقف عن العمل`,
          detailAr: `${name}: صيانة المبنى غير مدفوعة، فهو خارج الإنتاج حتى تُدفع.`,
          remedyAr: 'ادفع صيانة المبنى من خزينة المملكة ليعود للعمل.',
        });
        alerted = true;
        continue;
      }
      if (workers > 0 && staffed === 0) {
        alerts.push({
          cubeId: cube.id, slot, themeId, kind: 'unstaffed',
          titleAr: `${name} بلا طاقم`,
          detailAr: `${name} يحتاج ${workers} عامل ليعمل، ولا يعمل فيه أحد الآن — من جوه عايز طاقم.`,
          remedyAr: 'وفّر سكاناً بالغين بلا عمل أو مساكن جديدة ليُعيَّن طاقمه.',
        });
        alerted = true;
        continue;
      }
      if (shortage) {
        alerts.push({
          cubeId: cube.id, slot, themeId, kind: 'shortage',
          titleAr: `${name} متوقف لنقص مدخل`,
          detailAr: `${name}: ${SHORTAGE_LABEL_AR[shortage]} — الإنتاج متوقف حتى يتوفر.`,
          remedyAr: 'وفّر المدخل الناقص من منتجه أو من السوق.',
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
      alerts.push({
        cubeId: cube.id, slot: 0, themeId: req.businessThemeId, kind: 'land_request',
        titleAr: 'طلب استثمار ينتظر قرارك',
        detailAr: `${applicant?.name ?? 'مواطن'} يريد بناء ${STRINGS.themes[req.businessThemeId]?.name ?? req.businessThemeId} هنا — ${req.reasonAr}${grantAsk > 0 ? ` ويطلب منحة ${grantAsk} ذهب` : ''}.`,
        remedyAr: 'اقبل أو ارفض من بطاقة المستشار أو من هذه البطاقة في القصر.',
      });
      continue;
    }
    if (!cube.themeId && typeof cube.privateOwnerId === 'number' && cube.privateIntendedTheme) {
      const owner = citizenById.get(cube.privateOwnerId);
      alerts.push({
        cubeId: cube.id, slot: 0, themeId: cube.privateIntendedTheme, kind: 'project_waiting',
        titleAr: 'مشروع خاص ينتظر البناء',
        detailAr: `${owner?.name ?? 'مواطن'} اشترى هذه الأرض لبناء ${STRINGS.themes[cube.privateIntendedTheme]?.name ?? cube.privateIntendedTheme} ولم يُبنَ بعد.`,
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
