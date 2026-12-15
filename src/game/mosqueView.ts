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
    (a) => a.mosqueCubeId === cubeId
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

  const existenceAr = breakdown.mosque
    ? `الرضا: وجود مسجد قائم واحد على الأقل بيدي +${ENTERTAINMENT_MOSQUE_BONUS} نقطة حياة يومية قبل وزنها في الرضا، وقيمتها الفعلية دلوقتي +${existenceMarginal} لأن مجموع الحياة اليومية ${breakdown.score} وله سقف. النقاط دي للوجود، مش لعدد حضور الصلاة، ومش بتتكرر مع كل مسجد زيادة.`
    : `الرضا: مفيش مسجد قائم بيمنح نقاط الوجود دلوقتي، فمساهمة المسجد في الحياة اليومية صفر. وجود مسجد قائم واحد على الأقل بيدي +${ENTERTAINMENT_MOSQUE_BONUS} نقطة حياة يومية قبل وزنها في الرضا، وهي للوجود مش لعدد حضور الصلاة ومش بتتكرر مع كل مسجد زيادة.`;

  const linesAr: string[] = [
    `الوجود: في المملكة ${mosqueCubes} مسجد، منهم ${standingMosques} قائم و${degradedMosques} واقف صيانة. المسجد ده ${degraded ? 'واقف صيانة، فلا بيمنح نقاط وجود ولا بيستقبل مصلين لحد ما تتدفع' : 'قائم'}، وبلا عمال؛ مسجد التأسيس جاهز من البداية وبناء مسجد جديد بيفتح من المستوى التاني.`,
    existenceAr,
    `الصلاة: خمس صلوات في يوم المملكة بمواقيت شهرية، والمغرب عند الغروب ${formatClock(CLOCK_CONSTANTS.SUNSET_MINUTE)}. الصلاة الجاية ${next.nameAr} ${nextPrayerTomorrow ? 'بكرة' : 'النهارده'} ${formatClock(next.minute)}، بعد ${next.minutesUntil} دقيقة من زمن المملكة. فتح اللوحة لوحده ما بيصليش حد.`,
    `الحضور: الاختيار للي عمره 14 سنة أو أكتر ومش في مخيم الوصول ومرحلة يومه شغل أو مساء، الأحرص على الصلاة الأول وبعده الأقرب لبيته، وبحد أقصى ${MOSQUE_CAPACITY_PER_BUILDING} لكل مسجد قائم — السعة كلها دلوقتي ${capacity}. ${session ? `الصلاة الجارية ${session.nameAr}: اتختار ${activeSelected} في المملكة وكمل ${activeCompleted}، ومنهم للمسجد ده ${activeSelectedHere} اتختار و${activeCompletedHere} كمل.` : 'مفيش صلاة جارية دلوقتي.'}`,
    `الإتمام: المختار مش معناه حضر؛ اللي بيتحسب هو اللي وصل وصلى فعلًا قبل ما جلسة الصلاة تقفل بعد ${PRAYER_SESSION_MAX_MINUTES} دقائق من زمن المملكة. اللي ظاهرين في المشهد بيمشوا بنفسهم، واللي فوق حد ${MAX_VISIBLE_CITIZEN_FIGURES} شخصية ظاهرة بيتحسبوا بزمن مشي حقيقي لو الطريق واصل، واللي ما وصلش ما بيتحسبش.`,
    `الأثر: إتمام الصلاة بيسجل ذكرى عند المواطن ويديله نشاط ${PRAYER_BUFF_DURATION_MINUTES} دقيقة من زمن المملكة؛ إنتاج مكان شغله ممكن يزيد لحد +${Math.round(PRAYER_EFFICIENCY_BONUS * 100)}٪ بنسبة العمال اللي عندهم النشاط، مش زيادة ثابتة لكل المملكة. عندهم النشاط دلوقتي ${buffedCitizens} مواطن. الحضور نفسه ما بيزودش نقاط رضا مباشرة.`,
    last
      ? `السجل: آخر صلاة مسجلة في المملكة كلها كانت ${PRAYER_NAMES_AR[last.key]} في اليوم ${last.day} وكملها ${last.attendance} — ده رقم المملكة، مش حضور المسجد ده لوحده. السجل بيحتفظ بآخر ${PRAYER_LOG_CAP} صلاة بس.`
      : `السجل: لسه مفيش صلاة مسجلة في المملكة، فمفيش رقم حضور يتقال. السجل بيحتفظ بآخر ${PRAYER_LOG_CAP} صلاة بس، ورقمه للمملكة كلها مش لمسجد لوحده.`,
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
