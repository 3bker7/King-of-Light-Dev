// V3.1415 — interactive tutorial program (Ahmed order 2026-12-20).
// Psychology of teaching beginners (researched): learn by doing,
// one idea at a time (working memory ~3 concepts), just-in-time
// instead of front-loading everything, immediate feedback, light
// reward after each learned step, never a wall of text. So the
// program is phased: a short start chapter for a new king, then
// later chapters offered when their place first matters — never
// all steps back to back. Every line stays under 12 words.

export interface TutorialStep {
  id: string;
  chapter: 1 | 2 | 3;
  titleAr: string;
  textAr: string;
  /** aria-label substring of the place the glow ring highlights. */
  targetAr: string;
  /** Light gold grant from the game, claimed by the player's press. */
  rewardGold: number;
  /** V3.1416 just-in-time: shown on first open of this place,
   *  never in the main back-to-back sequence. */
  trigger?: 'bourse' | 'market' | 'visit' | 'bank' | 'stock'
    | 'search' | 'embassy' | 'provinces' | 'diamond' | 'palace'
    | 'notifications' | 'worldmap';
  /** V3.1416 real practice: step finishes when this building
   *  theme actually stands, not by press alone. */
  practiceTheme?: string;
}

export const TUTORIAL_STEPS: TutorialStep[] = [
  // Chapter 1 — the first minutes: see, build, drink, eat, live.
  { id: 'welcome-treasury', chapter: 1, titleAr: 'أهلًا بك يا ملك',
    textAr: 'دي خزنتك، ذهبك هنا يبني مملكتك.', targetAr: 'ذهب الخزينة', rewardGold: 0 },
  { id: 'build-menu', chapter: 1, titleAr: 'ابنِ من هنا',
    textAr: 'افتح البناء، اختر مبنى، وحطه على علامة زرقاء.', targetAr: 'قائمة البناء', rewardGold: 2 },
  { id: 'water-well', chapter: 1, titleAr: 'الماء أولًا',
    textAr: 'ابنِ بئرًا شغالًا، الماء المخزن وحده ما يوصلش.', targetAr: 'قائمة البناء', rewardGold: 2, practiceTheme: 'well' },
  { id: 'food-shop', chapter: 1, titleAr: 'الأكل يوصل بالمحل',
    textAr: 'مزرعة تنتج، ومحل شغال يبيع للناس.', targetAr: 'قائمة البناء', rewardGold: 2, practiceTheme: 'shop' },
  { id: 'house-work', chapter: 1, titleAr: 'سكن وشغل',
    textAr: 'بيوت تسكّن الناس، وشغل يخليهم يقعدوا.', targetAr: 'السكان', rewardGold: 2, practiceTheme: 'house' },
  { id: 'advisor-goals', chapter: 1, titleAr: 'أنا معاك دايمًا',
    textAr: 'المستشار يقولك الخطوة الجاية، والأهداف تكافئك.', targetAr: 'المستشار', rewardGold: 3 },
  // Chapter 2 — growing: chains, services, satisfaction.
  { id: 'chain-build', chapter: 2, titleAr: 'سلاسل البناء',
    textAr: 'كل منتج له سلسلة: قمح، طاحونة، مخبز، محل.', targetAr: 'قائمة البناء', rewardGold: 3 },
  { id: 'staff-service', chapter: 2, titleAr: 'الخدمة بطاقمها',
    textAr: 'عيادة بلا طبيب ومدرسة بلا معلم ما تخدمش.', targetAr: 'قائمة البناء', rewardGold: 3 },
  { id: 'satisfaction', chapter: 2, titleAr: 'رضا الناس',
    textAr: 'اضغط الرضا تعرف السبب وطريق علاجه.', targetAr: 'رضا الناس', rewardGold: 3 },
  { id: 'goals-claim', chapter: 2, titleAr: 'جوائز الأهداف',
    textAr: 'الهدف يخلص، وانت تضغط استلم الجائزة.', targetAr: 'أهداف اليوم', rewardGold: 3 },
  // V3.1417 full curriculum: remaining core systems, still one
  // short idea each; place-bound systems wait just-in-time below.
  { id: 'build-conditions', chapter: 2, titleAr: 'شروط البناء',
    textAr: 'كل مبنى له تكلفة وخامات وطاقم ومستوى.', targetAr: 'قائمة البناء', rewardGold: 3 },
  { id: 'services-faith', chapter: 2, titleAr: 'صحة وتعليم وصلاة',
    textAr: 'عيادة تعالج، مدرسة تعلم، مسجد يجمع الصلاة.', targetAr: 'قائمة البناء', rewardGold: 3 },
  { id: 'clothing-family', chapter: 2, titleAr: 'لبس وأسرة',
    textAr: 'ملابس وشغل وسكن يرفعوا الزواج والرضا.', targetAr: 'السكان', rewardGold: 3 },
  { id: 'level-growth', chapter: 2, titleAr: 'مستوى المملكة',
    textAr: 'مستواك يكبر بالأهداف والتوسع ويفتح مباني.', targetAr: 'أهداف اليوم', rewardGold: 3 },
  { id: 'night-bridge', chapter: 2, titleAr: 'ليل وكوبري',
    textAr: 'عواميد تنور الليل، وكوبري يوصل أي أرض.', targetAr: 'قائمة البناء', rewardGold: 3 },
  // Chapter 3 — the wider world: trade, visit, settings.
  { id: 'bourse-trade', chapter: 3, titleAr: 'البورصة',
    textAr: 'اشتري وبِع موارد، الأسعار تتحرك بصفقاتك.', targetAr: 'ذهب الخزينة', rewardGold: 4, trigger: 'bourse' },
  { id: 'market-players', chapter: 3, titleAr: 'سوق اللاعبين',
    textAr: 'تاجر مع ملوك حقيقيين، تخصص واعتمد عليهم.', targetAr: 'العالم المشترك', rewardGold: 4, trigger: 'market' },
  { id: 'visit-kingdoms', chapter: 3, titleAr: 'زيارة الممالك',
    textAr: 'زور مملكة غيرك وشوف ناسها ومبانيها حقيقي.', targetAr: 'العالم المشترك', rewardGold: 4, trigger: 'visit' },
  { id: 'settings-restart', chapter: 3, titleAr: 'الإعدادات والتعليم',
    textAr: 'من الإعدادات تعيد البرنامج التعليمي أي وقت.', targetAr: 'إعدادات', rewardGold: 4 },
  // V3.1417 just-in-time: each place teaches itself on first open.
  { id: 'bank-wages', chapter: 3, titleAr: 'بنك الشعب',
    textAr: 'رواتب الناس وضرائبهم ومتأخراتهم تظهر هنا.', targetAr: 'قصر الشعب وبنك الشعب', rewardGold: 4, trigger: 'bank' },
  { id: 'stock-warehouse', chapter: 3, titleAr: 'المخزون',
    textAr: 'خاماتك وأكلك هنا، والمحل يبيع للناس.', targetAr: 'المخزون', rewardGold: 3, trigger: 'stock' },
  { id: 'search-place', chapter: 3, titleAr: 'ابحث وروح',
    textAr: 'ابحث عن مبنى أو مواطن وروح له.', targetAr: 'بحث في كل شيء', rewardGold: 3, trigger: 'search' },
  { id: 'embassy-ally', chapter: 3, titleAr: 'السفارة والحليف',
    textAr: 'سفارة واحدة تربطك بحليف وتفتح تعاون.', targetAr: 'السفارات الثنائية', rewardGold: 4, trigger: 'embassy' },
  { id: 'land-expansion', chapter: 3, titleAr: 'الأرض والتوسع',
    textAr: 'أزرق أرضك، أصفر اشتري وابني، والتوسع بالرضا.', targetAr: 'قائمة البناء', rewardGold: 4, trigger: 'provinces' },
  { id: 'diamond-referral', chapter: 3, titleAr: 'صندوق الماس',
    textAr: 'الماس مكافأة، والإحالة من الإعدادات تكافئكما.', targetAr: 'صندوق الماس', rewardGold: 4, trigger: 'diamond' },
  { id: 'palace-offices', chapter: 3, titleAr: 'مكاتب المملكة',
    textAr: 'مكاتب المملكة تدير السكن والشغل والزواج.', targetAr: 'قصر الشعب وبنك الشعب', rewardGold: 4, trigger: 'palace' },
  { id: 'alerts-guide', chapter: 3, titleAr: 'التنبيهات',
    textAr: 'تنبيهات تقول المشكلة وطريق علاجها.', targetAr: 'المستشار', rewardGold: 3, trigger: 'notifications' },
  { id: 'world-map', chapter: 3, titleAr: 'خريطة العالم',
    textAr: 'خريطة العالم توري الممالك وطريق زيارتها.', targetAr: 'خريطة العالم', rewardGold: 4, trigger: 'worldmap' },
];

export const tutorialStepById = (id: string) =>
  TUTORIAL_STEPS.find((s) => s.id === id) ?? null;

/** V3.1416: the short main sequence; triggered steps wait for
 *  their place's first open instead of stacking back to back. */
export const TUTORIAL_MAIN_STEPS = TUTORIAL_STEPS.filter((s) => !s.trigger);

/** First-open step for a place, or null once seen (never repeats). */
export function justInTimeStep(trigger: string, seen: string[]) {
  const step = TUTORIAL_STEPS.find((s) => s.trigger === trigger);
  return step && !seen.includes(step.id) ? step : null;
}

/** Real practice: a build step is done only when its building
 *  theme actually stands (either half). Other steps: done. */
export function practiceDone(step: TutorialStep, buildingThemes: string[]) {
  return !step.practiceTheme || buildingThemes.includes(step.practiceTheme);
}

export const TUTORIAL_STORAGE_KEY = 'noor:tutorial:v1';

export interface TutorialProgress {
  /** Next main-sequence index; >= main length means finished. */
  index: number;
  skipped: boolean;
  /** V3.1416 just-in-time step ids already shown. */
  seen?: string[];
}

export function loadTutorialProgress(): TutorialProgress | null {
  try {
    const raw = localStorage.getItem(TUTORIAL_STORAGE_KEY);
    if (!raw) return null;
    const parsed = JSON.parse(raw);
    if (typeof parsed?.index !== 'number') return null;
    return { index: parsed.index, skipped: !!parsed.skipped,
      seen: Array.isArray(parsed.seen) ? parsed.seen.filter((x: unknown) => typeof x === 'string') : [] };
  } catch { return null; }
}

export function saveTutorialProgress(p: TutorialProgress) {
  try { localStorage.setItem(TUTORIAL_STORAGE_KEY, JSON.stringify(p)); } catch { /* private mode */ }
}
