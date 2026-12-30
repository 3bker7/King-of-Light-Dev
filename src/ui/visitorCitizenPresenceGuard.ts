// V3.3281 — visitor citizen presence guard (other players' citizens).
//
// عيوب أحمد (بريف 309471699، 12:16): الظهور/الاختفاء، الدخول من الباب،
// منع التصادم، وملابس حقيقية بلا اختراع — لمواطني اللاعبين التانيين.
//
// الموجود على الرأس اللي استندت عليه:
//   - src/world3d/neighbourPeopleWalk.ts: `NeighbourWalker` (uid, index,
//     x/z, toX/toZ, speed, phase, pause, route, heading) و`NeighbourDoorstep`
//     — دول مواطني الممالك/اللاعبين التانيين اللي بيمشوا على شوارعك.
//   - src/world3d/streetPathing.ts: `CITIZEN_PASSING_CENTRE_DISTANCE = 1.05`
//     — مسافة مركزين «بيعدّوا من جنب بعض»، ومعاها قاعدة المساحة الحرة
//     اللي بتقول أوسع جزء في الجسم قاعد مخروط عرضه 0.46.
//   - src/game/citizenLook.ts: `CitizenLook` + `lookFitsIdentity` +
//     CITIZEN_SKIN_TONES/CITIZEN_HAIR_COLORS/ELDER_HAIR_COLOR.
//   - src/game/wardrobe.ts: WARDROBE_BAND_PALETTES/WORK_DRESS_PALETTE/
//     WARDROBE_ACCENTS/CLASS_TRIM_GREY.
//
// الفرق عن citizenWorkplacePresenceGuard (11:28): ده بيدقّق **مواطن
// المملكة نفسه** في شغله (مكان العمل/الطيران/الصلاة). الجديد هنا
// **الزائر من لاعب تاني**: ظهوره واختفاؤه، دخوله من الباب، تصادمه مع
// غيره، وملابسه من لوحات الرأس — والاتنين مابيتداخلوش.
//
// ليه مفيش رقم مخترع:
//   - مسافة الوصول للباب/الحدبة = `CITIZEN_PASSING_CENTRE_DISTANCE` (1.05)
//     من الرأس: نفس المسافة اللي الرأس بيعتبر عندها جسمين «جنب بعض».
//   - التصادم = أقرب من نفس المسافة.
//   - الملابس: كل لون لازم يكون من لوحات الرأس (جلد/شعر/لبس/حواف)،
//     والشكل لازم يعدّي `lookFitsIdentity` من الرأس.
//
// FAIL SAFE: مدخل فاسد بيرمي باسمه (الحراسة بتفشل بصوت عالي، مش بتعدّي).
// نقي: مابيلمسش أي حالة ولا اقتصاد ولا شاشة.

import {
  CITIZEN_HAIR_COLORS,
  CITIZEN_SKIN_TONES,
  ELDER_HAIR_COLOR,
  lookFitsIdentity,
  type CitizenLook,
  type CitizenVisualIdentity,
} from '../game/citizenLook';
import {
  CLASS_TRIM_GREY,
  WARDROBE_ACCENTS,
  WARDROBE_BAND_PALETTES,
  WORK_DRESS_PALETTE,
} from '../game/wardrobe';
import { CITIZEN_PASSING_CENTRE_DISTANCE } from '../world3d/streetPathing';

/** مسافة الوصول للباب/الحدبة = مسافة المرور بين مركزين على الرأس. */
export const DOOR_ARRIVAL_RADIUS = CITIZEN_PASSING_CENTRE_DISTANCE;
/** أقرب مسافة مسموحة بين زائر وغيره = نفس مسافة الرأس. */
export const MIN_SEPARATION = CITIZEN_PASSING_CENTRE_DISTANCE;

/** كل ألوان الرأس المسموحة (جلد/شعر/لبس/حواف). */
export const HEAD_CLOTHING_COLOURS: ReadonlySet<number> = new Set<number>([
  ...CITIZEN_SKIN_TONES,
  ...CITIZEN_HAIR_COLORS,
  ELDER_HAIR_COLOR,
  ...WARDROBE_BAND_PALETTES.flat(),
  ...WORK_DRESS_PALETTE,
  CLASS_TRIM_GREY,
  ...Object.values(WARDROBE_ACCENTS),
]);

export type VisitorState = 'spawn' | 'walk' | 'inside' | 'leave';

export interface VisitorPoint {
  x: number;
  z: number;
}

export interface VisitorBuilding {
  door: VisitorPoint;
  /** مستطيل المبنى: مركز + نصف ضلع. */
  footprint: { x: number; z: number; half: number };
}

export interface VisitorSnapshot {
  uid: string;
  /** مصدر الزائر (مملكة/لاعب) زي ما المصدر البعيد بيسمّيه. */
  sourceId: string;
  identity: CitizenVisualIdentity;
  look: CitizenLook;
  /** لون اللبس المرسوم فعلًا. */
  outfitColor: number;
  x: number;
  z: number;
  state: VisitorState;
  /** لو بيدخل مبنى: بابه ومستطيله. */
  entering?: VisitorBuilding | null;
}

export interface VisitorGuardInput {
  visitors: readonly VisitorSnapshot[];
  doorsteps: readonly VisitorPoint[];
  /** مواطنو المملكة نفسها للتصادم. */
  ownerCitizens?: readonly { id: number; x: number; z: number }[];
}

export type VisitorFailureKind =
  | 'appeared-away-from-doorstep'
  | 'vanished-away-from-doorstep'
  | 'entered-away-from-door'
  | 'collision'
  | 'look-does-not-fit'
  | 'colour-not-in-head-palette';

export interface VisitorFailure {
  kind: VisitorFailureKind;
  uid: string | null;
  reason: string;
}

export interface VisitorVerdict {
  ok: boolean;
  checked: number;
  failures: VisitorFailure[];
  reasons: string[];
  accepted: boolean;
}

const distance = (ax: number, az: number, bx: number, bz: number): number =>
  Math.hypot(ax - bx, az - bz);

function assertPoint(point: unknown, label: string): VisitorPoint {
  if (!point || typeof point !== 'object') {
    throw new Error(`${label} is required`);
  }
  const { x, z } = point as VisitorPoint;
  if (typeof x !== 'number' || !Number.isFinite(x) || typeof z !== 'number' || !Number.isFinite(z)) {
    throw new Error(`${label} must be two numbers`);
  }
  return { x, z };
}

function assertLook(look: unknown, label: string): CitizenLook {
  if (!look || typeof look !== 'object') {
    throw new Error(`${label} is required`);
  }
  const l = look as CitizenLook;
  for (const key of ['skinIdx', 'hairIdx', 'hairStyle', 'beard', 'heightScale', 'buildScale'] as const) {
    if (typeof l[key] !== 'number' || !Number.isFinite(l[key])) {
      throw new Error(`${label} ${key} must be a number`);
    }
  }
  return l;
}

/** تدقيق لقطة زوار لاعبين تانيين. */
export function guardVisitorCitizens(input: VisitorGuardInput): VisitorVerdict {
  if (!input || typeof input !== 'object') {
    throw new Error('visitor guard input is required');
  }
  if (!Array.isArray(input.visitors)) {
    throw new Error('visitors must be a list');
  }
  if (!Array.isArray(input.doorsteps)) {
    throw new Error('doorsteps must be a list');
  }
  const doorsteps = input.doorsteps.map((d) => assertPoint(d, 'doorstep'));
  const owners = input.ownerCitizens ?? [];
  if (!Array.isArray(owners)) {
    throw new Error('owner citizens must be a list');
  }

  const failures: VisitorFailure[] = [];
  const seen = new Set<string>();
  const placed: { uid: string; x: number; z: number }[] = [];

  for (const visitor of input.visitors) {
    if (!visitor || typeof visitor !== 'object') {
      throw new Error('visitor record is required');
    }
    if (typeof visitor.uid !== 'string' || visitor.uid.trim() === '') {
      throw new Error('visitor uid is required');
    }
    if (seen.has(visitor.uid)) {
      throw new Error(`duplicate visitor uid: ${visitor.uid}`);
    }
    seen.add(visitor.uid);
    if (typeof visitor.sourceId !== 'string' || visitor.sourceId.trim() === '') {
      throw new Error(`visitor ${visitor.uid}: source id is required`);
    }
    const point = assertPoint(visitor, `visitor ${visitor.uid}`);
    const look = assertLook(visitor.look, `visitor ${visitor.uid} look`);
    if (!visitor.identity || typeof visitor.identity !== 'object') {
      throw new Error(`visitor ${visitor.uid}: identity is required`);
    }
    if (!['spawn', 'walk', 'inside', 'leave'].includes(visitor.state)) {
      throw new Error(`unknown visitor state: ${String(visitor.state)}`);
    }

    const nearestDoorstep = doorsteps.length === 0
      ? Infinity
      : Math.min(...doorsteps.map((d) => distance(point.x, point.z, d.x, d.z)));

    // الظهور والاختفاء: بس عند حدبة حقيقية.
    if (visitor.state === 'spawn' && nearestDoorstep > DOOR_ARRIVAL_RADIUS) {
      failures.push({
        kind: 'appeared-away-from-doorstep',
        uid: visitor.uid,
        reason: `visitor appeared away from a doorstep: ${visitor.uid} at ${point.x},${point.z}`,
      });
    }
    if (visitor.state === 'leave' && nearestDoorstep > DOOR_ARRIVAL_RADIUS) {
      failures.push({
        kind: 'vanished-away-from-doorstep',
        uid: visitor.uid,
        reason: `visitor vanished away from a doorstep: ${visitor.uid} at ${point.x},${point.z}`,
      });
    }

    // الدخول من الباب: جوّه المبنى بس من بابه.
    if (visitor.state === 'inside') {
      const entering = visitor.entering;
      if (!entering || typeof entering !== 'object') {
        throw new Error(`visitor ${visitor.uid}: entering building is required when inside`);
      }
      const door = assertPoint(entering.door, `visitor ${visitor.uid} door`);
      const toDoor = distance(point.x, point.z, door.x, door.z);
      const insideFootprint =
        Math.abs(point.x - entering.footprint.x) <= entering.footprint.half &&
        Math.abs(point.z - entering.footprint.z) <= entering.footprint.half;
      if (insideFootprint && toDoor > DOOR_ARRIVAL_RADIUS) {
        failures.push({
          kind: 'entered-away-from-door',
          uid: visitor.uid,
          reason: `visitor entered away from the door: ${visitor.uid} at ${point.x},${point.z}`,
        });
      }
    }

    // الملابس والشكل من الرأس، مش مخترعين.
    if (!lookFitsIdentity(look, visitor.identity)) {
      failures.push({
        kind: 'look-does-not-fit',
        uid: visitor.uid,
        reason: `look does not fit the visitor identity: ${visitor.uid}`,
      });
    }
    if (
      typeof visitor.outfitColor !== 'number' ||
      !Number.isFinite(visitor.outfitColor) ||
      !HEAD_CLOTHING_COLOURS.has(visitor.outfitColor)
    ) {
      failures.push({
        kind: 'colour-not-in-head-palette',
        uid: visitor.uid,
        reason: `outfit colour is not from the head palette: 0x${Number(visitor.outfitColor ?? 0)
          .toString(16)
          .padStart(6, '0')}`,
      });
    }

    placed.push({ uid: visitor.uid, x: point.x, z: point.z });
  }

  // التصادم: زائر مع زائر ومع مواطني المملكة.
  for (let i = 0; i < placed.length; i++) {
    for (let j = i + 1; j < placed.length; j++) {
      const gap = distance(placed[i].x, placed[i].z, placed[j].x, placed[j].z);
      if (gap < MIN_SEPARATION) {
        failures.push({
          kind: 'collision',
          uid: placed[i].uid,
          reason: `visitors collide: ${placed[i].uid} and ${placed[j].uid} at ${gap.toFixed(2)} apart under ${MIN_SEPARATION}`,
        });
      }
    }
    for (const owner of owners) {
      if (typeof owner?.id !== 'number') {
        throw new Error('owner citizen id must be a number');
      }
      const ownerPoint = assertPoint(owner, `owner ${owner.id}`);
      const gap = distance(placed[i].x, placed[i].z, ownerPoint.x, ownerPoint.z);
      if (gap < MIN_SEPARATION) {
        failures.push({
          kind: 'collision',
          uid: placed[i].uid,
          reason: `visitors collide: ${placed[i].uid} and citizen ${owner.id} at ${gap.toFixed(2)} apart under ${MIN_SEPARATION}`,
        });
      }
    }
  }

  return {
    ok: failures.length === 0,
    checked: placed.length,
    failures,
    reasons:
      failures.length === 0
        ? [`${placed.length} visitor(s) checked, no violation`]
        : failures.map((f) => f.reason),
    accepted: failures.length === 0,
  };
}
