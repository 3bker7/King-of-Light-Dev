// Infinite optional personal levels (احمد, 2026-12-09).
// Goals are generated from the kingdom's real numbers and accumulated
// path, rotate across every real system so the player discovers parts
// of the game he has not tried, and never lock free play: choose,
// change, or defer at any time with no punishment.
import { THEMES } from './constants';
import {
  buildingsCountAr, citizensCountAr, landsCountAr, pointsCountAr,
  serviceBuildingsCountAr, typesAfterIlaCountAr, typesCountAr,
  unitsAfterBaCountAr, unitsCountAr,
} from './countNounAr';
import { reachableFoodTotal } from './needs';
import { computeStaffing, makeSlotKey } from './production';
import { countWorkingCitizens } from './workerCounts';
import type {
  GameState,
  PersonalGoalCategory,
  PersonalGoalChoice,
  PersonalGoalState,
} from './types';

export const PERSONAL_GOAL_CATEGORIES: PersonalGoalCategory[] = [
  'food', 'housing', 'work', 'economy', 'trade', 'welfare',
  'specialization', 'satisfaction', 'population', 'buildings',
  'reputation', 'path',
];

const WELFARE_THEMES = ['clinic', 'school', 'mosque', 'garden', 'theater', 'cemetery'];

export function createPersonalGoalState(): PersonalGoalState {
  return { level: 1, chosen: null, deferred: false, history: [], completed: 0, xp: 0, totalXp: 0 };
}

/** The real current number behind each goal category. */
export function personalGoalMetric(
  state: GameState,
  category: PersonalGoalCategory
): number {
  const owned = state.cubes.filter((c) => c.owner === 'player');
  switch (category) {
    case 'food':
      // V3.1356: same reachable-food law as the level-1 objective
      // (V3.1353) — a locked warehouse behind stopped buildings
      // feeds nobody, and a staffed shelf is real held food.
      return Math.floor(reachableFoodTotal(state));
    case 'housing': {
      // V3.571: a stale home record (demolished or non-house cube)
      // is not housed — the housing office counts it stale, so the
      // goal reads the same live house units it grants against.
      const houseCubeIds = new Set(
        owned
          .filter((c) => c.themeId === 'house' || c.secondThemeId === 'house')
          .map((c) => c.id)
      );
      return state.citizens.filter(
        (c) => c.homeCubeId !== null && houseCubeIds.has(c.homeCubeId)
      ).length;
    }
    case 'work':
      // V3.571: a stale job record (demolished/repurposed building,
      // child holder) is not employment — read the one employment
      // source every other screen reads (workerCounts).
      // V3.674: a registered seat in a degraded stopped building is
      // not working either (open-goal law V3.611) — «شغّل مواطنًا»
      // counts citizens actually working in a standing workplace.
      return countWorkingCitizens(
        state.cubes, state.citizens, state.totalMonths
      );
    case 'economy':
      return Math.floor(state.gold);
    case 'trade':
      return Math.floor(
        Object.values(state.dailySold ?? {}).reduce((a, b) => a + (b ?? 0), 0)
        + Object.values(state.dailyBought ?? {}).reduce((a, b) => a + (b ?? 0), 0)
      );
    case 'welfare': {
      // V3.570: a degraded service building is stopped (unpaid
      // upkeep) and serves nobody, so it never advances the
      // welfare goal — same rule as V3.552-V3.569.
      // V3.1357: a crewless clinic/school/theater serves nobody
      // either (staff-truth V3.1310–V3.1316), so it counts only
      // with its crew seated; mosque/garden/cemetery need no
      // crew by design and count standing as before.
      const staffing = computeStaffing(
        state.cubes, state.population, state.citizens
      );
      return owned.filter((c) => !c.degraded &&
        ([0, 1] as const).some((slot) => {
          const themeId = slot === 0 ? c.themeId : c.secondThemeId;
          if (!themeId || !WELFARE_THEMES.includes(themeId)) return false;
          return (THEMES[themeId]?.workers ?? 0) <= 0 ||
            staffing.staffedSlots.has(makeSlotKey(c.id, slot));
        })
      ).length;
    }
    case 'specialization':
      return Math.floor(Math.max(
        0,
        ...Object.values(state.kingdomPath?.specialization ?? {}).map((v) => v ?? 0)
      ));
    case 'satisfaction':
      return Math.floor(state.satisfaction);
    case 'population':
      return Math.floor(state.population);
    case 'buildings':
      return new Set(
        owned.flatMap((c) => [c.themeId, c.secondThemeId]).filter(Boolean)
      ).size;
    case 'reputation':
      return Math.floor(state.reputation);
    case 'path': {
      const p = state.kingdomPath;
      if (!p) return 0;
      return Math.floor(
        (p.institutions.marketTrust + p.institutions.welfareCapacity
          + p.institutions.openness + p.taxMorale + p.investmentClimate) / 5
      );
    }
  }
}

const LABELS: Record<PersonalGoalCategory, (target: number) => string> = {
  food: (t) => `اجمع مخزون غذاء ${unitsCountAr(t)}`,
  housing: (t) => `أسكن ${citizensCountAr(t)}`,
  work: (t) => `شغّل ${citizensCountAr(t)}`,
  economy: (t) => `اجمع خزينة ${t} ذهب`,
  trade: (t) => `تاجر بـ${unitsAfterBaCountAr(t)} اليوم`,
  welfare: (t) => `ابنِ ${serviceBuildingsCountAr(t)}`,
  specialization: (t) => `ارفع تخصص مورد إلى ${t} من 100`,
  satisfaction: (t) => `ارفع رضا الشعب إلى ${t} من 100`,
  population: (t) => `اجعل سكانك ${citizensCountAr(t)}`,
  buildings: (t) => `نوّع مبانيك إلى ${typesAfterIlaCountAr(t)}`,
  reputation: (t) => `ارفع سمعة المملكة إلى ${t} من 100`,
  path: (t) => `ارفع قوة مسار حكمك إلى ${t} من 100`,
};

// V3.1654: the choice reason names the same unit the label names,
// never a bare «الآن {current}، والهدف {target}».
// V3.1737: the reason's unit follows the counted-noun form of
// the actual current/target number, never a fixed noun.
function unitCountAr(category: PersonalGoalCategory, n: number): string {
  switch (category) {
    case 'food':
    case 'trade':
      return unitsCountAr(n);
    case 'housing':
    case 'work':
    case 'population':
      return citizensCountAr(n);
    case 'welfare':
      return serviceBuildingsCountAr(n);
    case 'buildings':
      return typesCountAr(n);
    case 'economy':
      return `${n} ذهب`;
    default:
      return `${n} من 100`;
  }
}

// V3.1854: the claim-refusal toast names the same unit/scale
// as the choice reason, never a bare «وصلت {current} من {target}».
export function personalGoalProgressAr(
  category: PersonalGoalCategory,
  current: number,
  target: number
): string {
  if (category === 'specialization' || category === 'satisfaction'
    || category === 'reputation' || category === 'path') {
    return `وصلت إلى ${current} من 100، والهدف ${target} من 100`;
  }
  return `وصلت ${unitCountAr(category, current)}، والهدف ${unitCountAr(category, target)}`;
}

const REASONS: Record<PersonalGoalCategory, string> = {
  food: 'الأكل يحمي شعبك من الجوع.',
  housing: 'السكن يثبّت الأسر.',
  work: 'الشغل يجيب دخل للناس والمملكة.',
  economy: 'خزينة أقوى تساعدك وقت الحاجة.',
  trade: 'التجارة تربطك بالعالم وتجيب دخل.',
  welfare: 'الخدمات ترفع الصحة والرضا.',
  specialization: 'التخصص يقوّي إنتاجك.',
  satisfaction: 'الرضا يجذب ناس جداد.',
  population: 'ناس أكتر يعني شغل وسوق أكبر.',
  buildings: 'نوّع مبانيك وجرّب حاجات جديدة.',
  reputation: 'السمعة تجذب ناس وشركاء.',
  path: 'حكمك بيغيّر ثقة الناس فيك.',
};

function adaptiveTarget(
  category: PersonalGoalCategory,
  current: number,
  level: number
): number {
  const step = 1 + Math.min(level, 50) * 0.02;
  if (category === 'satisfaction' || category === 'reputation'
    || category === 'specialization' || category === 'path') {
    return Math.min(100, current + Math.max(3, Math.round(5 * step)));
  }
  if (category === 'welfare' || category === 'buildings') {
    return current + Math.max(1, Math.round(step));
  }
  return current + Math.max(5, Math.round((current * 0.15 + 10) * step));
}

/** Four rotating choices: systems not in recent history come first, so
 * the player keeps discovering untried parts of the game. */
export function personalGoalChoices(state: GameState): PersonalGoalChoice[] {
  const pg = state.personalGoal ?? createPersonalGoalState();
  const recent = new Set(pg.history.slice(-6));
  const offset = (pg.level - 1) % PERSONAL_GOAL_CATEGORIES.length;
  const rotated = [
    ...PERSONAL_GOAL_CATEGORIES.slice(offset),
    ...PERSONAL_GOAL_CATEGORIES.slice(0, offset),
  ];
  // Interest weights (learned gradually from choose/complete/defer)
  // rank suggestions, but recent systems stay behind untried ones so
  // there is no unjustified repetition and discovery continues.
  const interest = (c: PersonalGoalCategory) => pg.interests?.[c] ?? 0;
  const byInterest = (a: PersonalGoalCategory, b: PersonalGoalCategory) =>
    interest(b) - interest(a);
  const ordered = [
    ...rotated.filter((c) => !recent.has(c)).sort(byInterest),
    ...rotated.filter((c) => recent.has(c)).sort(byInterest),
  ];
  return ordered.slice(0, 4).map((category) => {
    const current = personalGoalMetric(state, category);
    const target = adaptiveTarget(category, current, pg.level);
    const choice = {
      category,
      labelAr: LABELS[category](target),
      reasonAr: `${REASONS[category]}\nالآن ${unitCountAr(category, current)}، والهدف ${unitCountAr(category, target)}.`,
      current,
      target,
    };
    return { ...choice, xp: personalGoalXp(choice) };
  });
}

export function sanitizePersonalGoalState(
  raw: unknown
): PersonalGoalState | undefined {
  if (!raw || typeof raw !== 'object') return undefined;
  const r = raw as Record<string, unknown>;
  const clamp = (v: unknown, max: number) =>
    typeof v === 'number' && Number.isFinite(v)
      ? Math.max(0, Math.min(max, Math.floor(v)))
      : 0;
  const level = Math.max(1, clamp(r.level, 100000));
  const history = Array.isArray(r.history)
    ? r.history
        .filter((c): c is PersonalGoalCategory =>
          PERSONAL_GOAL_CATEGORIES.includes(c as PersonalGoalCategory))
        .slice(-24)
    : [];
  let chosen: PersonalGoalChoice | null = null;
  if (r.chosen && typeof r.chosen === 'object') {
    const c = r.chosen as Record<string, unknown>;
    if (PERSONAL_GOAL_CATEGORIES.includes(c.category as PersonalGoalCategory)) {
      const category = c.category as PersonalGoalCategory;
      const target = clamp(c.target, 1e9);
      chosen = {
        category,
        labelAr: LABELS[category](target),
        reasonAr: REASONS[category],
        current: clamp(c.current, 1e9),
        target,
      };
      chosen = { ...chosen, xp: personalGoalXp(chosen) };
    }
  }
  const interests: PersonalGoalState['interests'] = {};
  if (r.interests && typeof r.interests === 'object') {
    for (const c of PERSONAL_GOAL_CATEGORIES) {
      const v = (r.interests as Record<string, unknown>)[c];
      if (typeof v === 'number' && Number.isFinite(v)) {
        interests[c] = Math.max(-10, Math.min(10, v));
      }
    }
  }
  return {
    level,
    chosen,
    deferred: r.deferred === true,
    history,
    completed: clamp(r.completed, 100000),
    interests,
    chosenMonth: clamp(r.chosenMonth, 100000),
    xp: clamp(r.xp, 100000000), // banked excess above next level is kept
    landsXpWatermark: typeof r.landsXpWatermark === 'number' && Number.isFinite(r.landsXpWatermark) ? Math.max(0, Math.floor(r.landsXpWatermark)) : undefined,
    totalXp: clamp(r.totalXp, 100000000),
    readyClaim: r.readyClaim === true && chosen !== null,
  };
}

/** XP curve (Ahmed 2026-12-14): levels are earned from goal XP.
 *  Level 1->2 needs 100 XP, each next level +50 — daily goals are
 *  small (5-15), weekly ~40, monthly/personal big (60-150), so a
 *  level takes real mixed play, never one tiny goal alone. */
/** ONE player level (Ahmed phone defect 2026-12-14): the kingdom
 *  level (state.level, earned long ago — Ahmed is level 2) and the
 *  newer goal-XP level are the SAME level, never two numbers. The
 *  effective level is whichever is higher; HUD, story gate and
 *  objectives all read this, so they can never disagree. */
export function effectivePlayerLevel(kingdomLevel: number, xpLevel: number): number {
  const k = Number.isFinite(kingdomLevel) ? Math.floor(kingdomLevel) : 1;
  const x = Number.isFinite(xpLevel) ? Math.floor(xpLevel) : 1;
  return Math.max(1, k, x);
}

/** The one player-level read for HUD, story, gates, advisor and
 * objectives. Callers pass the whole state so no panel can quietly
 * fall back to the kingdom-only or XP-only track. */
export function playerLevelFromState(
  state: { level: number; personalGoal?: { level: number } | null }
): number {
  return effectivePlayerLevel(state.level, state.personalGoal?.level ?? 1);
}

/** Main objectives are implemented only for levels 1-2. A player
 * whose XP level runs ahead keeps seeing that real set; level 3 is
 * not dressed up as a completed main-objective level. */
export const MAX_MAIN_OBJECTIVE_LEVEL = 2;
export function mainObjectiveLevelFromState(
  state: { level: number; personalGoal?: { level: number } | null }
): 1 | 2 {
  return Math.min(
    MAX_MAIN_OBJECTIVE_LEVEL,
    playerLevelFromState(state)
  ) as 1 | 2;
}
export function xpForLevel(level: number): number {
  // Ahmed 2026-12-14: each level doubles the XP required.
  return 100 * 2 ** Math.max(0, Math.floor(level) - 1);
}
/** Kingdom expansion XP (Ahmed 2026-12-14): every 10 NEW lands
 *  beyond the paid watermark grant 100 XP. Watermark only rises,
 *  so selling and rebuying the same land can never farm XP. */
export const LANDS_PER_XP_BLOCK = 10;
export const LAND_BLOCK_XP = 100;
export function landExpansionXp(ownedLands: number, watermark: number): { xp: number; watermark: number } {
  const owned = Math.max(0, Math.floor(ownedLands));
  const mark = Math.max(0, Math.floor(watermark));
  const blocks = Math.floor((owned - mark) / LANDS_PER_XP_BLOCK);
  if (blocks <= 0) return { xp: 0, watermark: mark };
  return { xp: blocks * LAND_BLOCK_XP, watermark: mark + blocks * LANDS_PER_XP_BLOCK };
}
/** Personal-goal XP sized by strength/size: the real gap to close,
 *  scaled per category kind so a +5 satisfaction climb and a +500
 *  food stockpile are comparable effort, capped against farming. */
export function personalGoalXp(choice: PersonalGoalChoice): number {
  const gap = Math.max(1, choice.target - choice.current);
  const pct = ['satisfaction', 'reputation', 'specialization', 'path'];
  const count = ['welfare', 'buildings', 'housing', 'work', 'population'];
  const raw = pct.includes(choice.category)
    ? 50 + gap * 8
    : count.includes(choice.category)
      ? 60 + gap * 10
      : 60 + Math.log10(gap + 1) * 45;
  return Math.max(50, Math.min(180, Math.round(raw)));
}
/** Grant XP, carrying over as many level-ups as earned. Level never
 *  drops; existing players keep their level and start XP at 0. */
export function grantGoalXp(
  pg: PersonalGoalState,
  amount: number,
  floorLevel = 1,
): { pg: PersonalGoalState; levelsGained: number } {
  const gain = Math.max(0, Math.floor(amount));
  // One level: never grant from below the kingdom level already held.
  let level = effectivePlayerLevel(floorLevel, pg.level);
  let xp = Math.max(0, Math.floor(pg.xp ?? 0)) + gain;
  let levelsGained = 0;
  // Ahmed 2026-12-14: nobody gains more than ONE level at a time.
  // Excess XP banks above the next requirement and pays out on the
  // next grant — never lost, never a double level-up in one moment.
  if (xp >= xpForLevel(level)) { xp -= xpForLevel(level); level += 1; levelsGained = 1; }
  return {
    pg: { ...pg, level, xp, totalXp: Math.max(0, Math.floor(pg.totalXp ?? 0)) + gain },
    levelsGained,
  };
}

// ── Level / XP / unlock honesty (V3.320) ────────────────────────────
export interface LevelXpUnlockView {
  level: number;
  kingdomLevel: number;
  xpLevel: number;
  mainObjectiveLevel: 1 | 2;
  xp: number;
  xpNeeded: number;
  xpRemaining: number;
  totalXp: number;
  level2Buildings: number;
  linesAr: string[];
}

/** One honest read of what the level is, where XP comes from, and
 * what it actually opens — including the limits: main objectives
 * and building unlocks stop at level 2 while XP levels continue,
 * completion alone pays no XP, and XP itself is progress only. */
export function levelXpUnlockView(state: GameState): LevelXpUnlockView {
  const pg = state.personalGoal ?? createPersonalGoalState();
  const kingdomLevel = Math.max(1, Math.floor(state.level) || 1);
  const xpLevel = Math.max(1, Math.floor(pg.level) || 1);
  const level = playerLevelFromState(state);
  const mainObjectiveLevel = mainObjectiveLevelFromState(state);
  const xp = Math.max(0, Math.floor(pg.xp ?? 0));
  const xpNeeded = xpForLevel(level);
  const xpRemaining = Math.max(0, xpNeeded - xp);
  const totalXp = Math.max(0, Math.floor(pg.totalXp ?? 0));
  const level2Buildings = Object.values(THEMES)
    .filter((t) => t.unlockLevel === 2).length;
  const ownedLands = state.cubes.filter((c) => c.owner === 'player').length;
  const watermark = pg.landsXpWatermark;

  const linesAr = [
    `مستوى المملكة ${kingdomLevel}.`,
    `مستوى الخبرة ${xpLevel}.`,
    'الأعلى منهما يفتح القصة،\nوالبناء لحد المستوى 2 بس.',
    'المستوى ما بينزلش أبدًا.',
    // V3.1855: XP points named like the TopBar badge.
    `خبرتك ${pointsCountAr(xp)} من ${pointsCountAr(xpNeeded)}.`,
    `للمستوى ${level + 1}.`,
    xpRemaining > 0 ? `باقي ${pointsCountAr(xpRemaining)}.` : 'الزيادة محفوظة للمستوى الجاي.',
    ...(xpRemaining > 0 ? [] : ['تفتح مع أول خبرة جديدة.']),
    `مجموع خبرتك: ${pointsCountAr(totalXp)}.`,
    'المطلوب يضاعف: 100، 200، 400.',
    'خبرة كبيرة تطلع مستوى واحدًا.',
    'والباقي يتحفظ، مش بيضيع.',
    'الخبرة بضغط «استلم الجائزة» بس.',
    'مش من الإكمال لوحده.',
    'يومي 5–15 · أسبوعي 80.',
    'شهري 250 أو 300.',
    'شخصي 50–180 حسب الصعوبة.',
    'منحة من اللعبة عند الضغط.',
    'بلا خصم أو وقوف على الخزينة.',
    'الجاهز غير المستلم بلا خبرة.',
    'جاهز الدوري غير المستلم ينتهي بفترته.',
    `كل ${LANDS_PER_XP_BLOCK} أراضٍ جديدة = ${LAND_BLOCK_XP} خبرة.`,
    'فوق أعلى عدد مدفوع عنه.',
    'تلقائيًا، من غير استلام.',
    `عندك دلوقتي ${landsCountAr(ownedLands)}.`,
    watermark === undefined
      ? 'أول قراءة تثبت خط الأساس.'
      : `خط الدفع عند ${watermark}.`,
    watermark === undefined
      ? 'مفيش خبرة بأثر رجعي.'
      : 'بيع وشراء ما يصنعش خبرة.',
    'المستوى 2 بطريقين:',
    'أهداف المستوى 1، أو 100 خبرة.',
    `يفتح ${buildingsCountAr(level2Buildings)} والبورصة.`,
    'وخامات البناء من المستوى 2.',
    'وصرف عملة الملك بالبناء.',
    'والجزء الثاني من القصة.',
    'منحة مرة: 500 كل مادة خام.',
    'تتثبت عند الانتقال أو أول دخول.',
    'فاتتك؟ زر «فحص» بيصرفها.',
    'هدية إكمال: 8 خشب و4 حجر.',
    'الأهداف الرئيسية للمستويين 1 و2.',
    'مفيش مبنى فوق المستوى 2.',
    `هتشوف أهداف المستوى ${mainObjectiveLevel}.`,
    'مستوى خبرتك يكمل بعدها.',
    'الفصل الثالث عند المستوى 3.',
    'الخبرة تقدم مستوى بس.',
    'ما بتخلقش ذهبًا أو سكانًا.',
    'المستوى ما يبنيش ولا يشغّل.',
    'هدفك الشخصي اختياري دائمًا.',
    'اختاره أو غيّره أو أجّله.',
    'لعبك الحر مفتوح دائمًا.',
    'الجاهز ما بيضيعش بالتأجيل.',
  ];

  return {
    level, kingdomLevel, xpLevel, mainObjectiveLevel,
    xp, xpNeeded, xpRemaining, totalXp, level2Buildings, linesAr,
  };
}
