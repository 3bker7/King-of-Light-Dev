import { CLOCK_CONSTANTS, formatClock, minuteOfDayOf } from './clock';
import {
  ENTERTAINMENT_MOSQUE_BONUS,
  MAX_VISIBLE_CITIZEN_FIGURES,
} from './constants';
import { getEntertainmentBreakdown } from './people';
import {
  getNextPrayer,
  getPrayerTimesForDay,
  MOSQUE_CAPACITY_PER_BUILDING,
  PRAYER_BUFF_DURATION_MINUTES,
  PRAYER_EFFICIENCY_BONUS,
  PRAYER_LOG_CAP,
  PRAYER_NAMES_AR,
  PRAYER_SESSION_MAX_MINUTES,
  totalGameMinutes,
} from './prayer';
import type { GameState, PrayerKey, SlotIndex } from './types';
import {
  citizensCountAr,
  countedVerbAr,
  minutesCountAr,
  mosquesCountAr,
  pointsObjectCountAr,
  worshippersCountAr,
  sinceMinutesCountAr,
  theyHaveAr,
} from './countNounAr';

// ── V3.335 mosque prayer/satisfaction/existence honesty ───────────
// One view over the same state the mosque panel reads: today's
// five prayer times and the next one, the active session's
// selected/completed citizens (kingdom-wide and assigned here),
// the last logged attendance, and the daily-life breakdown. It
// declares the limits the numbers alone hide: the +30 daily-life
// points are an EXISTENCE effect of one standing mosque (they do
// not stack per mosque, a degraded mosque grants nothing, and
// the capped daily-life total can make their real marginal worth
// less than 30); attendance itself adds no satisfaction points —
// a completed prayer writes a memory and a 60-game-minute buff
// worth up to +28% production, scaled by the buffed share of a
// building's workers. Only citizens aged 14+ who are not in the
// arrival camp and whose schedule phase is working or evening
// are selected, most pious first then nearest home, at most 24
// per standing mosque; selected is not completed — the log
// counts only citizens who actually arrived and prayed within
// the session window, visible walkers and reachable off-screen
// citizens beyond the figure cap alike. The last-prayer line is
// a kingdom-wide log entry with its day, never this mosque's
// own attendance, and after Isha the next prayer is tomorrow's
// Fajr, not today's. No numbers changed.
export interface MosquePrayerSatisfactionExistenceView {
  titleAr: string;
  linesAr: string[];
  isMosque: boolean;
  degraded: boolean;
  standingHere: boolean;
  mosqueCubes: number;
  standingMosques: number;
  degradedMosques: number;
  capacity: number;
  existenceActive: boolean;
  existenceBonus: number;
  existenceMarginal: number;
  dailyLifeScore: number;
  nextPrayerKey: PrayerKey;
  nextPrayerNameAr: string;
  nextPrayerMinute: number;
  nextPrayerMinutesUntil: number;
  nextPrayerTomorrow: boolean;
  activeSelected: number;
  activeCompleted: number;
  activeSelectedHere: number;
  activeCompletedHere: number;
  buffedCitizens: number;
  lastPrayerDay: number | null;
  lastPrayerKey: PrayerKey | null;
  lastPrayerAttendance: number | null;
}

export function mosquePrayerSatisfactionExistenceView(
  state: GameState,
  cubeId: number,
  slot: SlotIndex
): MosquePrayerSatisfactionExistenceView {
  const cube = state.cubes.find((c) => c.id === cubeId);
  const themeId = cube ? (slot === 0 ? cube.themeId : cube.secondThemeId) : null;
  const isMosque = themeId === 'mosque';
  const degraded = Boolean(cube?.degraded);
  const standingHere = Boolean(
    isMosque && cube?.owner === 'player' && !degraded
  );

  let mosqueCubes = 0;
  let standingMosques = 0;
  let degradedMosques = 0;
  for (const c of state.cubes) {
    if (c.owner !== 'player') continue;
    if (c.themeId !== 'mosque' && c.secondThemeId !== 'mosque') continue;
    mosqueCubes += 1;
    if (c.degraded) degradedMosques += 1;
    else standingMosques += 1;
  }
  const capacity = standingMosques * MOSQUE_CAPACITY_PER_BUILDING;

  const breakdown = getEntertainmentBreakdown(
    state.cubes,
    state.warehouse,
    state.citizens,
    state.totalMonths
  );
  const withoutMosques = getEntertainmentBreakdown(
    state.cubes.map((c) => ({
      ...c,
      themeId: c.themeId === 'mosque' ? null : c.themeId,
      secondThemeId: c.secondThemeId === 'mosque' ? null : c.secondThemeId,
    })),
    state.warehouse,
    state.citizens,
    state.totalMonths
  );
  const existenceMarginal = breakdown.score - withoutMosques.score;

  const currentMinute = minuteOfDayOf(state.clock);
  const next = getNextPrayer(state);
  const nextPrayerTomorrow = !getPrayerTimesForDay(state.day).some(
    (p) => p.minute > currentMinute
  );

  const session = state.activePrayer;
  const completedSet = new Set(session?.completedCitizenIds ?? []);
  const activeSelected = session?.attendees.length ?? 0;
  const activeCompleted = session?.completedCitizenIds.length ?? 0;
  const hereAttendees = (session?.attendees ?? []).filter(
    (a) => a.mosqueCubeId === cubeId && a.mosqueSlot === slot
  );
  const activeSelectedHere = hereAttendees.length;
  const activeCompletedHere = hereAttendees.filter((a) =>
    completedSet.has(a.citizenId)
  ).length;

  const nowMinutes = totalGameMinutes(state.clock);
  const buffedCitizens = state.citizens.filter(
    (c) =>
      typeof c.prayerBuffUntil === 'number' &&
      Number.isFinite(c.prayerBuffUntil) &&
      c.prayerBuffUntil > nowMinutes
  ).length;

  const last =
    state.prayerLog.length > 0
      ? state.prayerLog[state.prayerLog.length - 1]
      : null;

  const linesAr: string[] = [
    `${countedVerbAr(mosqueCubes, 'مسجد المملكة', 'مسجدا المملكة', 'مساجد المملكة')}: ${mosquesCountAr(mosqueCubes)}.`,
    `قائم ${mosquesCountAr(standingMosques)} · واقف صيانة ${mosquesCountAr(degradedMosques)}.`,
    degraded ? 'المسجد ده واقف صيانة.' : 'المسجد ده قائم.',
    ...(degraded
      ? ['لا نقاط وجود ولا مصلين.', 'لحد ما تتدفع الصيانة.']
      : []),
    'المسجد بلا عمال.',
    'مسجد التأسيس جاهز من البداية.',
    'بناء جديد يفتح من المستوى التاني.',
    ...(breakdown.mosque
      ? [
          `مسجد قائم: +${pointsObjectCountAr(ENTERTAINMENT_MOSQUE_BONUS)} حياة يومية.`,
          'قبل وزنها في الرضا.',
          `قيمتها الفعلية دلوقتي +${pointsObjectCountAr(existenceMarginal)}.`,
          `مجموع الحياة اليومية ${breakdown.score} من 100.`,
        ]
      : [
          'مفيش مسجد قائم يمنح نقاطًا.',
          'مساهمة المسجد دلوقتي صفر.',
          `مسجد قائم: +${pointsObjectCountAr(ENTERTAINMENT_MOSQUE_BONUS)} حياة يومية.`,
        ]),
    'النقاط للوجود، مش لعدد الحضور.',
    'ومش بتتكرر مع كل مسجد.',
    'خمس صلوات بيوم المملكة.',
    'بمواقيت شهرية معروفة.',
    'مواقيت مملكة تقريبية، مش شرعية دقيقة.',
    `المغرب عند الغروب ${formatClock(CLOCK_CONSTANTS.SUNSET_MINUTE)}.`,
    `الجاية: ${next.nameAr} ${nextPrayerTomorrow ? 'بكرة' : 'النهارده'}.`,
    `${formatClock(next.minute)} · بعد ${sinceMinutesCountAr(next.minutesUntil)}.`,
    'فتح اللوحة ما بيصليش حد.',
    'الاختيار من عمر 14 سنة.',
    'مش في مخيم الوصول.',
    'مرحلته شغل أو مساء.',
    'الأحرص أولًا، وبعده الأقرب لبيته.',
    // V3.1946: capacity names worshippers in the counted form;
    // a fixed «مصليًا» misread zero and 100+ totals.
    `السعة ${worshippersCountAr(MOSQUE_CAPACITY_PER_BUILDING)} لكل مسجد قائم.`,
    `السعة كلها دلوقتي ${worshippersCountAr(capacity)}.`,
    ...(session
      ? [
          `الصلاة الجارية: ${session.nameAr}.`,
          `اتختار ${citizensCountAr(activeSelected)} · كمل ${citizensCountAr(activeCompleted)}.`,
          `للمسجد ده: ${citizensCountAr(activeSelectedHere)} · كمل ${citizensCountAr(activeCompletedHere)}.`,
        ]
      : ['مفيش صلاة جارية دلوقتي.']),
    'المختار مش معناه حضر.',
    'المحسوب: وصل وصلى فعلًا.',
    `باب الصلاة يقفل بعد ${sinceMinutesCountAr(PRAYER_SESSION_MAX_MINUTES)} مملكة.`,
    'الظاهرون بيمشوا بنفسهم.',
    `فوق ${MAX_VISIBLE_CITIZEN_FIGURES} ظاهرًا: زمن مشي حقيقي.`,
    'اللي ما وصلش ما بيتحسبش.',
    'الإتمام يسجل ذكرى عند المواطن.',
    `نشاط ${minutesCountAr(PRAYER_BUFF_DURATION_MINUTES)} من زمن المملكة.`,
    `إنتاج الشغل لحد +${Math.round(PRAYER_EFFICIENCY_BONUS * 100)}٪.`,
    'بنسبة العمال أصحاب النشاط.',
    'مش زيادة ثابتة لكل المملكة.',
    `${theyHaveAr(buffedCitizens)} النشاط دلوقتي ${citizensCountAr(buffedCitizens)}.`,
    'الحضور ما بيزودش رضا مباشرة.',
    ...(last
      ? [
          `آخر صلاة: ${PRAYER_NAMES_AR[last.key]}.`,
          `اليوم ${last.day} · كملها ${citizensCountAr(last.attendance)}.`,
          'ده رقم المملكة كلها.',
          'مش حضور المسجد ده لوحده.',
        ]
      : [
          'لسه مفيش صلاة مسجلة.',
          'فمفيش رقم حضور يتقال.',
          'الرقم للمملكة، مش لمسجد.',
        ]),
    `السجل يحتفظ بآخر ${PRAYER_LOG_CAP} صلاة.`,
  ];

  return {
    titleAr: 'المسجد — صلاة ورضا ووجود',
    linesAr,
    isMosque,
    degraded,
    standingHere,
    mosqueCubes,
    standingMosques,
    degradedMosques,
    capacity,
    existenceActive: breakdown.mosque,
    existenceBonus: ENTERTAINMENT_MOSQUE_BONUS,
    existenceMarginal,
    dailyLifeScore: breakdown.score,
    nextPrayerKey: next.key,
    nextPrayerNameAr: next.nameAr,
    nextPrayerMinute: next.minute,
    nextPrayerMinutesUntil: next.minutesUntil,
    nextPrayerTomorrow,
    activeSelected,
    activeCompleted,
    activeSelectedHere,
    activeCompletedHere,
    buffedCitizens,
    lastPrayerDay: last?.day ?? null,
    lastPrayerKey: last?.key ?? null,
    lastPrayerAttendance: last?.attendance ?? null,
  };
}
