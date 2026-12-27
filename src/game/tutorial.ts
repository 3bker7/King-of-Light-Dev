// V3.1415 — interactive tutorial program (Ahmed order 2026-12-20).
// Psychology of teaching beginners (researched): learn by doing,
// one idea at a time (working memory ~3 concepts), just-in-time
// instead of front-loading everything, immediate feedback, light
// reward after each learned step, never a wall of text. So the
// program is phased: a short start chapter for a new king, then
// later chapters offered when their place first matters — never
// all steps back to back. Every line stays under 12 words.
import { THEMES, TRADED_RESOURCES, TUTORIAL_STORAGE_KEY, tutorialStorageKey } from './constants';
import { computeStaffing, makeSlotKey } from './production';
import { stepsObjectCountAr } from './countNounAr';
import { STRINGS } from './strings';
import { REFERRAL_RULES_PUBLISHED } from './referral';

export { TUTORIAL_STORAGE_KEY, tutorialStorageKey };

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
  /** V3.1418: any of these building themes standing verifies it. */
  practiceThemes?: string[];
  /** V3.1418: verified action flag (opened place, bread stocked). */
  practiceFlag?: string;
  /** V3.1418: missing condition named on a premature press. */
  practiceHintAr?: string;
  /** V3.2066 micro-use inside the place, not just its door. */
  useLabelAr?: string;
  /** V3.2081: real aria-label the use beat rings, when the
   *  inside control carries one; absent glows nothing fake. */
  useTargetAr?: string;
  /** V3.2105: hand-written door beat naming the real
   *  place (route steps name the route); the generic
   *  «افتح المكان المضيء» ordered pressing an unnamed
   *  place at 20s/40s on 17 of 18 *-used steps. */
  doorLabelAr?: string;
  /** V3.2105: aria-label the door beat rings when the
   *  first real press is not step.targetAr itself
   *  (visit via world map, bank/offices via palace). */
  doorTargetAr?: string;
}

export const TUTORIAL_STEPS: TutorialStep[] = [
  // Chapter 1 — the first minutes: see, build, drink, eat, live.
  { id: 'welcome-treasury', chapter: 1, titleAr: 'أهلًا بك يا ملك',
    textAr: 'دي خزنتك، ذهبك هنا يبني مملكتك.', targetAr: 'ذهب الخزينة', rewardGold: 0,
    // V3.2747: real event, not فهمت alone — pressing the
    // gold chip (or «وديني هناك») opens the treasury.
    practiceFlag: 'treasury-opened', doorLabelAr: 'اضغط ذهب الخزينة فوق',
    practiceHintAr: 'اضغط ذهب الخزينة فوق الأول.' },
  { id: 'build-menu', chapter: 1, titleAr: 'ابنِ من هنا',
    textAr: 'البئر أول مبنى، الماء يوصل للناس.', targetAr: 'الغذاء والزراعة', rewardGold: 2, practiceFlag: 'build-placed', doorLabelAr: 'افتح الغذاء والزراعة', useLabelAr: 'اختر بطاقة بئر ماء', useTargetAr: 'بطاقة بناء بئر ماء', practiceHintAr: 'حطه على علامة مضيئة.' },
  { id: 'water-well', chapter: 1, titleAr: 'الماء أولًا',
    textAr: 'ابنِ بئرًا شغالًا، الماء المخزن وحده ما يوصلش.', targetAr: 'قائمة البناء', rewardGold: 2, practiceTheme: 'well', practiceHintAr: 'البئر مش شغال: ابنِه أو ادفع صيانته.' },
  { id: 'house-work', chapter: 1, titleAr: 'بيت للناس',
    textAr: 'ابنِ بيتًا، الناس تسكن فيه.', targetAr: 'قائمة البناء', rewardGold: 2, practiceTheme: 'house', practiceHintAr: 'لسه مفيش بيت واقف.' },
  { id: 'advisor-goals', chapter: 1, titleAr: 'أنا معاك دايمًا',
    textAr: 'افتح المستشار، يقولك تعمل إيه دلوقتي.', targetAr: 'المستشار', rewardGold: 3, practiceFlag: 'advisor-used', doorLabelAr: 'افتح المستشار', useLabelAr: 'اضغط خطوة يقترحها المستشار', useTargetAr: 'اضغط خطوة المستشار', practiceHintAr: 'افتح موجز المملكة واضغط خطوته.' },
  // Chapter 2 — growing: chains, services, satisfaction.
  { id: 'chain-build', chapter: 2, titleAr: 'سلاسل البناء',
    textAr: 'القمح يبقى دقيق، والدقيق يبقى خبز.', targetAr: 'قائمة البناء', rewardGold: 3, practiceFlag: 'bread-stocked', practiceHintAr: 'لسه مفيش خبز: شغّل حلقات السلسلة بطاقمها.' },
  // V3.2747: production before shop — the shop is asked
  // only after the bread chain stocks something sellable
  // (was chapter 1, before any production: empty lesson).
  { id: 'food-shop', chapter: 2, titleAr: 'الأكل يوصل بالمحل',
    textAr: 'الآن ابنِ المحل؛ عندك ما تبيعه.', targetAr: 'قائمة البناء', rewardGold: 2, practiceTheme: 'shop', practiceHintAr: 'المحل محتاج عامل شغال يبيع للناس.' },
  { id: 'staff-service', chapter: 2, titleAr: 'الخدمة بطاقمها',
    textAr: 'الخدمة تشتغل لما يكون فيها عمال.', targetAr: 'قائمة البناء', rewardGold: 3, practiceThemes: ['clinic', 'school', 'theater', 'cafe', 'restaurant', 'cemetery'], practiceHintAr: 'شغّل خدمة بطاقمها أو ابنِ مقبرة.' },
  { id: 'satisfaction', chapter: 2, titleAr: 'رضا الناس',
    textAr: 'اضغط الرضا تعرف السبب وطريق علاجه.', targetAr: 'رضا الناس', rewardGold: 3, practiceFlag: 'satisfaction-used', doorLabelAr: 'افتح رضا الناس', useLabelAr: 'اضغط سببًا لترى علاجه', useTargetAr: 'اضغط سبب', practiceHintAr: 'افتح الرضا واضغط سببًا فيه.' },
  { id: 'goals-claim', chapter: 2, titleAr: 'جوائز الأهداف',
    textAr: 'الهدف يخلص، وانت تضغط استلم الجائزة.', targetAr: 'أهداف اليوم', rewardGold: 3, practiceFlag: 'objectives-used', doorLabelAr: 'افتح أهداف اليوم', useLabelAr: 'بدّل فلترًا أو استلم جائزة', useTargetAr: 'بدّل فلتر', practiceHintAr: 'افتح الأهداف واستعملها فعلًا.' },
  // V3.1417 full curriculum: remaining core systems, still one
  // short idea each; place-bound systems wait just-in-time below.
  { id: 'build-conditions', chapter: 2, titleAr: 'شروط البناء',
    textAr: 'اضغط ؟ تشوف تكلفة المبنى وشروطه.', targetAr: 'قائمة البناء', rewardGold: 3, practiceFlag: 'building-info-opened', practiceHintAr: 'اضغط ؟ جنب مبنى وشوف شروطه.' },
  { id: 'services-faith', chapter: 2, titleAr: 'صحة وتعليم وصلاة',
    textAr: 'ابنِ خدمة واحدة، وخلّي فيها عمال.', targetAr: 'قائمة البناء', rewardGold: 3, practiceThemes: ['clinic', 'school', 'mosque'], practiceHintAr: 'ابنِ مسجدًا أو شغّل عيادة/مدرسة بطاقمها.' },
  { id: 'clothing-family', chapter: 2, titleAr: 'لبس وأسرة',
    textAr: 'محل الملابس يلبّس الناس ويرفع رضاهم.', targetAr: 'قائمة البناء', rewardGold: 3, practiceThemes: ['clothing_shop'], practiceHintAr: 'محل الملابس محتاج عامل شغال.' },
  { id: 'level-growth', chapter: 2, titleAr: 'مستوى المملكة',
    textAr: 'الأهداف تكبّر مستواك وتفتح مباني جديدة.', targetAr: 'للمستوى التالي', rewardGold: 3, practiceFlag: 'level-used', useLabelAr: 'اضغط تفاصيل المستوى', useTargetAr: 'اضغط تفاصيل المستوى', practiceHintAr: 'اضغط شارة المستوى ثم تفاصيل المستوى.' },
  { id: 'night-bridge', chapter: 2, titleAr: 'ليل وكوبري',
    textAr: 'عمود النور ينور الطريق بالليل.', targetAr: 'قائمة البناء', rewardGold: 3, practiceThemes: ['bridge', 'lamp_post'], practiceHintAr: 'عمود النور مش شغال: ابنِه أو صلّحه.' },
  // Chapter 3 — the wider world: trade, visit, settings.
  { id: 'bourse-trade', chapter: 3, titleAr: 'البورصة',
    textAr: 'اشتري وبِع موارد، الأسعار تتحرك بصفقاتك.', targetAr: 'البورصة', rewardGold: 4, trigger: 'bourse', practiceFlag: 'bourse-used', doorLabelAr: 'افتح البورصة', useLabelAr: 'اختر موردًا وشوف سعره', useTargetAr: 'اختر مورد', practiceHintAr: 'افتح البورصة واختر موردًا.' },
  { id: 'market-players', chapter: 3, titleAr: 'سوق اللاعبين',
    textAr: 'تاجر مع ملوك حقيقيين، تخصص واعتمد عليهم.', targetAr: 'السوق العالمي', rewardGold: 4, trigger: 'market', practiceFlag: 'market-used', doorLabelAr: 'افتح السوق العالمي', useLabelAr: 'اضغط عرضًا وشوف تفاصيله', useTargetAr: 'اضغط عرض', practiceHintAr: 'افتح السوق واضغط عرضًا.' },
  { id: 'visit-kingdoms', chapter: 3, titleAr: 'زيارة الممالك',
    textAr: 'زور مملكة غيرك وشوف ناسها ومبانيها حقيقي.', targetAr: 'زيارة مملكة', rewardGold: 4, trigger: 'visit', practiceFlag: 'visit-used', doorLabelAr: 'افتح خريطة العالم وزور مملكة', doorTargetAr: 'خريطة العالم', useLabelAr: 'حرّك الكاميرا داخل الزيارة', practiceHintAr: 'زور مملكة وحرّك الكاميرا فيها.' },
  { id: 'settings-restart', chapter: 3, titleAr: 'الإعدادات والتعليم',
    textAr: 'من الإعدادات تعيد البرنامج التعليمي أي وقت.', targetAr: 'إعدادات', rewardGold: 4, practiceFlag: 'settings-used', doorLabelAr: 'افتح الإعدادات', useLabelAr: 'بدّل أي إعداد يناسبك', useTargetAr: 'تبديل المؤثرات الصوتية', practiceHintAr: 'افتح الإعدادات وبدّل إعدادًا.' },
  // V3.1417 just-in-time: each place teaches itself on first open.
  { id: 'bank-wages', chapter: 3, titleAr: 'بنك الشعب',
    textAr: 'قرض القصر واستصناع البنك وثروته تظهر هنا.', targetAr: 'قصر الشعب وبنك الشعب', rewardGold: 4, trigger: 'bank', practiceFlag: 'bank-used', doorLabelAr: 'افتح القصر ثم بنك الشعب', doorTargetAr: 'قصر الحاكم', useLabelAr: 'اضغط قسمًا داخل البنك', useTargetAr: 'اضغط قسم', practiceHintAr: 'افتح البنك واضغط قسمًا فيه.' },
  { id: 'stock-warehouse', chapter: 3, titleAr: 'المخزون',
    textAr: 'خاماتك وأكلك هنا، والمحل يبيع للناس.', targetAr: 'المخزون', rewardGold: 3, trigger: 'stock', practiceFlag: 'stock-used', doorLabelAr: 'افتح المخزون', useLabelAr: 'اضغط موردًا في المخزون', useTargetAr: 'اضغط مورد', practiceHintAr: 'افتح المخزون واضغط موردًا.' },
  // V3.2103: use beat rings the real field («حقل البحث»
  // aria-label in BuildDock) instead of glowing nothing
  // at the writing moment; word-only law unchanged.
  { id: 'search-place', chapter: 3, titleAr: 'ابحث وروح',
    textAr: 'ابحث عن مبنى أو مواطن وروح له.', targetAr: 'بحث في كل شيء', rewardGold: 3, trigger: 'search', practiceFlag: 'search-used', doorLabelAr: 'افتح بحث في كل شيء', useLabelAr: 'اكتب كلمة في البحث', useTargetAr: 'حقل البحث', practiceHintAr: 'افتح البحث واكتب كلمة.' },
  { id: 'embassy-ally', chapter: 3, titleAr: 'السفارة والحليف',
    textAr: 'سفارة واحدة تربطك بحليف وتفتح تعاون.', targetAr: 'السفارات الثنائية', rewardGold: 4, trigger: 'embassy', practiceFlag: 'embassy-used', doorLabelAr: 'افتح السفارات الثنائية', useLabelAr: 'اضغط سفارة أو طلبًا', useTargetAr: 'اضغط سفارة', practiceHintAr: 'افتح السفارات واضغط سفارة أو طلبًا.' },
  { id: 'land-expansion', chapter: 3, titleAr: 'الأرض والتوسع',
    textAr: 'أزرق أرضك، أصفر اشتري وابني، والتوسع بالرضا.', targetAr: 'الولايات', rewardGold: 4, trigger: 'provinces', practiceFlag: 'provinces-used', doorLabelAr: 'افتح الولايات', useLabelAr: 'اضغط ولاية وشوفها', useTargetAr: 'اضغط ولاية', practiceHintAr: 'افتح الولايات واضغط ولاية.' },
  // V3.2402: referral wording follows the real gate — while
  // the candidate rules are unpublished the present-tense
  // promise contradicted Settings («لسه مش مفتوحة»).
  { id: 'diamond-referral', chapter: 3, titleAr: 'صندوق الماس',
    textAr: REFERRAL_RULES_PUBLISHED
      ? 'الماس مكافأة، والإحالة من الإعدادات تكافئكما.'
      : 'الماس مكافأة، والإحالة لسه مش مفتوحة.',
    targetAr: 'صندوق الماس', rewardGold: 4, trigger: 'diamond', practiceFlag: 'diamond-used', doorLabelAr: 'افتح صندوق الماس', useLabelAr: 'اضغط حزمة وشوفها', useTargetAr: 'اضغط حزمة', practiceHintAr: 'افتح الصندوق واضغط حزمة.' },
  { id: 'palace-offices', chapter: 3, titleAr: 'مكاتب المملكة',
    textAr: 'مكاتب المملكة تدير السكن والشغل والزواج.', targetAr: 'مكاتب المملكة', rewardGold: 4, trigger: 'palace', practiceFlag: 'palace-used', doorLabelAr: 'افتح القصر ثم مكاتب المملكة', doorTargetAr: 'قصر الحاكم', useLabelAr: 'افتح مكتبًا من المكاتب', useTargetAr: 'افتح مكتب', practiceHintAr: 'افتح المكاتب وادخل مكتبًا.' },
  { id: 'alerts-guide', chapter: 3, titleAr: 'التنبيهات',
    textAr: 'تنبيهات تقول المشكلة وطريق علاجها.', targetAr: 'إشعارات', rewardGold: 3, trigger: 'notifications', practiceFlag: 'notifications-used', doorLabelAr: 'افتح إشعارات', useLabelAr: 'اضغط تنبيهًا وروح لعلاجه', useTargetAr: 'اضغط تنبيه', practiceHintAr: 'افتح التنبيهات واضغط تنبيهًا.' },
  { id: 'world-map', chapter: 3, titleAr: 'خريطة العالم',
    textAr: 'خريطة العالم توري الممالك وطريق زيارتها.', targetAr: 'خريطة العالم', rewardGold: 4, trigger: 'worldmap', practiceFlag: 'worldmap-used', doorLabelAr: 'افتح خريطة العالم', useLabelAr: 'اضغط مملكة على الخريطة', useTargetAr: 'اضغط مملكة', practiceHintAr: 'افتح الخريطة واضغط مملكة.' },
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

/** V3.1421: practice themes are the player's own working
 *  buildings only — a maintenance-stopped building serves
 *  nobody, and a neutral/bank building is not the player's.
 *  V3.1422: working also means staffed — a workerless shop or
 *  doctorless clinic serves nobody, so it cannot finish its
 *  step; crewless buildings (well, house) count standing. */
export function practiceBuildingThemes(cubes: {
  id: number; owner: string; themeId: string | null;
  secondThemeId: string | null; degraded?: boolean;
}[], population: number, citizens: unknown[] = []): string[] {
  const staffing = computeStaffing(cubes as never[], population,
    citizens as never[]);
  const themes: string[] = [];
  for (const c of cubes) {
    if (c.owner !== 'player' || c.degraded) continue;
    const halves: (string | null)[] = [c.themeId, c.secondThemeId];
    halves.forEach((theme, slot) => {
      if (theme && staffing.staffedSlots.has(
        makeSlotKey(c.id, slot === 0 ? 0 : 1))) themes.push(theme);
    });
  }
  return themes;
}

/** Real practice: a build step is done only when its building
 *  theme actually stands (either half). Other steps: done. */
export function practiceDone(step: TutorialStep, buildingThemes: string[],
  practiceFlags: string[] = [], replay = false) {
  // V3.2480 (Instinct live 14:13 on V3.2478): guide
  // replay «الماء أولًا» showed 3 checkmarks before
  // any press and zero glow — clearing session
  // flags at pick was not enough, because a theme
  // step derives placed from the standing staffed
  // building in the save. Replay re-teaches: only
  // a placement made during the replay itself
  // (build-placed, cleared at pick) finishes it.
  if (replay && (step.practiceTheme || step.practiceThemes?.length))
    return practiceFlags.includes('build-placed');
  // V3.2474 owner defect: «ابنِ من هنا» finishes on a
  // real placement (build-placed), never on choosing
  // a card. V3.2477 (Instinct live 13:46): any
  // standing building counted as placed, so the
  // place beat showed ✓ before any placement and
  // the glow fell back to the finished food door —
  // only the real placement flag finishes it now.
  if (step.id === 'build-menu')
    return practiceFlags.includes('build-placed');
  if (step.practiceTheme) return buildingThemes.includes(step.practiceTheme);
  if (step.practiceThemes?.length)
    return step.practiceThemes.some((t) => buildingThemes.includes(t));
  if (step.practiceFlag) return practiceFlags.includes(step.practiceFlag);
  return true;
}

/** V3.2084: which real press finishes a *-used micro-use
 *  beat. Close/back/cancel/skip and disabled controls never
 *  count. «ابنِ من هنا» orders choosing a building card and
 *  placing it, so no press at all finishes build-used: App
 *  latches it from the real selection state
 *  (activeBuildTheme, beside theme-chosen) — the «؟» info
 *  button, another category door, a bridge card, a
 *  short-materials inspection or any HUD button no longer
 *  finish the step with no building chosen. V3.2085:
 *  «زيارة مملكة» orders «حرّك الكاميرا داخل الزيارة», so
 *  no press finishes visit-used either — App latches it
 *  from the engine's real user-camera signal (drag/pinch/
 *  wheel/zoom/keys) while visiting; leaving, a banner tap
 *  or typing elsewhere no longer finish it. V3.2086:
 *  «ابحث وروح» orders «اكتب كلمة في البحث», so no press
 *  finishes search-used either — focusing the empty field
 *  or any button no longer finishes it; only a real
 *  non-empty input in «حقل البحث» does
 *  (tutorialSearchWordCounts, wired input-event-only in
 *  the overlay, never from searchQuery state, which
 *  return-to-place fills programmatically). V3.2087:
 *  «الإعدادات والتعليم» orders «بدّل أي إعداد يناسبك», so
 *  no press finishes settings-used either — نسخ الرابط or
 *  دليل المملكة no longer finish it; only a real changed
 *  setting value while Settings is open does
 *  (tutorialSettingsChanged, latched in App). V3.2088:
 *  «البورصة» orders «اختر موردًا وشوف سعره», so no press
 *  finishes bourse-used either — buy/sell batches or max
 *  no longer finish it with no resource chosen; only
 *  selecting a real traded resource card does
 *  (tutorialBourseResourceCounts, latched in App). V3.2089:
 *  «سوق اللاعبين» orders «اضغط عرضًا وشوف تفاصيله», so no
 *  press finishes market-used either — tabs, refresh, filter
 *  or instant-buy buttons no longer finish it with no offer
 *  pressed; only selecting a really listed offer and seeing
 *  its details does (tutorialMarketListingCounts, latched
 *  in App). V3.2090: «المخزون» orders «اضغط موردًا في
 *  المخزون», so no press finishes stock-used either — any
 *  HUD button no longer finishes it, and the resource rows
 *  themselves were plain divs with no press at all; only
 *  selecting a real traded resource row and seeing its
 *  quantity does (tutorialStockResourceCounts, latched in
 *  App). V3.2091: «بنك الشعب» ordered «افتح تبويبًا داخل
 *  البنك» but BankOverlay has no tabs (stacked sections),
 *  so no press finishes bank-used either — a loan/repay
 *  press or any HUD button no longer finishes it; only
 *  selecting a real section chip, which scrolls to and
 *  highlights that section spending nothing, does
 *  (tutorialBankSectionCounts, latched in App). V3.2092:
 *  «السفارة والحليف» orders «اضغط سفارة أو طلبًا», so no
 *  press finishes embassy-used either — refresh/collect/
 *  approve/reject/dissolve/propose or any HUD button no
 *  longer finish it, and the cards themselves were plain
 *  divs with no press at all; only selecting a real
 *  embassy/request card chip (highlight only, spending
 *  nothing) or the empty-state «اضغط سفارة جديدة» safe
 *  act does (tutorialEmbassyCardCounts, latched in App).
 *  V3.2093: «الأرض والتوسع» orders «اضغط ولاية وشوفها»,
 *  so no press finishes provinces-used either — camp fly,
 *  province-event buttons or any HUD button no longer
 *  finish it with no province pressed; only flying to a
 *  real province center from its card does
 *  (tutorialProvinceCounts, latched in App). V3.2094:
 *  «صندوق الماس» orders «اضغط حزمة وشوفها», so no press
 *  finishes diamond-used either — axis tabs, claim/apply/
 *  preview or any HUD button no longer finish it with no
 *  package pressed; only the package-card press event
 *  selecting a real package does
 *  (tutorialDiamondPackageCounts, latched in App).
 *  V3.2095: «مكاتب المملكة» orders «افتح مكتبًا من
 *  المكاتب», so no press finishes palace-used either —
 *  the bank chip or any HUD button after palace-opened
 *  no longer finishes it with no office entered; the
 *  door (palace-opened, palace card open) and real
 *  office entry (openOfficeTab a real office tab,
 *  however reached) are separate flags, and only the
 *  entry latches palace-used in App
 *  (tutorialPalaceOfficeCounts). V3.2096: «رضا الناس»
 *  orders «اضغط سببًا لترى علاجه», so no press finishes
 *  satisfaction-used either — any HUD button after
 *  satisfaction-opened no longer finishes it with no
 *  reason pressed; only the reason-button press carrying
 *  a real reason id while the satisfaction panel is
 *  open latches it in App, before the gold early branch
 *  (tutorialSatisfactionReasonCounts). V3.2097:
 *  «جوائز الأهداف» orders «بدّل فلترًا أو استلم
 *  جائزة», so no press finishes objectives-used
 *  either — period tabs, objective select, personal
 *  choose/defer or any HUD button after
 *  objectives-opened no longer finish it with no
 *  filter switched and no reward claimed; only a
 *  real filter change (never re-pressing the active
 *  filter) or a real claim press inside the panel
 *  latches it in App while objectivesOpen
 *  (tutorialObjectivesUseCounts). V3.2098: «أنا
 *  معاك دايمًا» orders «اضغط خطوة يقترحها
 *  المستشار», so no press finishes advisor-used
 *  either — tab switches, help toggle, other
 *  onExecuteAction remedies or any HUD button after
 *  advisor-opened no longer finish it with no first
 *  step pressed; only the briefing first-step
 *  button's own report latches it in App while
 *  advisorOverlayOpen (tutorialAdvisorFirstStepCounts).
 *  V3.2099: «التنبيهات» orders «اضغط تنبيهًا وروح
 *  لعلاجه», so no press finishes notifications-used
 *  either — system-notice «فحص», dev-news publish,
 *  or any HUD button after notifications-opened no
 *  longer finish it with no waiting item pressed;
 *  only the waiting row's navigate press carrying a
 *  really-listed item id (or the empty-state safe
 *  «روح للمستشار» act) latches it in App while the
 *  panel is open (tutorialNotificationCounts).
 *  V3.2102: «مستوى المملكة» was the only rewarded
 *  practice step with no beats — pressing the badge
 *  finished it while «تفاصيل المستوى» stayed folded
 *  unseen, and the idle hint ordered pressing the
 *  step explanation itself. No press finishes
 *  level-used either; only unfolding the details
 *  summary's own report latches it in App while the
 *  goals panel is open (tutorialLevelDetailsCounts),
 *  and the badge alone is the door (level-opened).
 *  Other -used steps keep generic micro-use (V3.2066). */
export function tutorialUsePressCounts(flag: string,
  name: string, disabled = false): boolean {
  if (disabled) return false;
  if (/إغلاق|ارجع|إلغاء|تخطي/.test(name)) return false;
  if (flag === 'build-used' || flag === 'visit-used' ||
      flag === 'search-used' || flag === 'settings-used' ||
      flag === 'bourse-used' || flag === 'market-used' ||
      flag === 'stock-used' || flag === 'bank-used' ||
      flag === 'embassy-used' || flag === 'provinces-used' ||
      flag === 'diamond-used' || flag === 'palace-used' ||
      flag === 'satisfaction-used' ||
      flag === 'objectives-used' ||
      flag === 'advisor-used' ||
      flag === 'notifications-used' ||
      flag === 'worldmap-used' ||
      flag === 'level-used')
    return false;
  return true;
}

/** V3.2086: search-used finishes only on a real written
 *  word in the search field itself — empty/whitespace and
 *  any other field (world-map kingdom search) never do. */
export function tutorialSearchWordCounts(label: string,
  value: string): boolean {
  return label === 'حقل البحث' && value.trim().length > 0;
}

/** V3.2087: settings-used finishes only when a real
 *  setting value changed — sound mute, graphics quality
 *  mode, or perf overlay. Same values (pressing the
 *  already-current quality) and no baseline never do. */
export interface TutorialSettingsSnapshot {
  muted: boolean; qualityMode: string; perfOverlay: boolean;
}
export function tutorialSettingsChanged(
  before: TutorialSettingsSnapshot | null,
  after: TutorialSettingsSnapshot | null): boolean {
  if (!before || !after) return false;
  return before.muted !== after.muted ||
    before.qualityMode !== after.qualityMode ||
    before.perfOverlay !== after.perfOverlay;
}

/** V3.2088: bourse-used finishes only on selecting a
 *  real traded resource — unknown/empty never do, and
 *  selecting spends no trade. */
export function tutorialBourseResourceCounts(
  resource: string | null | undefined): boolean {
  return !!resource &&
    (TRADED_RESOURCES as string[]).includes(resource);
}

/** V3.2089: market-used finishes only on selecting an
 *  offer that really exists in the market list — unknown,
 *  empty or stale ids never do, and selecting spends no
 *  trade. V3.2101: with no offers at all the ordered
 *  press could not exist, so the empty-state
 *  «اعرض بضاعتك للبيع» act reports 'empty-mine', counted
 *  only while listings are truly empty. */
export function tutorialMarketListingCounts(
  listingId: string | null | undefined,
  listingIds: readonly string[] | null | undefined): boolean {
  if (!listingId || !listingIds) return false;
  if (listingId === 'empty-mine') return listingIds.length === 0;
  return listingIds.includes(listingId);
}

/** V3.2090: stock-used finishes only on selecting a
 *  real traded resource row — unknown/empty never do,
 *  and selecting spends nothing. */
export function tutorialStockResourceCounts(
  resource: string | null | undefined): boolean {
  return !!resource &&
    (TRADED_RESOURCES as string[]).includes(resource);
}

/** V3.2091: bank-used finishes only on selecting a real
 *  bank section — unknown/empty never do, and selecting
 *  spends nothing (scroll + highlight only). */
export const TUTORIAL_BANK_SECTIONS = [
  'palace', 'loan', 'istisna', 'bank',
] as const;
export function tutorialBankSectionCounts(
  section: string | null | undefined): boolean {
  return !!section &&
    (TUTORIAL_BANK_SECTIONS as readonly string[]).includes(section);
}

/** V3.2092: embassy-used finishes only on selecting a
 *  real embassy/request card that exists in the panel —
 *  unknown, empty or stale ids never do, and selecting
 *  spends nothing (highlight only). The empty state (no
 *  embassy, no request) has one safe act instead:
 *  «اضغط سفارة جديدة» scrolls to the propose form (or
 *  the sign-in notice offline), proposing nothing. */
export const TUTORIAL_EMBASSY_NEW = 'new-embassy';
export function tutorialEmbassyCardCounts(
  cardId: string | null | undefined,
  cardIds: readonly string[] | null | undefined): boolean {
  if (cardId === TUTORIAL_EMBASSY_NEW) return true;
  return !!cardId && !!cardIds && cardIds.includes(cardId);
}

/** V3.2093: provinces-used finishes only on flying to
 *  a province center that really exists in the panel —
 *  unknown, empty or stale centers never do, and flying
 *  spends nothing (camera + highlight only). */
export function tutorialProvinceCounts(
  centerCubeId: number | null | undefined,
  centerCubeIds: readonly number[] | null | undefined): boolean {
  return typeof centerCubeId === 'number' &&
    !!centerCubeIds && centerCubeIds.includes(centerCubeId);
}

/** V3.2094: diamond-used finishes only on the package-card
 *  press event selecting a package that really exists —
 *  unknown/empty/stale ids and building-theme axis buttons
 *  never do, and selecting spends nothing (no claim, no
 *  apply, no preview). Latched on the press event itself,
 *  never on already-selected state. */
export function tutorialDiamondPackageCounts(
  packageId: string | null | undefined,
  packageIds: readonly string[] | null | undefined): boolean {
  return !!packageId && !!packageIds &&
    packageIds.includes(packageId);
}

/** V3.2095: palace-used finishes only on real office
 *  entry — openOfficeTab holding a real office tab
 *  (PalaceOfficeTab in game/types), however reached
 *  (palace grid, search, side menu, advisor). The door
 *  palace-opened (palace card open, no office entered)
 *  and unknown/empty tabs never do, and entering an
 *  office spends nothing. */
export const TUTORIAL_PALACE_OFFICES = [
  'labor', 'housing', 'marriage', 'police', 'travel',
  'citizens', 'eternal', 'shares', 'possessions',
] as const;
export function tutorialPalaceOfficeCounts(
  tab: string | null | undefined): boolean {
  return !!tab &&
    (TUTORIAL_PALACE_OFFICES as readonly string[]).includes(tab);
}

/** V3.2096: satisfaction-used finishes only on pressing
 *  a real satisfaction reason (SatisfactionReason id in
 *  game/hudDetails) — unknown/empty never do, and the
 *  press only routes to the cure place, spending
 *  nothing. App latches it from onFix carrying the
 *  reason id while hudDetail==='satisfaction' (onFix is
 *  shared with the population panel, whose stat presses
 *  carry no reason id), before the gold early branch
 *  the arrears reason routes through. */
export const TUTORIAL_SATISFACTION_REASONS = [
  'food', 'hunger', 'water', 'housing', 'employment',
  'entertainment', 'arrears',
] as const;
export function tutorialSatisfactionReasonCounts(
  reasonId: string | null | undefined): boolean {
  return !!reasonId &&
    (TUTORIAL_SATISFACTION_REASONS as readonly string[])
      .includes(reasonId);
}

/** V3.2097: objectives-used finishes only on a real
 *  act inside the objectives panel — switching the
 *  goal filter to a different real filter
 *  (GoalCardFilter in game/openGoals; re-pressing the
 *  active filter is no switch), or pressing a real
 *  claim («استلم الجائزة» / collect-all, rendered
 *  only while a reward is ready; the claim stays
 *  manual by the player's press, grant never from
 *  the treasury). Period tabs, objective select,
 *  personal choose/defer and unknown acts never do.
 *  App latches it from the panel callback while
 *  objectivesOpen. */
export const TUTORIAL_OBJECTIVES_FILTERS = [
  'all', 'done', 'pending', 'ready',
] as const;
export function tutorialObjectivesUseCounts(
  act: string | null | undefined,
  fromFilter?: string | null | undefined): boolean {
  if (act === 'claim') return true;
  return !!act && !!fromFilter && act !== fromFilter &&
    (TUTORIAL_OBJECTIVES_FILTERS as readonly string[])
      .includes(act) &&
    (TUTORIAL_OBJECTIVES_FILTERS as readonly string[])
      .includes(fromFilter);
}

/** V3.2098: advisor-used finishes only on the real
 *  first-step button in the briefing tab — its own
 *  report, never any other onExecuteAction remedy
 *  (briefing lines, fax advice), tab switch or help
 *  toggle. App latches it from the panel callback
 *  while advisorOverlayOpen. The press itself keeps
 *  its existing remedy behavior unchanged. */
export function tutorialAdvisorFirstStepCounts(
  source: string | null | undefined): boolean {
  return source === 'first-step';
}

/** V3.2099: notifications-used finishes only on the
 *  navigate press of a waiting item that really
 *  exists in the panel list — unknown, empty or
 *  stale ids never do, and navigating spends
 *  nothing (it only opens the cure surface). The
 *  empty state (nothing awaiting) has one safe act
 *  instead: «روح للمستشار» opens the advisor, the
 *  fax/remedy place, proposing and spending
 *  nothing. App latches it while the panel is open. */
export const TUTORIAL_NOTIFICATIONS_EMPTY = 'empty-advisor';
export function tutorialNotificationCounts(
  itemId: string | null | undefined,
  itemIds: readonly string[] | null | undefined): boolean {
  if (itemId === TUTORIAL_NOTIFICATIONS_EMPTY) return true;
  return !!itemId && !!itemIds && itemIds.includes(itemId);
}

/** V3.2100: worldmap-used finishes only on pressing
 *  another kingdom that really exists in the map
 *  list — canvas hit, search row or adjacent
 *  neighbour; unknown, empty, stale or own uid
 *  never do, and pressing only selects the kingdom
 *  card, spending nothing. Team research: with no
 *  other kingdoms shown, the one safe act is
 *  «اضغط مملكتي» — pressing own kingdom literally,
 *  selecting its card, spending nothing. With no
 *  kingdoms at all there is no honest completion:
 *  refresh stays a retry with no latch, never a
 *  fake «pressed a kingdom». App latches while the
 *  map is open. */
export const TUTORIAL_WORLDMAP_EMPTY = 'empty-mine';
export function tutorialWorldMapKingdomCounts(
  kingdomUid: string | null | undefined,
  kingdomUids: readonly string[] | null | undefined,
  myUid?: string | null | undefined): boolean {
  if (kingdomUid === TUTORIAL_WORLDMAP_EMPTY) return true;
  return !!kingdomUid && kingdomUid !== myUid &&
    !!kingdomUids && kingdomUids.includes(kingdomUid);
}

/** V3.2102: level-used finishes only on unfolding
 *  «تفاصيل المستوى» itself — the summary's own report
 *  on open (never on close); unknown/empty never do,
 *  and unfolding spends nothing. */
export function tutorialLevelDetailsCounts(
  act: string | null | undefined): boolean {
  return act === 'level-details';
}

/** V3.1460: a practice step whose every practice building is
 *  still locked at the player's level (services-faith and
 *  clothing-family at level 1 — clinic/school/mosque and the
 *  clothing shop all unlock at level 2) must name the opening
 *  level, never order an impossible build (AUD-11 law,
 *  V3.1457-59). Any practice building already open keeps the
 *  real practice hint. */
export function tutorialPracticeHintAr(step: TutorialStep,
  playerLevel: number): string {
  // V3.1464: the bourse opens at level 2 — replaying its guide
  // explanation at level 1 must name the opening level, never
  // order opening a locked place whose button is hidden.
  if (step.trigger === 'bourse' && playerLevel < 2)
    return 'البورصة تفتح في المستوى 2 — كمّل أهدافك.';
  const themes = [
    ...(step.practiceTheme ? [step.practiceTheme] : []),
    ...(step.practiceThemes ?? []),
  ];
  const unlockLevels = themes
    .map((t) => THEMES[t as keyof typeof THEMES]?.unlockLevel)
    .filter((n): n is number => typeof n === 'number');
  if (unlockLevels.length && unlockLevels.every((n) => n > playerLevel))
    return `تمرينها يفتح في المستوى ${Math.min(...unlockLevels)} — كمّل أهدافك.`;
  return step.practiceHintAr ?? 'ابنِه فعلًا الأول، أنا مستنيك هنا.';
}

/** V3.1418 permanent kingdom guide: every explanation retrievable
 *  any time, grouped by chapter in the guide panel. */
export function guideSteps() {
  return [...TUTORIAL_STEPS].sort((a, b) => a.chapter - b.chapter);
}

// V3.1445: house/clothing glow rings the build menu where
// the practice building is built — both rang the population
// chip, a different place than the one explained.
// V3.1439: market/visit glow rings the market panel and the
// visit banner — both rang the shared-world chip instead.
// V3.1438: land-expansion glow rings the provinces chip itself —
// it opened from the provinces panel but rang the build menu,
// a different place than the one explained.
// V3.1436: palace-offices glow rings the offices grid itself —
// its target was the bank panel's label, closed when the palace
// card opens the step, so the ring never appeared.
// V3.1435: level-growth was the only rewarded step with no
// practice — gift by press alone, glow on the goals chip.
// Practice is pressing the level badge, opening its details.
// V3.1434: build-conditions practice is opening a building's
// own card (cost/workers/level), not chapter 1's latched
// build-menu flag — a gift verifies only its own lesson.
// V3.1427: glow ring lights the explained place — bourse step
// rings the bourse button, alerts step rings notifications.
// V3.1426: cemetery/entertainment obstacles teach staff-service,
// so its practice also accepts a standing cemetery and a staffed
// theater/cafe/restaurant — building what the advisor asked for
// must finish the step it taught.
// V3.1425: services-faith practice also accepts a standing
// mosque — the mosque obstacle maps here, so building the mosque
// the advisor asked for must finish the step it taught.
// V3.1418: a current obstacle is taught before any new system —
// the advisor's real first step maps to its tutorial explanation,
// silent once learned (claimed) or already shown (seen).
const OBSTACLE_STEP: Record<string, string> = {
  water: 'water-well', food_source: 'food-shop', food_stock: 'food-shop',
  shop: 'food-shop', housing: 'house-work', jobs: 'house-work',
  clinic: 'services-faith', medicine: 'services-faith',
  school: 'services-faith', mosque: 'services-faith',
  clothing: 'clothing-family', treasury: 'bank-wages',
  arrears: 'bank-wages', cemetery: 'staff-service',
  entertainment: 'staff-service',
};
export function obstacleTutorialStep(obstacleId: string,
  seen: string[] = [], claimed: string[] = []) {
  const step = tutorialStepById(OBSTACLE_STEP[obstacleId] ?? '');
  return step && !seen.includes(step.id) && !claimed.includes(step.id)
    ? step : null;
}

/** Next explanation: current obstacle first, then the new system
 *  whose place was just opened. */
export function tutorialNextStep(args: {
  obstacleId: string; trigger: string; seen?: string[]; claimed?: string[];
}) {
  return obstacleTutorialStep(args.obstacleId, args.seen ?? [],
    args.claimed ?? []) ??
    justInTimeStep(args.trigger, args.seen ?? []);
}

/** V3.1428: glow ring lights a visible place only — a folded
 *  0x0 button or the tutorial's own advisor figure is not the
 *  explained place, so both are skipped; none visible, no ring.
 *  V3.1446: on screen too — an element scrolled or translated
 *  outside the viewport keeps real size but lights empty space,
 *  so it is skipped for a visible twin; none on screen, no ring.
 *  V3.2073: a real part must show — a 2px sliver counted as
 *  on-screen, the clamped ring lit an edge the player cannot
 *  see or press, and no direction hint fired. On screen now
 *  means at least a quarter of each dimension shows (and at
 *  least 12px, capped by the element's own size); a sliver
 *  falls through to tutorialOffscreenHint's direction.
 *  V3.2075: among passers the most visible wins — the first
 *  quarter-visible chip used to beat a fully shown twin later
 *  in DOM order, lighting the clipped edge instead of the
 *  whole button. Visible area fraction ranks, ties keep the
 *  first, missing geometry counts as fully shown.
 *  V3.2076: visible means inside the scroll clip too — a build
 *  card scrolled outside its sheet keeps a rect on screen, so
 *  viewport-only measuring lit empty space over the map and
 *  no hint fired. Candidates carry their overflow ancestors'
 *  clip rect; shown/rank/hint/ring measure viewport ∩ clip.
 *  V3.2077: visible means pressable too — a target under an
 *  open modal curtain (BuildingInfoCard fixed inset-0) keeps
 *  its rect on screen, so the ring lit it above the curtain
 *  and the press landed on the curtain, closing the card.
 *  Candidates carry the covered fraction sampled over the
 *  visible part; under a quarter pressable gets no ring and
 *  the hint names the cover instead of pointing at it. */
export interface GlowCandidate {
  label: string; w: number; h: number; insideTutorial: boolean;
  x?: number; y?: number; vw?: number; vh?: number;
  clip?: TutorialRect | null;
  /** Fraction of the visible part covered by a layer above
   *  (0 pressable, 1 fully covered); absent = unmeasured. */
  cover?: number;
  /** V3.2081: a disabled place (level-locked card) cannot
   *  receive the press the ring orders — never lit. */
  disabled?: boolean;
  /** V3.2106: the place lives inside the folded side
   *  menu, or is the «القائمة» pill that unfolds it. */
  inSideMenu?: boolean;
  menuPill?: boolean;
  /** V3.2108: the place lives inside the header, or
   *  is the «إظهار الشريط» button that unfolds it. */
  inHeader?: boolean;
  headerShow?: boolean;
  /** V3.2491: exact typed publisher of the beat. */
  typed?: boolean;
  /** V3.2497: typed building card (298x64) is the
   *  real press, exempt from wide-short rejection. */
  card?: boolean;
  /** V3.2495: computed-invisible (display/visibility/
   *  opacity/aria-hidden on self or ancestor) — a live
   *  rect the player cannot see never rings. */
  hidden?: boolean;
}
/** Effective visible bounds: viewport ∩ scroll clip. */
export function glowBounds(c: GlowCandidate) {
  return {
    loX: Math.max(0, c.clip ? c.clip.x : 0),
    hiX: Math.min(c.vw ?? Infinity,
      c.clip ? c.clip.x + c.clip.w : Infinity),
    loY: Math.max(0, c.clip ? c.clip.y : 0),
    hiY: Math.min(c.vh ?? Infinity,
      c.clip ? c.clip.y + c.clip.h : Infinity),
  };
}
function pickGlowBy<T extends GlowCandidate>(
  candidates: T[], match: (c: T) => boolean): T | null {
  const shown = (pos: number | undefined, size: number,
    lo: number, hi: number) => pos === undefined ? size
    : Math.min(pos + size, hi) - Math.max(pos, lo);
  const passes = (amount: number, size: number) =>
    amount >= Math.min(size, Math.max(12, size / 4));
  let best: T | null = null;
  let bestFraction = -1;
  let bestWeakest = -1;
  let bestArea = Infinity;
  for (const c of candidates) {
    if (!match(c) || c.w <= 0 || c.h <= 0 ||
      c.insideTutorial || c.disabled || c.hidden) continue;
    // V3.2478 (Instinct live 13:56): the 386px dock
    // nav strip won the ring — glow on everything.
    // A wide-short container is never the press;
    // no ring beats a whole-bar ring.
    // V3.2497: typed exact publisher is the real
    // press (298x64 well card) — wide-short law
    // kills untyped containers only.
    if (!c.card && c.w > 240 && c.h < 100) continue;
    const b = glowBounds(c);
    const sx = shown(c.x, c.w, b.loX, b.hiX);
    const sy = shown(c.y, c.h, b.loY, b.hiY);
    if (!passes(sx, c.w) || !passes(sy, c.h)) continue;
    const fx = sx / c.w;
    const fy = sy / c.h;
    // V3.2077: pressable fraction = shown × uncovered. Under
    // a quarter of the whole place pressable, the ring would
    // light a cover the press cannot reach — no ring. NaN
    // cover is broken geometry, never pressable.
    const uncovered = c.cover === undefined ? 1 : 1 - c.cover;
    if (!(uncovered >= 0)) continue;
    const fraction = fx * fy * uncovered;
    if (c.cover !== undefined && fraction < 0.25) continue;
    // Equal area: the balanced twin (weaker axis stronger)
    // beats a thin strip; full ties keep DOM order.
    // V3.2474 owner defect: a container and its button
    // can tie fully (dock nav vs category door) — the
    // smaller place is the real press, never the
    // whole container («التأثيرات على كله»).
    const weakest = Math.min(fx, fy);
    const area = c.w * c.h;
    if (fraction > bestFraction ||
      (fraction === bestFraction && weakest > bestWeakest) ||
      (fraction === bestFraction && weakest === bestWeakest &&
        area < bestArea)) {
      best = c;
      bestFraction = fraction;
      bestWeakest = weakest;
      bestArea = area;
    }
  }
  return best;
}
export function pickGlowTarget<T extends GlowCandidate>(
  candidates: T[], targetAr: string): T | null {
  return pickGlowBy(candidates, (c) => c.label.includes(targetAr));
}
/** V3.2491: typed twins obey the same visibility law
 *  as text twins — first-in-DOM clipped/covered twin
 *  used to win the ring over a fully shown twin. */
export function pickTypedGlowTarget<T extends GlowCandidate>(
  candidates: T[]): T | null {
  return pickGlowBy(candidates, (c) => c.typed === true);
}

/** V3.2106 owner defect: seven doors (market, embassy,
 *  world map, diamond, notifications, bourse) live
 *  inside the side menu, folded below 2xl until
 *  «القائمة» is pressed — the named door was not on
 *  screen, no ring lit anything, and the generic
 *  «افتح قائمته الأول» never named the menu button.
 *  A folded (0x0) side-menu door rings the «القائمة»
 *  pill itself; opening the menu moves the ring onto
 *  the door with no further change. A visible door or
 *  twin, an absent door, no pill (2xl header), or a
 *  covered pill never falls back — no fake ring. */
export function tutorialMenuDoorFallback<
  T extends GlowCandidate>(
  candidates: T[], targetAr: string): T | null {
  if (!targetAr || pickGlowTarget(candidates, targetAr))
    return null;
  const folded = candidates.some((c) =>
    c.label.includes(targetAr) && c.inSideMenu &&
    (c.w <= 0 || c.h <= 0 || c.hidden) &&
    !c.insideTutorial && !c.disabled);
  if (!folded) return null;
  return candidates.find((c) => c.menuPill &&
    pickGlowTarget([c], c.label) === c) ?? null;
}

/** V3.2108 owner defect: folding the header hides
 *  every header door — treasury, satisfaction, level
 *  badge, stock, settings, and the menu/advisor
 *  pills themselves (TopBar headerFolded hides all
 *  non-fold children). The V3.2106 menu fallback
 *  gives null (its pill is folded too) and the
 *  generic «افتح قائمته الأول» names the wrong menu.
 *  A folded (0x0) header door rings the «إظهار
 *  الشريط» button itself; unfolding moves the ring
 *  onto the door — or onto the «القائمة» pill for
 *  side-menu doors. A visible door or twin, an
 *  absent door, a non-header door, or a covered
 *  show button never falls back — no fake ring. */
export function tutorialHeaderDoorFallback<
  T extends GlowCandidate>(
  candidates: T[], targetAr: string): T | null {
  if (!targetAr || pickGlowTarget(candidates, targetAr))
    return null;
  const folded = candidates.some((c) =>
    c.label.includes(targetAr) && c.inHeader &&
    (c.w <= 0 || c.h <= 0 || c.hidden) &&
    !c.insideTutorial && !c.disabled);
  if (!folded) return null;
  return candidates.find((c) => c.headerShow &&
    pickGlowTarget([c], c.label) === c) ?? null;
}

/** V3.2067 owner defect: no ring must not mean no guidance.
 *  When the explained place is off screen, name its direction
 *  and the exact swipe; when it is not shown at all (closed
 *  menu), declare that honestly instead of pointing at air. */
export function tutorialOffscreenHint<T extends GlowCandidate>(
  candidates: T[], targetAr: string):
  { dir: 'above' | 'below' | 'left' | 'right' | 'hidden';
    textAr: string } | null {
  if (!targetAr) return null;
  if (pickGlowTarget(candidates, targetAr)) return null;
  const real = candidates.filter((c) => c.label.includes(targetAr) &&
    c.w > 0 && c.h > 0 && !c.insideTutorial && !c.disabled &&
    !c.hidden &&
    c.x !== undefined && c.y !== undefined &&
    c.vw !== undefined && c.vh !== undefined);
  if (!real.length) {
    // V3.2083 owner defect: «ابنِ من هنا» level 1 opening the
    // mines category — every card shown but level-locked, the
    // glow rightly skips them, and «لسه مش ظاهر» was false.
    // Shown-but-all-locked names the lock and sends the player
    // to another category; an enabled card anywhere keeps its
    // direction hint above, folded 0x0 twins stay generic.
    const shownLocked = candidates.some((c) =>
      c.label.includes(targetAr) && c.w > 0 && c.h > 0 &&
      !c.insideTutorial && c.disabled && !c.hidden);
    return { dir: 'hidden', textAr: shownLocked
      ? 'الظاهر هنا مقفول بمستواك، افتح فئة أخرى.'
      : 'المكان لسه مش ظاهر، افتح قائمته الأول.' };
  }
  // V3.2076: distance/overflow against viewport ∩ clip, so a
  // card scrolled out of its sheet names the sheet swipe that
  // reveals it instead of staying silent over empty space.
  const dist = (c: T) => { const b = glowBounds(c);
    return Math.max(0, b.loX - (c.x! + c.w), c.x! - b.hiX) +
      Math.max(0, b.loY - (c.y! + c.h), c.y! - b.hiY); };
  const c = real.reduce((a, b) => dist(b) < dist(a) ? b : a);
  const b = glowBounds(c);
  // V3.2077: on screen but under a cover — a swipe cannot
  // reveal it; name the cover so the player closes what is
  // above it first. Off-screen keeps its direction below.
  if (dist(c) === 0 && c.cover !== undefined) {
    const sx = Math.min(c.x! + c.w, b.hiX) - Math.max(c.x!, b.loX);
    const sy = Math.min(c.y! + c.h, b.hiY) - Math.max(c.y!, b.loY);
    const pressable = (sx / c.w) * (sy / c.h) * (1 - c.cover);
    if (pressable < 0.25)
      return { dir: 'hidden',
        textAr: 'المكان مغطى دلوقتي، اقفل اللي فوقه الأول.' };
  }
  // V3.2073: direction from the clipped edge, not the centre —
  // a right-edge sliver near the top was named «فوق», and that
  // swipe never reveals it. Largest overflow names the side.
  // The swipe surface is the list when the clip bound (inside
  // the screen) is what hides it, the screen otherwise.
  const surfY = b.loY > 0 || b.hiY < c.vh! ? 'القائمة' : 'الشاشة';
  const surfX = b.loX > 0 || b.hiX < c.vw! ? 'القائمة' : 'الشاشة';
  const over = [
    { dir: 'below' as const, by: c.y! + c.h - b.hiY,
      textAr: `المكان تحت: اسحب ${surfY} لفوق.` },
    { dir: 'above' as const, by: b.loY - c.y!,
      textAr: `المكان فوق: اسحب ${surfY} لتحت.` },
    { dir: 'right' as const, by: c.x! + c.w - b.hiX,
      textAr: `المكان يمين: اسحب ${surfX} لشمال.` },
    { dir: 'left' as const, by: b.loX - c.x!,
      textAr: `المكان شمال: اسحب ${surfX} ليمين.` },
  ].reduce((a, b2) => b2.by > a.by ? b2 : a);
  return { dir: over.dir, textAr: over.textAr };
}

export interface TutorialProgress {
  /** Next main-sequence index; >= main length means finished. */
  index: number;
  skipped: boolean;
  /** V3.1441: only confirmed «تخطي الكل» silences automatic
   *  steps — skipping the last chapter must not. */
  autoOff?: boolean;
  /** V3.1416 just-in-time step ids already shown. */
  seen?: string[];
}

export function loadTutorialProgress(identity: string): TutorialProgress | null {
  try {
    const raw = localStorage.getItem(tutorialStorageKey(identity));
    if (!raw) return null;
    const parsed = JSON.parse(raw);
    if (typeof parsed?.index !== 'number') return null;
    return { index: parsed.index, skipped: !!parsed.skipped,
      autoOff: typeof parsed.autoOff === 'boolean' ? parsed.autoOff : undefined,
      seen: Array.isArray(parsed.seen) ? parsed.seen.filter((x: unknown) => typeof x === 'string') : [] };
  } catch { return null; }
}

export function saveTutorialProgress(identity: string, p: TutorialProgress) {
  try { localStorage.setItem(tutorialStorageKey(identity), JSON.stringify(p)); } catch { /* private mode */ }
}

export function clearTutorialProgress(identity: string) {
  try { localStorage.removeItem(tutorialStorageKey(identity)); } catch { /* private mode */ }
}

/**
 * V3.2538 legacy migration, run synchronously inside the auth
 * callback BEFORE setWorldUser and before any cloud-owner
 * marker write, while the marker still names the previous
 * owner. Rules: marker = arriving uid -> migrate to that uid;
 * marker = someone else -> leave v1 sleeping for its owner;
 * no marker -> guest, or the arriving uid (the designed
 * guest-kingdom conversion on first sign-in). An existing v2
 * bucket always wins. v1 is deleted only after a verified
 * read-back of the copy (or when it is corrupt and the marker
 * matches the arriving identity).
 */
export function migrateLegacyTutorialProgress(
  uid: string | null,
  slotOwnerUid: string | null,
): void {
  try {
    const raw = localStorage.getItem(TUTORIAL_STORAGE_KEY);
    if (!raw) return;
    if (slotOwnerUid && slotOwnerUid !== uid) return;
    const identity = uid ? `uid:${uid}` : 'guest';
    let parsed: unknown = null;
    try { parsed = JSON.parse(raw); } catch { parsed = null; }
    const valid = typeof (parsed as { index?: unknown })?.index === 'number';
    if (!valid) {
      if (slotOwnerUid === uid) localStorage.removeItem(TUTORIAL_STORAGE_KEY);
      return;
    }
    if (localStorage.getItem(tutorialStorageKey(identity)) !== null) {
      localStorage.removeItem(TUTORIAL_STORAGE_KEY);
      return;
    }
    localStorage.setItem(tutorialStorageKey(identity), raw);
    if (localStorage.getItem(tutorialStorageKey(identity)) === raw) {
      localStorage.removeItem(TUTORIAL_STORAGE_KEY);
    }
  } catch { /* private mode: legacy stays for a later entry */ }
}

/** V3.1431: a chapter end pauses the program (Ahmed: «مش كله
 *  ورا بعض») — progress saves at the next chapter and the next
 *  entry resumes it; inside a chapter it advances at once. */
export function tutorialAdvance(index: number) {
  const next = index + 1;
  const pause = next < TUTORIAL_MAIN_STEPS.length &&
    TUTORIAL_MAIN_STEPS[next].chapter !==
      TUTORIAL_MAIN_STEPS[index]?.chapter;
  return { next, pause };
}

/** V3.1432: skipping a chapter pauses like finishing it —
 *  progress saves at the next chapter, next entry resumes it;
 *  skipping the last chapter finishes the program. */
export function tutorialSkipChapter(index: number) {
  const chapter = TUTORIAL_MAIN_STEPS[index]?.chapter;
  const next = TUTORIAL_MAIN_STEPS.findIndex(
    (s, i) => i > index && s.chapter !== chapter);
  return next === -1
    ? { next: TUTORIAL_MAIN_STEPS.length, pause: false }
    : { next, pause: true };
}

/** V3.1437: «تخطي الكل» silences automatic steps — progress at
 *  the end by skipping means no just-in-time step pops on first
 *  opening a place (guide replay stays manual). Finishing
 *  normally, or skipping one chapter, keeps place lessons. */
export function tutorialAutoStepsOff(
  progress: TutorialProgress | null): boolean {
  if (!progress || progress.index < TUTORIAL_MAIN_STEPS.length)
    return false;
  // V3.1441: explicit flag wins; legacy end+skipped (saved
  // before the flag) was a confirmed skip-all, stays silent.
  return progress.autoOff ?? !!progress.skipped;
}

/** V3.1429: full restart replays the main sequence only — places
 *  already taught just-in-time stay seen and never repeat. */
export function restartTutorialProgress(
  progress: TutorialProgress | null): TutorialProgress {
  // V3.1443: main lessons replay on restart, so their taught
  // record clears; just-in-time place lessons stay seen (V3.1429).
  const placeIds = new Set(TUTORIAL_STEPS
    .filter((s) => s.trigger).map((s) => s.id));
  return { index: 0, skipped: false, autoOff: false,
    seen: (progress?.seen ?? []).filter((id) => placeIds.has(id)) };
}

/** V3.1443: a main lesson taught early by a current obstacle
 *  (shown just-in-time and claimed) never repeats when the main
 *  sequence reaches it. Seen-but-unclaimed still teaches in
 *  main; claimed-but-unseen (chapter restart) still replays. */
export function tutorialResumeIndex(index: number,
  seen: string[] = [], claimed: string[] = []): number {
  let i = index;
  while (i < TUTORIAL_MAIN_STEPS.length &&
    seen.includes(TUTORIAL_MAIN_STEPS[i].id) &&
    claimed.includes(TUTORIAL_MAIN_STEPS[i].id)) i++;
  return i;
}

// V3.2063 owner defect: the card was fixed bottom-center and
// sat ON the phone build sheet / open menus, ignoring corners.
// Placement is now chosen from safe candidates scored by real
// overlap with open menus, bars and the glow target itself.
export interface TutorialRect { x: number; y: number; w: number; h: number }
const rectOverlap = (a: TutorialRect, b: TutorialRect) =>
  Math.max(0, Math.min(a.x + a.w, b.x + b.w) - Math.max(a.x, b.x)) *
  Math.max(0, Math.min(a.y + a.h, b.y + b.h) - Math.max(a.y, b.y));

// V3.2299: Instinct live measured the card covering 78.4%
// of the header — the registry counted only header
// fragments, never the whole bar. Dedupe is geometric:
// a rect inside a larger counted rect is dropped, but a
// fixed menu rendered outside its DOM parent (menu pill /
// advisor / side menu live inside <header>, far below it)
// still counts on its own.
export function tutorialObstacleRects(
  rects: TutorialRect[], vw: number, vh: number): TutorialRect[] {
  const valid = rects.filter((r) => r.w > 0 && r.h > 0 &&
    !(r.w >= vw && r.h >= vh) &&
    r.x + r.w > 0 && r.x < vw && r.y + r.h > 0 && r.y < vh);
  return valid.filter((r, i) => !valid.some((o, j) => j !== i &&
    o.x <= r.x && o.y <= r.y &&
    o.x + o.w >= r.x + r.w && o.y + o.h >= r.y + r.h &&
    (o.w * o.h > r.w * r.h || j < i)));
}

/** V3.2300: the header+ticker stack is a hard floor for
 *  the card, not just another scored obstacle — a panel
 *  below it must never trade the card back over the top
 *  stack. A dragged-down header is not part of the stack
 *  (it still counts as an ordinary obstacle); the ticker
 *  always is, at its real locked/interactive height. */
export function tutorialSafeTop(
  header: TutorialRect | null,
  ticker: TutorialRect | null,
  strip?: TutorialRect | null): number {
  let bottom = 0;
  if (header && header.y <= 8 && header.w > 0 && header.h > 0)
    bottom = Math.max(bottom, header.y + header.h);
  if (ticker && ticker.w > 0 && ticker.h > 0)
    bottom = Math.max(bottom, ticker.y + ticker.h);
  // V3.2342: the in-flow advice pill under the ticker is
  // part of the top stack — scored as an obstacle alone
  // it still lost to a panel in crowded geometry and the
  // card covered its remedy button live.
  if (strip && strip.w > 0 && strip.h > 0)
    bottom = Math.max(bottom, strip.y + strip.h);
  return bottom > 0 ? bottom + 8 : 8;
}

/** V3.2567: a protected rect behind a modal backdrop
 *  is already unreadable — protecting the in-game stamp
 *  while settings was open pushed the card onto the
 *  settings text live (stamp 0% covered, panel text
 *  covered instead). A rect contained in a dialog is
 *  the readable one and stays protected; a rect merely
 *  overlapped by / outside every open dialog while one
 *  is open sits under its backdrop and is dropped. */
export function filterOccludedProtectedRects(
  rects: TutorialRect[], dialogs: TutorialRect[],
): TutorialRect[] {
  if (!dialogs.length) return rects;
  return rects.filter((r) => dialogs.some((d) =>
    d.x <= r.x && d.y <= r.y &&
    d.x + d.w >= r.x + r.w && d.y + d.h >= r.y + r.h));
}

export function tutorialCardPlacement(args: {
  vw: number; vh: number; card: { w: number; h: number };
  obstacles: TutorialRect[]; target: TutorialRect | null;
  safeTop?: number;
  // V3.2565: small protected rects (build stamp) —
  // area scoring alone let the card cover 40.3% of
  // the stamp live because the settings panel's area
  // outweighed it. Protected overlap decides first;
  // ordinary scoring only breaks ties among spots
  // covering the protected rects least.
  protectedRects?: TutorialRect[];
  // V3.2569: open dialog panel itself — its text
  // outranks even protected stamps (Instinct: text
  // zero but stamp back to 40% when stamp dropped;
  // both zero needs dialog tier + released safeTop).
  dialogRects?: TutorialRect[];
}): TutorialRect {
  const m = 8;
  const w = Math.min(args.card.w, args.vw - m * 2);
  const h = Math.min(args.card.h, args.vh - m * 2);
  // V3.2068 owner defect: candidates also derive from every
  // open menu's own edges (just above/below/beside it and the
  // glow target), so a free band between two menus is found
  // instead of the fixed grid landing on one of them.
  const rects = [...args.obstacles,
    ...(args.protectedRects ?? []),
    ...(args.dialogRects ?? []),
    ...(args.target ? [args.target] : [])];
  const clampX = (x: number) =>
    Math.min(Math.max(m, x), Math.max(m, args.vw - w - m));
  const clampY = (y: number) =>
    Math.min(Math.max(m, y), Math.max(m, args.vh - h - m));
  const xs = [...new Set([m, Math.max(m, (args.vw - w) / 2),
    args.vw - w - m,
    ...rects.flatMap((o) => [clampX(o.x - w - m),
      clampX(o.x + o.w + m), clampX(o.x), clampX(o.x + o.w - w)])])];
  const allYs = [...new Set([m, m + 64,
    Math.max(m, (args.vh - h) / 2),
    args.vh - h - m - 72, args.vh - h - m,
    ...(args.safeTop ? [clampY(args.safeTop)] : []),
    ...rects.flatMap((o) => [clampY(o.y - h - m),
      clampY(o.y + o.h + m)])])];
  // Hard safeTop whenever fitting below it is possible
  // (V3.2509: Instinct live V3.2506 card still covered
  // «الولايات» 60.5% — the impossibility fallback
  // unfiltered every y, top candidates included, so
  // crowded geometry could rest over the chips row).
  // Impossible geometry anchors bottom (max y) as
  // least-bad; residual overlap there is declared,
  // never claimed zero.
  const safeTop = args.safeTop ?? m;
  const ys = safeTop <= args.vh - h - m
    ? allYs.filter((y) => y >= safeTop)
    : [clampY(args.vh - h - m)];
  let best: TutorialRect = { x: xs[1], y: ys[0], w, h };
  let bestKey: [number, number, number, number, number] =
    [Infinity, Infinity, Infinity, Infinity, Infinity];
  // V3.2356: clearance is lexicographic after overlap.
  // Scoring overlap alone let a grid candidate flush
  // against an open menu (0px gap) beat the menu-edge
  // candidate resting 8px clear on the low-resting
  // tie-break, so the card touched the menu it dodged.
  // The halo is the card area inside the obstacle's 8px
  // expansion but outside the obstacle itself.
  const halo = (r: TutorialRect, o: TutorialRect) =>
    rectOverlap(r, { x: o.x - m, y: o.y - m,
      w: o.w + m * 2, h: o.h + m * 2 }) - rectOverlap(r, o);
  for (const y of ys) for (const x of xs) {
    const r = { x, y, w, h };
    let overlap = 0, clearance = 0;
    for (const o of args.obstacles) {
      overlap += rectOverlap(r, o) * 4;
      clearance += halo(r, o) * 4;
    }
    if (args.target) {
      overlap += rectOverlap(r, args.target) * 8;
      clearance += halo(r, args.target) * 8;
    }
    let protectedOverlap = 0;
    for (const o of args.protectedRects ?? [])
      protectedOverlap += rectOverlap(r, o);
    let dialogOverlap = 0;
    for (const o of args.dialogRects ?? [])
      dialogOverlap += rectOverlap(r, o);
    // Prefer resting low (thumb reach) when equally safe.
    const key: [number, number, number, number, number] =
      [dialogOverlap, protectedOverlap, overlap, clearance,
        args.vh - y];
    if (key[0] < bestKey[0] ||
        (key[0] === bestKey[0] && (key[1] < bestKey[1] ||
        (key[1] === bestKey[1] && (key[2] < bestKey[2] ||
        (key[2] === bestKey[2] && (key[3] < bestKey[3] ||
        (key[3] === bestKey[3] && key[4] < bestKey[4])))))))) {
      bestKey = key; best = r;
    }
  }
  return best;
}

/** V3.2750 slice 9: the Inspector sheet is non-modal, so
 *  its text never took the dialog tier (V3.2569) and the
 *  protected build stamp (V3.2565) outranked it — live
 *  390x844 the 360x104 card rested at y645 covering a
 *  19px strip of real Inspector text at every scroll
 *  stop (45/45 text points) while the band below the
 *  panel bottom 664 to the dock 780 stood free. The
 *  overlay now feeds the panel as dialog-tier text; when
 *  even that best spot still overlaps the panel, zero
 *  is geometrically impossible and the card suspends
 *  until the panel closes instead of covering text. */
export function tutorialCardPanelSuspended(
  spot: TutorialRect, panelRects: TutorialRect[],
): boolean {
  return panelRects.some((p) => rectOverlap(spot, p) > 0);
}

/** Glow ring never leaves the screen corners. V3.2074: a
 *  partial target's ring is clipped to the viewport (2px
 *  inset), never translated full-size into empty space beside
 *  the visible part the player must press. V3.2076: clipped
 *  to the scroll sheet too — a half-in-sheet card's ring must
 *  not paint over the map below the sheet. */
export function clampGlowRing(r: TutorialRect, vw: number,
  vh: number, clip?: TutorialRect | null): TutorialRect {
  // Per axis: overflow of at most 8px (the overlay's 6px pad
  // plus the 2px inset) means the target itself is fully
  // shown, so the full ring just shifts to the inset as
  // before; deeper overflow means the target is cut, so the
  // ring clips to its visible part instead of shifting.
  const axis = (pos: number, size: number, lo: number,
    hi: number) => {
    const over = Math.max(lo - pos, pos + size - hi, 0);
    if (size <= hi - lo && over <= 8)
      return { pos: Math.min(Math.max(lo, pos), hi - size), size };
    const start = Math.min(Math.max(lo, pos), hi);
    return { pos: start,
      size: Math.max(0, Math.min(hi, pos + size) - start) };
  };
  const ax = axis(r.x, r.w, Math.max(2, clip?.x ?? 2),
    Math.min(vw - 2, clip ? clip.x + clip.w : vw - 2));
  const ay = axis(r.y, r.h, Math.max(2, clip?.y ?? 2),
    Math.min(vh - 2, clip ? clip.y + clip.h : vh - 2));
  return { x: ax.pos, y: ay.pos, w: ax.size, h: ay.size };
}

/** Arrow sits on the side with room, never off screen. */
export function tutorialArrowSide(
  ring: TutorialRect, vh: number): 'above' | 'below' {
  return ring.y + ring.h + 36 > vh ? 'above' : 'below';
}

/** V3.2747 guide-place decision: every «وديني هناك» press
 *  answers — never the old silent return. Camera flies only
 *  in target-found, to the real computed mark; guiding never
 *  chooses/clears the player's card and never builds/buys. */
export type TutorialGuidePlaceState =
  'target-found' | 'no-active-theme' | 'theme-changed' |
  'no-valid-target';
export function tutorialGuidePlaceDecision(
  requestedTheme: string | null,
  currentTheme: string | null,
  hasValidTarget: boolean,
): { state: TutorialGuidePlaceState; textAr: string; fly: boolean } {
  if (!requestedTheme) return { state: 'no-active-theme',
    textAr: 'اختر بطاقة المبنى أولًا، ثم اطلب التوجيه.', fly: false };
  if (currentTheme !== requestedTheme)
    return { state: 'theme-changed',
      textAr: 'تغيّر اختيار المبنى؛ اختره مجددًا.', fly: false };
  if (!hasValidTarget) return { state: 'no-valid-target',
    textAr: 'لا يوجد مكان صالح لهذا المبنى الآن.', fly: false };
  return { state: 'target-found',
    textAr: 'وجدت مكانًا مناسبًا؛ اتبع العلامة المضيئة.', fly: true };
}

/** V3.2747: the guide arrow never covers the version stamp
 *  (live 456px2: arrow [8,754 24x32] over stamp [8,757
 *  72x19] at 390x844). Stamp zone: left 8, safe right 104,
 *  top vh-93 (dock 70 + bottom 4 + line 19). Arrow centre
 *  shifts right inside the ring span when it can clear the
 *  stamp; a narrow ring hides the arrow — the one glow
 *  ring and «وديني هناك» still point, nothing misleads. */
export function tutorialArrowCenterX(
  ring: TutorialRect, vh: number): number | null {
  const side = tutorialArrowSide(ring, vh);
  const arrowY = side === 'above' ? ring.y - 28 : ring.y + ring.h - 4;
  const center = ring.x + ring.w / 2;
  const hitsStamp = center - 12 < 104 && center + 12 > 8 &&
    arrowY < vh - 70 && arrowY + 32 > vh - 93;
  if (!hitsStamp) return center;
  const shifted = 104 + 12;
  return shifted <= ring.x + ring.w - 12 ? shifted : null;
}

/** V3.2069 owner defect «مفيش تاثير»: one visible celebration
 *  beat on every finish — live practice or a فهمت press on a
 *  non-practice / already-standing step alike. Light: under
 *  1.5s, no continuous sound, reduced-motion stills it. */
export const TUTORIAL_CELEBRATION_MS = 1000;

/** فهمت press law: done celebrates before moving on, not-done
 *  waits for real practice, a second press mid-celebration is
 *  ignored so the gift/advance can never double-fire. */
export function tutorialPressOutcome(practiceIsDone: boolean,
  celebrating: boolean, alreadyWaiting = false): 'premature' | 'celebrate' | 'ignore' | 'advance' {
  if (celebrating) return 'ignore';
  if (practiceIsDone) return 'celebrate';
  // V3.2530: second فهمت advances without reward — a stuck
  // practice step (7/16 every entry) must never trap beginner.
  return alreadyWaiting ? 'advance' : 'premature';
}

/** V3.2339 presented baseline: a JIT lesson is armed by
 *  opening its place, but market/bourse/embassy/advisor
 *  gates hide the card while the player practices there.
 *  Capture practice state when the lesson is presented
 *  (armed), not on first visible render — otherwise work
 *  completed behind the gate looks pre-existing on return
 *  and the celebration/JIT close never fires. Practice
 *  already done before arming stays baseline-true (فهمت
 *  press claims it); disarming resets, so work done while
 *  the lesson is closed is pre-existing on reopening. */
export function tutorialPresentedBaseline(
  current: boolean | null, presented: boolean,
  practiceIsDone: boolean): boolean | null {
  if (!presented) return null;
  return current ?? practiceIsDone;
}

/** The one live celebration is due only when the card is
 *  visible again and practice flipped after presentation. */
export function tutorialLiveCelebrationDue(
  baseline: boolean | null, active: boolean,
  practiceIsDone: boolean, celebrating = false): boolean {
  return active && practiceIsDone && baseline === false &&
    !celebrating;
}

/** Live advisor reaction to what the player just did. */
export function tutorialReactionAr(
  state: 'idle' | 'waiting' | 'premature' | 'done'): string {
  switch (state) {
    case 'waiting': return 'أنا شايفك، كمّل وأنا معاك.';
    case 'premature': return 'لسه، جرّب الخطوة المضيئة الأول.';
    case 'done': return 'أحسنت يا ملك! دي خطوة حقيقية.';
    default: return 'يلا بينا، خطوة واحدة بس.';
  }
}

/** V3.2070 owner defect «مفيش ديناميكية في التعليم وممل»:
 *  beats advanced silently and the spoken line never changed
 *  while the player acted. Once a beat really completes, the
 *  advisor reacts at once and names the next beat; no praise
 *  before real progress, and the final beat is the
 *  celebration's, not this line's. */
export function tutorialBeatReactionAr(
  beats: TutorialBeat[]): string | null {
  const done = beats.filter((b) => b.done).length;
  const next = currentTutorialBeat(beats);
  if (!done || !next) return null;
  return `تمام، شفتك! اللي بعده: ${next.labelAr}`;
}

// V3.2065 owner defect: a build step was one lecture. It now
// walks three verified beats — open the build menu, choose the
// building's own card (the glow rings the card itself, not the
// menu door), then place it on a blue mark. Each beat completes
// only by its real flag/theme; the place beat glows nothing
// fake (blue marks live on the canvas, not the DOM).
// V3.2485 owner defect: guidance matched Arabic
// aria-label substrings, so a renamed or duplicated
// label silently broke the ring. Every beat now also
// carries ONE typed target with a stable id; DOM
// doors/cards publish data-tutorial-target and the
// overlay rings that exact element first (aria text
// stays only as fallback for panel beats with no DOM
// contract yet). Guidance never completes a beat:
// done still comes only from the real flag/theme/
// placement, never from ringing or pressing the ring.
export type TutorialTarget =
  | { kind: 'panel'; id: string }
  | { kind: 'card'; theme: string }
  | { kind: 'place'; theme: string }
  | { kind: 'none' };
export function tutorialTargetKey(t: TutorialTarget): string {
  return t.kind === 'panel' ? `panel:${t.id}`
    : t.kind === 'card' ? `card:${t.theme}`
    : t.kind === 'place' ? `place:${t.theme}` : 'none';
}
export interface TutorialBeat {
  id: 'open' | 'choose' | 'place' | 'use' | 'locked' | 'wait';
  labelAr: string;
  targetAr: string;
  target: TutorialTarget;
  done: boolean;
}
// V3.2082 owner defect follow-up: the choose beat named the
// card but not its category, so opening a wrong category
// completed «open» and the card was absent. The label now
// appends the card's real category (THEMES -> STRINGS, the
// same name the BuildDock category door carries); a theme
// with no category keeps the plain label, never invented.
export function tutorialCategoryAr(theme: string): string {
  const cat = THEMES[theme as keyof typeof THEMES]?.category;
  return cat ? STRINGS.categories[cat] : '';
}
export function tutorialChooseLabelAr(theme: string,
  name: string): string {
  const catAr = tutorialCategoryAr(theme);
  return `اختر بطاقة ${name}`;
}
// V3.2082: opening a wrong category no longer completes the
// open beat — it names and rings the card's own category
// door (aria-label in BuildDock) and completes only on that
// category's flag (App latches build-opened:<cat>), choosing,
// or placing. No category: plain menu beat, never invented.
// V3.2488: the open flag latches forever, but a card
// exists only inside its open sheet/panel — closing
// it left «اختر بطاقة» current with no card in the
// DOM (no ring, guide press dead). With the live
// open category known, open.done is live truth:
// closed/wrong category returns the beat to «افتح
// الفئة» ringing its always-mounted door; chosen/
// placed (done) never regress. Undefined live keeps
// the latched-flag law for legacy callers.
export function tutorialOpenBeat(theme: string,
  practiceFlags: string[], done: boolean,
  liveOpenCategory?: string | null): TutorialBeat {
  const cat = THEMES[theme as keyof typeof THEMES]?.category;
  const catAr = tutorialCategoryAr(theme);
  if (!cat || !catAr)
    // V3.2489: no panel:build-menu publisher exists;
    // ring/open the real food door, never the nav.
    return { id: 'open', labelAr: 'افتح الغذاء والزراعة',
      targetAr: 'الغذاء والزراعة',
      target: { kind: 'panel', id: 'category:food' },
      done: done || (liveOpenCategory === undefined
        ? practiceFlags.includes('build-opened')
        : liveOpenCategory !== null) };
  return { id: 'open', labelAr: `افتح ${catAr}`,
    targetAr: catAr,
    target: { kind: 'panel', id: `category:${cat}` },
    done: done || (liveOpenCategory === undefined
      ? practiceFlags.includes(`build-opened:${cat}`)
      : liveOpenCategory === cat) };
}
// V3.2518 Instinct live V3.2516: place text ordered
// a blue mark while the lawful mark on screen could
// be yellow (buy+build, gold spent) or none at all.
// The label carries the real kind; yellow names the
// spending, none invents no mark.
export type PlacementMarkKind = 'blue' | 'yellow' | null;
export function placementMarkLabelAr(
  kind: PlacementMarkKind): string {
  return kind === 'blue' ? 'حطه على علامة زرقاء'
    : kind === 'yellow'
      ? 'حطه على علامة صفراء: شراء وبناء'
      : 'مفيش علامة متاحة دلوقتي';
}
export function tutorialBeats(step: TutorialStep,
  buildingThemes: string[], practiceFlags: string[] = [],
  playerLevel = 1, replay = false,
  liveOpenCategory?: string | null,
  liveActiveBuildTheme?: string | null,
  markKind: PlacementMarkKind = 'blue'): TutorialBeat[] {
  // V3.2504 Instinct live V3.2497: cancelling
  // placement left «حطه على علامة زرقاء» current
  // with no marks/ring — theme-chosen latches
  // forever. Live placement theme governs choose:
  // cancelled returns to choose/open, placed never
  // regresses, undefined keeps the flag law.
  const themes = [
    ...(step.practiceTheme ? [step.practiceTheme] : []),
    ...(step.practiceThemes ?? []),
  ];
  // V3.2747: welcome walks one real press — the gold chip
  // glows, «وديني هناك» opens it, the opened flag finishes.
  if (step.id === 'welcome-treasury') {
    return [{ id: 'open', labelAr: 'اضغط ذهب الخزينة فوق',
      targetAr: 'ذهب الخزينة',
      target: { kind: 'panel', id: 'welcome-treasury' },
      done: practiceFlags.includes('treasury-opened') }];
  }
  // V3.2747: never ask for a shop with nothing sellable
  // (raw wheat/flour do not count — App passes the flag
  // from advisorHasSellableFood). A standing shop or a
  // guide replay still walks/completes normally.
  if (step.id === 'food-shop' && !replay &&
      !buildingThemes.includes('shop') &&
      !practiceFlags.includes('sellable-food')) {
    return [{ id: 'wait', labelAr: 'استنى أكل يجهز للبيع',
      targetAr: '', target: { kind: 'none' }, done: false }];
  }
  // V3.2474 owner defect: «ابنِ من هنا» glowed the
  // whole dock nav («قائمة البناء») and any card
  // («بطاقة بناء» prefix), then finished at choosing
  // before the promised blue-mark placement. Named
  // beats: food door -> well card -> place; wrong
  // category/any-card never advance a beat, choosing
  // a different building still counts as chosen
  // (freedom kept), placing finishes.
  if (step.id === 'build-menu') {
    const placed = practiceDone(step, buildingThemes, practiceFlags, replay);
    const chosen = placed ||
      (liveActiveBuildTheme === undefined
        ? practiceFlags.includes('theme-chosen:well') ||
          practiceFlags.includes('build-used')
        : liveActiveBuildTheme !== null);
    return [
      { id: 'open', labelAr: 'افتح الغذاء والزراعة',
        targetAr: 'الغذاء والزراعة',
        target: { kind: 'panel', id: 'category:food' },
        done: chosen || (liveOpenCategory === undefined
          ? practiceFlags.includes('build-opened:food')
          : liveOpenCategory === 'food') },
      { id: 'choose', labelAr: 'اختر بطاقة بئر ماء',
        targetAr: 'بطاقة بناء بئر ماء',
        target: { kind: 'card', theme: 'well' }, done: chosen },
      { id: 'place', labelAr: placementMarkLabelAr(markKind),
        targetAr: '', target: { kind: 'place',
          theme: liveActiveBuildTheme ?? 'well' },
        done: placed },
    ];
  }
  // V3.2102 owner defect: «مستوى المملكة» had no beats
  // at all — no chips, and the idle hint ordered
  // pressing the step text itself. It walks press the
  // badge (glow on the badge) -> unfold «تفاصيل
  // المستوى» (glow on its summary); badge alone is
  // the door and never finishes the step.
  if (!themes.length && step.practiceFlag === 'level-used') {
    const used = practiceFlags.includes('level-used');
    return [
      { id: 'open', labelAr: 'اضغط شارة المستوى فوق',
        targetAr: 'للمستوى التالي',
        target: { kind: 'panel', id: 'level-badge' },
        done: used || practiceFlags.includes('level-opened') },
      { id: 'use', labelAr: 'اضغط تفاصيل المستوى',
        targetAr: 'اضغط تفاصيل المستوى',
        target: { kind: 'panel', id: 'level-details' },
        done: used },
    ];
  }
  // V3.2066: a flag step walks open the door -> micro-use
  // inside the place; opening alone never finishes it.
  if (!themes.length && step.practiceFlag?.endsWith('-used')) {
    const door = step.practiceFlag.replace(/-used$/, '-opened');
    const used = practiceFlags.includes(step.practiceFlag);
    // V3.2106: the bourse door is not rendered before
    // level 2, so guide replay at level 1 ordered
    // opening a missing door and the hidden hint lied
    // («افتح قائمته» never reveals it). One honest
    // locked beat, like locked buildings (V3.2072);
    // idle hint stays calm, no fake ring.
    if (step.trigger === 'bourse' && playerLevel < 2 && !used)
      return [{ id: 'locked',
        labelAr: 'البورصة تفتح في المستوى 2',
        targetAr: '', target: { kind: 'none' }, done: false }];
    return [
      // V3.2105: door beat names its real place (or
      // route) and rings the first real press; a step
      // without a hand-written door still names its
      // target, never an unnamed «المكان المضيء».
      { id: 'open',
        labelAr: step.doorLabelAr ?? `افتح ${step.targetAr}`,
        targetAr: step.doorTargetAr ?? step.targetAr,
        target: { kind: 'panel', id: tutorialDoorId(step.id) },
        done: used || practiceFlags.includes(door) },
      // V3.2081: «ابنِ من هنا» choose beat rings a real
      // building card («بطاقة بناء …» in BuildDock) instead
      // of glowing nothing after the menu opened.
      { id: 'use', labelAr: step.useLabelAr ?? 'استعمل المكان فعلًا',
        targetAr: step.useTargetAr ?? '',
        // V3.2490: a use with no DOM control (visit camera
        // move) rings nothing fake — honest none.
        target: step.useTargetAr
          ? { kind: 'panel', id: `${step.id}:use` }
          : { kind: 'none' },
        done: used },
    ];
  }
  // V3.2079 owner defect: «شروط البناء» glowed the build list
  // while its real press is the «؟» info button beside a
  // building («معلومات عن …» in BuildDock) opening the card.
  // It walks open the menu -> press «؟», glow on the button.
  // V3.2489: panel:build-menu was published by nothing;
  // the text fallback matched the whole dock nav, the
  // ring rejected it (wide-short) and the guide clicked
  // the nav — dead. The open beat now rings/opens the
  // real food category door; any open category (info
  // buttons live in every sheet) still completes it.
  if (!themes.length && step.practiceFlag === 'building-info-opened') {
    const info = practiceFlags.includes('building-info-opened');
    return [
      { id: 'open', labelAr: 'افتح الغذاء والزراعة',
        targetAr: 'الغذاء والزراعة',
        target: { kind: 'panel', id: 'category:food' },
        done: info || (liveOpenCategory === undefined
          ? practiceFlags.includes('build-opened')
          : liveOpenCategory !== null) },
      { id: 'use', labelAr: 'اضغط ؟ جنب أي مبنى',
        targetAr: 'معلومات عن',
        target: { kind: 'panel', id: 'building-info' },
        done: info },
    ];
  }
  // V3.2080 owner defect: «سلاسل البناء» glowed the build list
  // for the whole step with no beats, while its real practice
  // is a working bread chain stocking bread. It walks the
  // first missing link (staffed standing only, in chain
  // order): open the menu, choose that link's own card (glow
  // rings the card), place it; once every link stands, one
  // beat waits for bread in the stock. Bread stocked done.
  if (!themes.length && step.practiceFlag === 'bread-stocked') {
    const stocked = practiceFlags.includes('bread-stocked');
    const chain = ['wheat_farm', 'mill', 'bakery'];
    const missing = chain.find((t) =>
      !buildingThemes.includes(t));
    // The stock button carries no aria-label (only its open
    // dialog does), so the wait beat glows nothing fake.
    if (stocked || !missing)
      return [
        { id: 'open', labelAr: 'افتح الغذاء والزراعة',
          targetAr: 'الغذاء والزراعة',
          target: { kind: 'panel', id: 'category:food' },
          done: true },
        { id: 'choose', labelAr: 'حلقات السلسلة واقفة',
          targetAr: '', target: { kind: 'none' }, done: true },
        { id: 'place', labelAr: 'استنى الخبز يوصل المخزون',
          targetAr: '', target: { kind: 'none' }, done: stocked },
      ];
    const name = STRINGS.themes[missing as
      keyof typeof STRINGS.themes]?.name ?? missing;
    const chosen = liveActiveBuildTheme === undefined
      ? practiceFlags.includes(`theme-chosen:${missing}`)
      : liveActiveBuildTheme === missing;
    return [
      tutorialOpenBeat(missing, practiceFlags, chosen,
        liveOpenCategory),
      { id: 'choose', labelAr: tutorialChooseLabelAr(missing, name),
        targetAr: `بطاقة بناء ${name}`,
        target: { kind: 'card', theme: missing }, done: chosen },
      { id: 'place', labelAr: placementMarkLabelAr(markKind),
        targetAr: '', target: { kind: 'place', theme: missing },
        done: false },
    ];
  }
  if (!themes.length) return [];
  const placed = practiceDone(step, buildingThemes, practiceFlags, replay);
  // V3.2072: beats walk only buildings open at the player's
  // level — a level-1 player was ordered «اختر بطاقة عيادة»
  // (clinic unlocks at level 2) and the glow hunted the locked
  // card. An open alternative (cemetery) is walked instead;
  // when every practice building is locked, one honest beat
  // names the opening level and glows nothing fake.
  const openThemes = themes.filter((t) =>
    (THEMES[t as keyof typeof THEMES]?.unlockLevel ?? 1) <= playerLevel);
  if (!openThemes.length && !placed) {
    const unlock = Math.min(...themes.map((t) =>
      THEMES[t as keyof typeof THEMES]?.unlockLevel ?? 1));
    return [{ id: 'locked',
      labelAr: `تمرينها يفتح في المستوى ${unlock}`,
      targetAr: '', target: { kind: 'none' }, done: false }];
  }
  const chosen = placed ||
    (liveActiveBuildTheme === undefined
      ? themes.some((t) =>
          practiceFlags.includes(`theme-chosen:${t}`))
      : liveActiveBuildTheme !== null &&
        themes.includes(liveActiveBuildTheme));
  // A theme with no card name (bridge) is never ordered raw.
  const walkTheme = openThemes.find((t) =>
    STRINGS.themes[t as keyof typeof STRINGS.themes]?.name)
    ?? openThemes[0] ?? themes[0];
  const name = STRINGS.themes[walkTheme as keyof typeof STRINGS.themes]
    ?.name ?? walkTheme;
  return [
    tutorialOpenBeat(walkTheme, practiceFlags, chosen,
      liveOpenCategory),
    { id: 'choose', labelAr: tutorialChooseLabelAr(walkTheme, name),
      targetAr: `بطاقة بناء ${name}`,
      target: { kind: 'card', theme: walkTheme }, done: chosen },
    { id: 'place', labelAr: placementMarkLabelAr(markKind),
      targetAr: '', target: { kind: 'place',
        theme: liveActiveBuildTheme !== null &&
          liveActiveBuildTheme !== undefined &&
          themes.includes(liveActiveBuildTheme)
          ? liveActiveBuildTheme : walkTheme },
      done: placed },
  ];
}
export function currentTutorialBeat(beats: TutorialBeat[]) {
  return beats.find((b) => !b.done) ?? null;
}
// V3.2488/V3.2491 Instinct live: «وديني هناك»
// opened the panel and the text advanced (step 1),
// step 2 matched, step 3 fly measured (0,0).
// Guide law (V3.2501 Instinct V3.2497 regression):
// reveal-only left «وديني هناك» pressing twice with
// the door never opening — owner law is press the
// thing and it takes me there. Guide opens the DOOR
// beat itself and progress comes from the real
// opened state; it still never chooses a card, uses
// a control, places, claims or spends.
export type TutorialGuideAction =
  'open-door' | 'scroll-only' | 'open-place' |
  'fly-place' | 'none';
export function tutorialGuideAction(
  beat: TutorialBeat | null): TutorialGuideAction {
  if (!beat || beat.target.kind === 'none') return 'none';
  if (beat.id === 'open') return 'open-door';
  if (beat.id === 'choose') return 'scroll-only';
  if (beat.id === 'use') return 'open-place';
  if (beat.id === 'place') return 'fly-place';
  return 'none';
}
/** Typed door that opens a use beat's place, so the
 *  guide can open it without pressing the use
 *  control inside. Unknown step: no door invented. */
export function tutorialDoorId(stepId: string): string {
  // V3.2490/V3.2491: shared doors carry ONE typed
  // key — visit rides world-map, offices ride palace.
  // Bank has its OWN door inside the palace panel;
  // riding palace made it two guide jumps.
  switch (stepId) {
    case 'visit-kingdoms': return 'world-map';
    case 'palace-offices': return 'palace';
    case 'level-growth': return 'level-badge';
    default: return stepId;
  }
}
export function tutorialUseDoorKey(stepId: string):
  string | null {
  const step = TUTORIAL_STEPS.find((s) => s.id === stepId);
  if (!step?.practiceFlag?.endsWith('-used')) return null;
  return `panel:${tutorialDoorId(stepId)}`;
}
/** V3.2491: route doors the guide may open BEFORE
 *  the target (never the target itself), in order.
 *  One guide press chains them: bank open reveals
 *  its door via palace; bank use opens palace then
 *  bank, player presses the section. Choose opens
 *  its category sheet, player presses the card. */
export function tutorialGuideRouteKeys(stepId: string,
  beat: TutorialBeat | null): string[] {
  if (!beat) return [];
  if (beat.id === 'choose' && beat.target.kind === 'card') {
    const cat = THEMES[beat.target.theme as
      keyof typeof THEMES]?.category;
    return cat ? [`panel:category:${cat}`] : [];
  }
  if (stepId === 'bank-wages' && beat.id === 'open')
    return ['panel:palace'];
  if (beat.id === 'use') {
    const door = tutorialUseDoorKey(stepId);
    if (!door) return [];
    return stepId === 'bank-wages'
      ? ['panel:palace', door] : [door];
  }
  return [];
}
/** V3.2491: guide fly recomputes valid marks and
 *  lands on the nearest DISTINCT mark when the
 *  camera already sits on one (measured (0,0)
 *  otherwise); sole/nearby-only marks still fly. */
export function pickTutorialFlyMark<
  T extends { pos: { x: number; z: number } }>(
  marks: T[], cam: { x: number; z: number }): T | null {
  const sorted = [...marks].sort((a, b) =>
    Math.hypot(a.pos.x - cam.x, a.pos.z - cam.z) -
    Math.hypot(b.pos.x - cam.x, b.pos.z - cam.z));
  return sorted.find((m) =>
    Math.hypot(m.pos.x - cam.x, m.pos.z - cam.z) > 1.5)
    ?? sorted[0] ?? null;
}

/** V3.2066 escalating idle hint: the advisor never stands
 *  mute while the player is stuck — gentle at 8s, the exact
 *  current beat at 20s, an explicit press order at 40s. Any
 *  real interaction resets the clock (overlay owns that). */
export function tutorialIdleHint(step: TutorialStep,
  beats: TutorialBeat[], idleMs: number):
  { level: 1 | 2 | 3; textAr: string } | null {
  if (idleMs < 8000) return null;
  const beat = currentTutorialBeat(beats);
  // V3.2072: a locked practice is never press-ordered — the
  // hint just restates its opening level, calmly.
  if (beat?.id === 'locked')
    return { level: 1, textAr: `${beat.labelAr} — كمّل أهدافك.` };
  // V3.2104 owner defect: no current beat (beatless
  // welcome, or every beat done before the step
  // showed) fell back to step.textAr, so 40s ordered
  // pressing the explanation text itself («اضغط
  // دلوقتي: دي خزنتك…»). The real finish then is the
  // فهمت button — name it, never the text.
  const what = beat?.labelAr ?? 'زر فهمت تحت';
  // V3.2078: place/use beats glow nothing (targetAr ''), so
  // «بص على المكان المضيء» pointed at a glow that does not
  // exist; name the real action instead. Placement is not a
  // press, so its 40s order never says «اضغط».
  const noGlow = !!beat && !beat.targetAr;
  if (idleMs >= 40000)
    return { level: 3, textAr: beat?.id === 'place'
      ? `يلا دلوقتي: ${what}` : `اضغط دلوقتي: ${what}` };
  if (idleMs >= 20000)
    return { level: 2, textAr: `لسه معاك: ${what}` };
  return { level: 1, textAr: noGlow
    ? `أنا معاك: ${what}` : 'بص على المكان المضيء، أنا معاك.' };
}

/** V3.1447: card header names the step's real context — a
 *  guide replay rides jitStepId (V3.1440) but is no
 *  just-in-time step, so replay wins the label. */
export function tutorialStepContextLabel(args: {
  replay: boolean; jit: boolean; index: number; total: number;
}): string {
  if (args.replay) return 'إعادة شرح';
  if (args.jit) return 'خطوة في وقتها';
  // V3.1853: name the counted steps, no bare ratio.
  return `خطوة ${args.index + 1} من ${stepsObjectCountAr(args.total)}`;
}

/** V3.2523: tutorial open-flags latch on a real
 * closed->open edge only. Level-triggered latching
 * re-registered any panel already open when a restart
 * cleared the flags, so its step returned done with
 * no beat/glow/guide. Already-open stays unlatched
 * until the player closes and reopens it. */
export function edgeOpenedFlags(
  prevOn: ReadonlySet<string>,
  now: readonly (readonly [boolean, string])[],
  opened: readonly string[],
): { fresh: string[]; on: Set<string> } {
  const on = new Set(now.filter(([isOn]) => isOn)
    .map(([, f]) => f));
  const fresh = [...on].filter((f) =>
    !prevOn.has(f) && !opened.includes(f));
  return { fresh, on };
}
