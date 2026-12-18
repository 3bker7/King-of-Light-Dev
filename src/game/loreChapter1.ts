// Chapter 1 Part 1 lore — Ahmed canon 2026-12-14.
// RULES (binding):
// 1. Any new player who registers sees this FIRST, before any game
//    UI/naming. A restored session alone never auto-starts it before
//    the player acts: entry is confirmed either by an explicit login
//    in this entry OR by pressing «دخول المملكة» while authenticated
//    (Ahmed defect 2026-12-14: that press went straight to game UI).
// 2. Each part unlocks at its player level (part 1 = level 1,
//    part 2 = level 2, monopoly = level 3). On «دخول المملكة» the
//    internal check reads the player's level and shows the FULL
//    story up to that level limit, parts in order one after another
//    in the same entry (Ahmed 2026-12-14) — never beyond the level.
//    A part missed at its exact level is still due instead of being
//    lost forever. Shown once per account on this device
//    (seen-flag). Skip always available. After the story finishes,
//    a «بدء اللعب» button appears; the game UI never shows before it.
// 3. Slides flip one by one (next/back/swipe/tap), counter + dots.
// 4. Text is UNDER the image, never inside it: title then 10-20 words,
//    big clear Arabic font, fixed text space so slides don't jump.
// 5. Majestic static animation only: slow zoom, light shimmer,
//    banner/fog drift — no heavy motion, phone-safe.
// 6. Part 2 unlocks at level 2, Chapter 3 (monopoly) at level 3 —
//    those are goals, not shown here. No level-4 canon invented.
export interface LoreSlide { id: string; title: string; text: string; scene: string; }
export const LORE_CH1P1: LoreSlide[] = [
  { id: 'scattered', title: 'الممالك المتفرقة', scene: 'kingdoms',
    text: 'كانت الأرض ممالك متفرقة متناحرة، لا عرش يجمعها ولا راية توحّد شعوبها المتعبة أبدًا.' },
  { id: 'night-kingdoms', title: 'ليل الممالك', scene: 'night',
    text: 'في كل مملكة نام الناس على خوف الغد، فمن يجرؤ أن يوقظ فجرًا جديدًا للجميع؟' },
  { id: 'rich-man', title: 'الرجل الغني', scene: 'hand',
    text: 'ظهر فؤاد، رجل غني مدّ يده للفقراء، فأطعم الجائع وكسا العاري وآوى المشردين.' },
  { id: 'houses', title: 'بيوت الفقراء', scene: 'houses',
    text: 'بنى فؤاد للفقراء بيوتًا تحفظ كرامتهم، فصار لكل أسرة سقف آمن وباب يغلق على الستر.' },
  { id: 'work', title: 'أبواب العمل', scene: 'work',
    text: 'شغّل فؤاد الناس في مصانعه ومشروعاته، ففتح أبواب العمل والرزق الحلال أمام كل يد قادرة.' },
  { id: 'first-wage', title: 'أول راتب', scene: 'wage',
    text: 'قبض العامل أجره بانتظام فاشترى خبز بيته وسدد دينه، وصار العمل طريقًا حقيقيًا للخروج من الفقر.' },
  { id: 'king-hearts', title: 'الملك في قلوبهم', scene: 'crown',
    text: 'أحبّه الناس واحترموه واعتبروه ملكًا عليهم، لأن العدل عنده كان قبل الذهب والجاه.' },
  { id: 'peoples', title: 'شعوب العالم', scene: 'peoples',
    text: 'توسّع وضمّ الشعوب من كل أنحاء العالم تحت جناحه، فاجتمعت القلوب قبل أن تجتمع الأرض.' },
  { id: 'one-banner', title: 'راية واحدة', scene: 'banner-one',
    text: 'انضمت المدن طوعًا لأن الطرق آمنة والأسواق مفتوحة، فكبرت الإمبراطورية بالثقة والعدل لا بالقهر أبدًا.' },
  { id: 'first-emperor', title: 'أول إمبراطور', scene: 'emperor',
    text: 'صار فؤاد أول إمبراطور في تاريخ العالم، وتوارثت عائلته العرش ثلاثة آلاف سنة بعده.' },
];
// Chapter 1 Part 2 — unlocks at level 2 (Gemini slides 2026-12-14,
// same canon: 18-year reign, sons tested 3 years each, people
// choose, no heir, noble revolt).
export const LORE_CH1P2: LoreSlide[] = [
  { id: 'eighteen-years', title: 'ثمانية عشر عامًا', scene: 'emperor',
    text: 'حكم سالم ثمانية عشر عامًا حاملًا إرث عائلته الممتد ثلاثة آلاف سنة، وبجانبه مستشاره يوسف.' },
  { id: 'throne-shadow', title: 'ظل العرش', scene: 'emperor',
    text: 'كلما نظر سالم إلى عرشه سأل يوسف: من يحمل هذا الإرث بعدي دون أن يكسره؟' },
  { id: 'sons-test', title: 'اختبار الأبناء', scene: 'crown',
    text: 'اختبر كل ابن من أبنائه ثلاث سنوات كاملة، ليرى من يخدم الشعب لا من يخدم نفسه.' },
  { id: 'people-choose', title: 'اختيار الشعب', scene: 'peoples',
    text: 'بقي الشعب هو صاحب الاختيار، فالشرعية عندهم تولد من الحب والاحترام لا من القهر أبدًا.' },
  { id: 'palace-whisper', title: 'همس القصر', scene: 'kingdoms',
    text: 'ثبت أن سالم مريض مصاب بالعقم ولا وريث له، فبدأ الهمس يدور في القصر والأسواق.' },
  { id: 'empty-seat', title: 'المقعد الفارغ', scene: 'kingdoms',
    text: 'لم يرزق سالم وريثًا، فبقي مقعد العرش فارغًا ومستقبل العائلة كلها على المحك.' },
  { id: 'family-duty', title: 'واجب العائلة', scene: 'houses',
    text: 'تعلّق الشعب بالعائلة الإمبراطورية لأنها أدّت واجباتها بأتمّ وجه، فحفظت البيوت وفتحت أبواب العمل.' },
  { id: 'nobles-revolt', title: 'ثورة النبلاء', scene: 'hand',
    text: 'زادت جرأة نور والنبلاء فطغوا واحتكروا وعملوا إشاعات ضد سالم، فاهتز استقرار الإمبراطورية وتهددت شرعيتها.' },
  { id: 'decision-night', title: 'ليلة القرار', scene: 'crown',
    text: 'انتظر الناس اختيارهم بقلق، لأن كل ابن وعد بشيء مختلف: عدل أو قوة أو امتيازات للنبلاء.' },
  { id: 'legacy-at-stake', title: 'إرث على المحك', scene: 'emperor',
    text: 'ثلاثة آلاف سنة تواجه أزمتها: سالم بلا وريث، ويوسف بجانبه، ونور والنبلاء يطغون ويحتكرون.' },
];
// Chapter 3 (monopoly) — unlocks at level 3 (canon: rumours spread,
// panic buying, nobles monopolize goods, king and people weaken).
export const LORE_CH3: LoreSlide[] = [
  { id: 'rumours', title: 'الإشاعات', scene: 'rumours',
    text: 'انتشرت الإشاعات في الأسواق أن السلع ستنفد، فخاف الناس على قوت يومهم وبيوت عيالهم.' },
  { id: 'trembling-market', title: 'سوق يرتجف', scene: 'rumours',
    text: 'صدّق بعض التجار الإشاعة فرفعوا الأسعار احتياطًا، فخاف المشترون وازداد الطلب وصدّقت الإشاعة نفسها بنفسها.' },
  { id: 'panic-buying', title: 'شراء الذعر', scene: 'panic',
    text: 'هرع الناس يشترون فوق حاجتهم، ففرغت الرفوف وارتفعت الأسعار وازداد خوف الفقراء يومًا بعد يوم.' },
  { id: 'nobles-hoard', title: 'خزائن النبلاء', scene: 'hoard',
    text: 'خزّن نور والنبلاء السلع في مخازنهم المغلقة، ينتظرون اشتداد الجوع ليبيعوا بأضعاف الثمن.' },
  { id: 'monopoly', title: 'الاحتكار', scene: 'monopoly',
    text: 'صار قوت الشعب في أيدي قلة محتكرين، عكس أول إمبراطور فتح البيوت وأبواب العمل للجميع.' },
  { id: 'closed-door', title: 'باب مغلق', scene: 'hoard',
    text: 'وقف الفقير أمام مخزن مليء بالسلع، لكن السعر صار أعلى من أجره كله في يوم واحد.' },
  { id: 'king-weakens', title: 'ضعف الملك', scene: 'weak-king',
    text: 'ضعف سالم أمام نور والمحتكرين، لأن من يملك الخبز في زمن الخوف يملك قرار الناس.' },
  { id: 'people-suffer', title: 'معاناة الشعب', scene: 'suffer',
    text: 'عانى الفقراء أولًا كعادتهم، فالاحتكار لا يرحم من لا يملك إلا قوت يومه.' },
  { id: 'hope-spark', title: 'شرارة الأمل', scene: 'your-turn',
    text: 'تذكّر الناس درس البداية: البيوت والعمل والعدل تصنع الولاء، والاحتكار يصنع الغضب مهما طال الزمن.' },
  { id: 'your-turn', title: 'دورك الآن', scene: 'your-turn',
    text: 'الآن يبدأ دورك: ابنِ مملكة عادلة لا يحتكر فيها أحد قوت الشعب ولا أبواب رزقه.' },
];
export const LORE_AUTO_FLIP_MS = 7_000;
/** Exact entry texts (Ahmed 2026-12-14). */
export const ENTERING_KINGDOM_TEXT = 'جاري دخول المملكة مرحبا بك ...';
export const START_PLAY_TEXT = 'بدء اللعب';
/** Brief cover while the internal level check settles after the
 *  press — the inverted button + loading logo show in the same
 *  press, so the player never sees a dead button or game UI. */
export const ENTER_LEVEL_CHECK_MS = 900;
export type LorePartId = 'ch1p1' | 'ch1p2' | 'ch3';
export const LORE_PART_LEVELS: Record<LorePartId, number> = {
  ch1p1: 1,
  ch1p2: 2,
  ch3: 3,
};
export const LORE_PART_ORDER: LorePartId[] = ['ch1p1', 'ch1p2', 'ch3'];
export const LORE_PART_SLIDES: Record<LorePartId, LoreSlide[]> = {
  ch1p1: LORE_CH1P1,
  ch1p2: LORE_CH1P2,
  ch3: LORE_CH3,
};
export const LORE_PART_TITLES: Record<LorePartId, string> = {
  ch1p1: 'الفصل الأول — الجزء الأول',
  ch1p2: 'الفصل الأول — الجزء الثاني',
  ch3: 'فصل الاحتكار',
};
/** Full story due up to the player's level limit: every unseen part
 *  whose unlock level the player has reached, in story order.
 *  Nothing beyond the level, nothing already seen. */
export function lorePartsDueUpToLevel(
  playerLevel: number,
  seenParts: ReadonlySet<LorePartId> | readonly LorePartId[],
): LorePartId[] {
  const seen = seenParts instanceof Set ? seenParts : new Set(seenParts);
  const level = Math.floor(playerLevel);
  return LORE_PART_ORDER.filter(
    (part) => !seen.has(part) && LORE_PART_LEVELS[part] <= level,
  );
}
/** FULL story up to the player's level limit, seen or not.
 *  Ahmed defect 2026-12-14: pressed «دخول المملكة» and no story
 *  appeared — the seen-flags suppressed every part he had already
 *  watched, so the press went straight to the game UI. His rule:
 *  on the enter press the internal check reads the level and shows
 *  the full story up to that limit, then «بدء اللعب». Seen-flags
 *  only govern the owed first showing after login, never this. */
export function lorePartsUpToLevel(playerLevel: number): LorePartId[] {
  const level = Math.floor(playerLevel);
  return LORE_PART_ORDER.filter((part) => LORE_PART_LEVELS[part] <= level);
}
/** Chapter boxes (Ahmed 2026-12-14): «الفصل السابق» / «الفصل
 *  التالي» small boxes opposite «تخطي». The story is a film that
 *  plays on EVERY «دخول المملكة» press up to the level limit, and
 *  chapter navigation is tied to that same limit: there is no
 *  chapter before Chapter 1 Part 1, and the next-chapter box can
 *  never take the player above their level (a locked part above
 *  the limit is not reachable by the button at all). */
export const PREV_CHAPTER_TEXT = 'الفصل السابق';
export const NEXT_CHAPTER_TEXT = 'الفصل التالي';
export const SKIP_STORY_TEXT = 'تخطي';
/** V3.916: the film replays on every enter press; when every due
 *  part was already seen the face says so, with skip always open. */
export const REPLAY_STORY_TEXT = 'إعادة القصة — تخطي متاح دائمًا';
export function loreChapterNav(
  playerLevel: number,
  current: LorePartId,
): { prev: LorePartId | null; next: LorePartId | null } {
  const unlocked = lorePartsUpToLevel(playerLevel);
  const pos = unlocked.indexOf(current);
  if (pos < 0) return { prev: null, next: null };
  return {
    prev: pos > 0 ? unlocked[pos - 1] : null,
    next: pos + 1 < unlocked.length ? unlocked[pos + 1] : null,
  };
}
/** Earliest unseen part already unlocked by the player's level. */
export function lorePartDue(
  playerLevel: number,
  seenParts: ReadonlySet<LorePartId> | readonly LorePartId[],
): LorePartId | null {
  const seen = seenParts instanceof Set ? seenParts : new Set(seenParts);
  const level = Math.floor(playerLevel);
  for (const part of LORE_PART_ORDER) {
    if (seen.has(part)) continue;
    return LORE_PART_LEVELS[part] <= level ? part : null;
  }
  return null;
}
// v2 key: the v1 flag could be set by the broken V3.209 showing
// (story auto-started from a restored session before login), so that
// exposure must not count as seen — one correct showing is owed.
// v3 for ch1p2/ch3 (Ahmed defect 2026-12-14, level 2): part 2 never
// showed on his device yet the story claimed completeness up to his
// level, so any part-2/monopoly flag from that first broken release
// must not count as seen either — a correct showing is owed.
export const loreSeenKey = (uid: string, part: LorePartId = 'ch1p1') =>
  part === 'ch1p1'
    ? `noor:lore-v2-${part}-seen:${uid}`
    : `noor:lore-v3-${part}-seen:${uid}`;
/** Next part still locked above the player's level (motivation:
 *  «ارفع مستواك علشان تعرف كامل القصة» — Ahmed 2026-12-14).
 *  Null when every written part is already unlocked. */
export function nextLockedLorePart(playerLevel: number): LorePartId | null {
  const level = Math.floor(playerLevel);
  return LORE_PART_ORDER.find((part) => LORE_PART_LEVELS[part] > level) ?? null;
}
export function loreMotivationText(playerLevel: number): string | null {
  const next = nextLockedLorePart(playerLevel);
  if (!next) return null;
  return `ارفع مستواك للمستوى ${LORE_PART_LEVELS[next]} علشان تعرف الجزء التالي من القصة`;
}
export function shouldShowLorePart(input: {
  uid: string | null;
  /** Explicit login this entry, or «دخول المملكة» pressed while
   *  authenticated. A restored session alone is NOT confirmation. */
  entryConfirmed: boolean;
  playerLevel: number;
  part: LorePartId;
  seen: boolean;
  /** Earlier parts already seen (order gate); defaults to none. */
  seenParts?: readonly LorePartId[];
}): boolean {
  if (!input.uid || !input.entryConfirmed || input.seen) return false;
  const seenParts = new Set<LorePartId>(input.seenParts ?? []);
  return lorePartDue(input.playerLevel, seenParts) === input.part;
}
export function wordCountAr(text: string): number {
  return text.trim().split(/\s+/).filter(Boolean).length;
}
