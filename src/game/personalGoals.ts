// Infinite optional personal levels (احمد, 2026-12-09).
// Goals are generated from the kingdom's real numbers and accumulated
// path, rotate across every real system so the player discovers parts
// of the game he has not tried, and never lock free play: choose,
// change, or defer at any time with no punishment.
import { getTotalFood } from './people';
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
      return Math.floor(getTotalFood(state.warehouse));
    case 'housing':
      return state.citizens.filter((c) => c.homeCubeId !== null).length;
    case 'work':
      return state.citizens.filter((c) => c.jobCubeId !== null).length;
    case 'economy':
      return Math.floor(state.gold);
    case 'trade':
      return Math.floor(
        Object.values(state.dailySold ?? {}).reduce((a, b) => a + (b ?? 0), 0)
        + Object.values(state.dailyBought ?? {}).reduce((a, b) => a + (b ?? 0), 0)
      );
    case 'welfare':
      return owned.filter(
        (c) => WELFARE_THEMES.includes(c.themeId ?? '')
          || WELFARE_THEMES.includes(c.secondThemeId ?? '')
      ).length;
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
  food: (t) => `اجمع مخزون غذاء ${t}`,
  housing: (t) => `أسكن ${t} مواطنًا`,
  work: (t) => `شغّل ${t} مواطنًا`,
  economy: (t) => `اجمع خزينة ${t} ذهب`,
  trade: (t) => `تاجر بـ${t} وحدة اليوم`,
  welfare: (t) => `ابنِ ${t} مبنى خدمة`,
  specialization: (t) => `ارفع تخصص مورد إلى ${t}`,
  satisfaction: (t) => `ارفع رضا الشعب إلى ${t}`,
  population: (t) => `اجعل السكان ${t}`,
  buildings: (t) => `نوّع مبانيك إلى ${t} نوعًا`,
  reputation: (t) => `ارفع سمعة المملكة إلى ${t}`,
  path: (t) => `ارفع قوة مسار حكمك إلى ${t}`,
};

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
      reasonAr: `${REASONS[category]} الآن ${current}، والهدف ${target}.`,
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
