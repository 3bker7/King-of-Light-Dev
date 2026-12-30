// V3.413 owner: dynamic search over everything — type, results
// appear at once, one press opens the result's place.
import { MATERIAL_PRODUCER_THEME, THEMES } from './constants';
import { STRINGS } from './strings';
import { landDisplayNameAr } from './landName';
import type { PalaceOfficeTab, ThemeCategory, ThemeId, TradedResourceKey } from './types';
import { BRIDGE_DEFS, type Bridge, type BridgeKind } from './bridges';
import { citizensCountAr, citizensObjectCountAr } from './countNounAr';

export type SearchMenuId = 'objectives' | 'advisor' | 'bank' | 'bourse' | 'stock' | 'settings' | 'kingdom'
  | 'market' | 'embassies' | 'shared' | 'notifications' | 'provinces'
  | 'designs' | 'worldmap' | 'gold' | 'population' | 'satisfaction' | 'stars'
  | 'summary' | 'offices' | 'build'
  | 'advisor-daily' | 'advisor-mail' | 'advisor-decrees' | 'advisor-investment'
  | 'goals-daily' | 'goals-weekly' | 'goals-monthly' | 'goals-challenge' | 'goals-claim-details'
  | 'market-listings' | 'market-claims'
  | 'designs-civilization' | 'designs-building'
  | 'people-workers' | 'people-jobless' | 'people-sick' | 'people-families'
  | 'provinces-camp' | 'provinces-events'
  | 'build-food' | 'build-mines' | 'build-industry' | 'build-trade' | 'build-welfare';
export type SearchResult =
  | { kind: 'building'; themeId: ThemeId; category: ThemeCategory; labelAr: string; hintAr: string }
  | { kind: 'resource'; resource: TradedResourceKey; labelAr: string; hintAr: string }
  | { kind: 'citizen'; citizenId: number; labelAr: string; hintAr: string }
  | { kind: 'land'; cubeId: number; labelAr: string; hintAr: string }
  | { kind: 'existingBuilding'; cubeId: number; themeId: ThemeId; labelAr: string; hintAr: string }
  | { kind: 'menu'; menuId: SearchMenuId; labelAr: string; hintAr: string }
  | { kind: 'office'; officeTab: PalaceOfficeTab; labelAr: string; hintAr: string }
  | { kind: 'bridge'; bridgeKind: BridgeKind; labelAr: string; hintAr: string }
  | { kind: 'bridgeSegment'; cubeId: number; labelAr: string; hintAr: string }
  | { kind: 'goal'; goalId: string; period: 'daily' | 'weekly' | 'monthly' | 'challenge'; labelAr: string; hintAr: string };

/** V3.664: stable row identity — results are live and reorder as
 *  the kingdom ticks; an index key lets a press land on whichever
 *  result moved into that row. Key by the result's own identity. */
export function searchResultKey(r: SearchResult): string {
  switch (r.kind) {
    case 'building': return `building-${r.themeId}`;
    case 'resource': return `resource-${r.resource}`;
    case 'citizen': return `citizen-${r.citizenId}`;
    case 'land': return `land-${r.cubeId}`;
    case 'existingBuilding': return `existing-${r.cubeId}-${r.themeId}`;
    case 'menu': return `menu-${r.menuId}`;
    case 'office': return `office-${r.officeTab}`;
    case 'bridge': return `bridge-${r.bridgeKind}`;
    case 'bridgeSegment': return `bridgeSegment-${r.cubeId}`;
    case 'goal': return `goal-${r.goalId}`;
  }
}

export interface SearchContext {
  citizens?: ReadonlyArray<{ id: number; name: string; jobAr?: string }>;
  cubes?: ReadonlyArray<{ id: number; row: number; col: number; owner: string; themeId: string | null; secondThemeId?: string | null }>;
  bridges?: ReadonlyArray<Bridge>;
  /** Current goal cards actually shown (V3.2785). */
  goals?: ReadonlyArray<{ id: string; labelAr: string;
    period: 'daily' | 'weekly' | 'monthly' | 'challenge' }>;
}

export function normalizeSearchText(s: string): string {
  return s.toLowerCase()
    .replace(/[ً-ٰٟ]/g, '')
    .replace(/[إأآ]/g, 'ا').replace(/ة/g, 'ه').replace(/ى/g, 'ي')
    .replace(/ؤ/g, 'و').replace(/ئ/g, 'ي').trim();
}

// V3.896: exact face titles «المستشار — يعرف المشكلة وطريقها»/
// «البنك — طلب ومصدر وسداد»/«البورصة — سعر وصفقة ومصدر»/
// «الإعدادات — صوت ورسوم وحفظ»/«السكان — مسجل وظاهر وانتقال»
// returned nothing — full-title keys added. (Mosque displayed-vs-
// staffed capacity claim checked by execution and refuted: mosque
// needs 0 workers, so standing == staffed; regression test pins it.)
// V3.895: exact face titles «استصناع البناء من بنك الشعب»/
// «السجل المدني — مواطن وعيلة وعمل»/«الرضا والهجرة — سبب وحل»/
// «الأكل والمية — مخزون وجوع»/«سجل الأنصبة — ملكية
// التركات المشتركة» returned nothing — full-title keys added.
// V3.894: exact face titles «سجل الذهب — حركة ورصيد وسبب»/
// «النجوم — تقييم، والسمعة لوحدها»/«رضا الناس: ليه؟ وإزاي تصلحه؟»/
// «بيت حزم المظهر المستقل»/«أخبار المطوّر — تحديثات اللعبة»
// returned nothing — full-title keys added.
// V3.893: exact face names «أثر التحالف وقواعد السفارات»/
// «التقرير الشهري للمستشار»/«تجارة الممالك المجاورة»/
// «أهداف المستوى»/«الرضا والهجرة» returned nothing —
// full-name keys added. V3.892: exact face names «نشرة العالم»/«أخبار الناس اليوم»/
// «دواوين قصر الشعب»/«حزم المظهر التي أملكها»/
// «السياسة المالية للمرتبات» returned nothing — full-name
// keys added. V3.891: exact face names «رضا الناس»/«أخبار المطوّر»/
// «استصناع البناء» returned nothing — full-name keys added.
const MENUS: Array<{ menuId: SearchMenuId; labelAr: string; hintAr: string; keys: string }> = [
  { menuId: 'objectives', labelAr: 'أهداف اليوم', hintAr: 'قائمة', keys: 'اهداف مهام جوائز objectives goals أهداف المستوى' },
  { menuId: 'advisor', labelAr: 'المستشار', hintAr: 'قائمة', keys: 'مستشار ملكي نصيحة advisor المستشار الملكي أخبار الناس اليوم التقرير الشهري للمستشار المستشار — يعرف المشكلة وطريقها' },
  { menuId: 'bank', labelAr: 'البنك', hintAr: 'قائمة', keys: 'فلوس بنك قرض تمويل رواتب مرتبات أجور ضرائب ضريبة bank loan قصر الشعب وبنك الشعب استصناع البناء استصناع البناء من بنك الشعب البنك — طلب ومصدر وسداد' },
  // V3.884: «بورصة العالم» is the world-bourse face name —
  // searching it returned nothing.
  { menuId: 'bourse', labelAr: 'البورصة', hintAr: 'قائمة', keys: 'بورصة اسعار بيع شراء bourse market بورصة العالم نشرة العالم تجارة الممالك المجاورة البورصة — سعر وصفقة ومصدر' },
  { menuId: 'stock', labelAr: 'المخزون', hintAr: 'قائمة', keys: 'مخزون موارد مخزن stock warehouse' },
  { menuId: 'settings', labelAr: 'الإعدادات', hintAr: 'قائمة', keys: 'اعدادات ضبط صوت settings الإعدادات — صوت ورسوم وحفظ' },
  { menuId: 'kingdom', labelAr: 'المملكة والقصر', hintAr: 'قائمة', keys: 'مملكة قصر سكان kingdom palace قصر الحاكم السياسة المالية للمرتبات' },
  // V3.879: whole panels on the player's face were invisible to
  // search (market/embassies/shared/notifications/provinces/
  // diamond shop/world map + the four HUD detail homes) — labels
  // match each panel's own title/button.
  // V3.884: «السوق العالمي» is the panel's own title and the
  // TopBar button title — searching it returned nothing.
  { menuId: 'market', labelAr: 'سوق اللاعبين', hintAr: 'قائمة', keys: 'سوق لاعبين بيع شراء عروض market players السوق العالمي' },
  { menuId: 'embassies', labelAr: 'السفارات الثنائية', hintAr: 'قائمة', keys: 'سفارات تحالفات حلفاء embassies alliance أثر التحالف وقواعد السفارات أثر السفارة الثنائية وقواعدها' },
  { menuId: 'shared', labelAr: 'العالم المشترك', hintAr: 'قائمة', keys: 'عالم مشترك حساب تسجيل جيران shared world' },
  { menuId: 'notifications', labelAr: 'إشعارات', hintAr: 'قائمة', keys: 'اشعارات تنبيهات اخبار مطور notifications أخبار المطور أخبار المطوّر — تحديثات اللعبة' },
  { menuId: 'provinces', labelAr: 'الولايات والقرى', hintAr: 'قائمة', keys: 'ولايات قرى مخيم وصول provinces villages' },
  { menuId: 'designs', labelAr: 'صندوق الماس', hintAr: 'قائمة', keys: 'متجر الماس ماس حزم مظهر تصاميم فرعوني diamonds designs حزم المظهر التي أملكها بيت حزم المظهر المستقل' },
  { menuId: 'worldmap', labelAr: 'خريطة العالم', hintAr: 'قائمة', keys: 'خريطة عالم جيران زيارة map world' },
  { menuId: 'gold', labelAr: 'سجل ذهب الخزينة', hintAr: 'قائمة', keys: 'دهب ذهب دفتر خزينة وارد صادر ledger gold سجل الذهب سجل الذهب — حركة ورصيد وسبب سجل ذهب الخزينة — حركة ورصيد وسبب' },
  { menuId: 'population', labelAr: 'لوحة السكان', hintAr: 'قائمة', keys: 'سكان بيت الشعب اسر عمال population people السجل المدني — مواطن وعيلة وعمل السكان — مسجل وظاهر وانتقال' },
  { menuId: 'satisfaction', labelAr: 'الرضا', hintAr: 'قائمة', keys: 'رضا سعادة اصلاح satisfaction رضا الناس الرضا والهجرة رضا الناس: ليه؟ وإزاي تصلحه؟ الرضا والهجرة — سبب وحل الرضا والهجرة — سبب وطريق الأكل والمية — مخزون وجوع' },
  { menuId: 'stars', labelAr: 'النجوم', hintAr: 'قائمة', keys: 'نجوم سمعة ثقة نفوذ stars reputation النجوم — تقييم، والسمعة لوحدها حساب وثقة ونفوذ' },
  // V3.880: exact face names search still could not find — advisor
  // briefing tab, palace offices title, build list title. Labels
  // match each home's own title; press opens that home.
  { menuId: 'summary', labelAr: 'موجز المملكة', hintAr: 'قائمة', keys: 'موجز مملكة ملخص summary briefing' },
  { menuId: 'offices', labelAr: 'دواوين المملكة', hintAr: 'قائمة', keys: 'دواوين مملكة مكاتب قصر offices دواوين قصر الشعب' },
  { menuId: 'build', labelAr: 'قائمة البناء', hintAr: 'قائمة', keys: 'بناء قائمة مباني build buildings' },
  // V3.881: the five build sections by their exact face names —
  // searching one only matched its buildings, never the section.
  { menuId: 'build-food', labelAr: 'الغذاء والزراعة', hintAr: 'قسم بناء', keys: 'غذاء زراعة قمح خبز food agriculture' },
  { menuId: 'build-mines', labelAr: 'المناجم والموارد', hintAr: 'قسم بناء', keys: 'مناجم موارد حديد ذهب mines resources' },
  { menuId: 'build-industry', labelAr: 'البناء والصناعة', hintAr: 'قسم بناء', keys: 'صناعة ورشة مصنع industry workshops' },
  { menuId: 'build-trade', labelAr: 'الاستثمار والتجارة', hintAr: 'قسم بناء', keys: 'استثمار تجارة محل سوق trade investment' },
  { menuId: 'build-welfare', labelAr: 'الرفاهية والمجتمع', hintAr: 'قسم بناء', keys: 'رفاهية رعاية مجتمع مسجد مدرسة عيادة welfare society' },
  // V3.882: the three remaining advisor tabs by their exact face
  // names — only the briefing tab was indexed (V3.880), so the
  // daily report, mail and decision register returned nothing.
  { menuId: 'advisor-daily', labelAr: 'تقرير اليوم', hintAr: 'المستشار الملكي', keys: 'تقرير يوم امس خزينة اجور daily report' },
  { menuId: 'advisor-mail', labelAr: 'البريد والبرقيات', hintAr: 'المستشار الملكي', keys: 'بريد برقيات دواوين تحليل mail telegrams' },
  { menuId: 'advisor-decrees', labelAr: 'سجل القرارات', hintAr: 'المستشار الملكي', keys: 'قرارات ملكية متوقع فعلي decrees decisions' },
  // V3.888: the briefing's investment-requests section by its
  // exact face name — tabs were indexed (V3.882) but the section
  // the alert solution names returned nothing.
  { menuId: 'advisor-investment', labelAr: 'طلبات استثمار المواطنين', hintAr: 'المستشار الملكي — يفتح القسم', keys: 'طلبات الاستثمار طلبات استثمار مواطنين مشروع محل قبول رفض investment requests' },
  // V3.883: the four goals tabs by their exact face names — only
  // the whole «أهداف اليوم» panel was indexed, so the daily/
  // weekly/monthly/challenge tabs returned nothing.
  { menuId: 'goals-daily', labelAr: 'يومية', hintAr: 'أهداف اليوم — يفتح التبويب', keys: 'اهداف يومية مهام جوائز daily goals' },
  { menuId: 'goals-weekly', labelAr: 'أسبوعية', hintAr: 'أهداف اليوم — يفتح التبويب', keys: 'اهداف اسبوعية هدف الاسبوع weekly goals' },
  { menuId: 'goals-monthly', labelAr: 'شهرية', hintAr: 'أهداف اليوم — يفتح التبويب', keys: 'اهداف شهرية اهداف الشهر monthly goals' },
  { menuId: 'goals-challenge', labelAr: 'تحدي', hintAr: 'أهداف اليوم — يفتح التبويب', keys: 'تحدي تحديات هدف شخصي challenge' },
  // V3.931 Instinct: «تفاصيل الاستلام» section in goals returned
  // nothing in search.
  { menuId: 'goals-claim-details', labelAr: 'استلم كل الجاهز في كل الأهداف', hintAr: 'أهداف اليوم — يفتح القسم', keys: 'تفاصيل الاستلام استلام جائزة جوائز claim details' },
  // V3.886: the player-market tabs by their exact face names —
  // only the whole panel was indexed, so «عروضي» and
  // «مستحقاتي» returned nothing.
  { menuId: 'market-listings', labelAr: 'عروضي', hintAr: 'السوق العالمي — يفتح التبويب', keys: 'عروضي عروض سوق بيع listings offers' },
  { menuId: 'market-claims', labelAr: 'مستحقاتي', hintAr: 'السوق العالمي — يفتح التبويب', keys: 'مستحقاتي مستحقات فضة سوق تحصيل claims silver' },
  // V3.887: the diamond-store showcase axes by their exact face
  // names — only the whole panel was indexed, so «حسب الحضارة»
  // and «حسب المبنى» returned nothing.
  // V3.2439: hint says «يفتح المحور» but keys lacked «محور» and
  // matching is labelAr+keys only — «محور/محاور» returned zero.
  { menuId: 'designs-civilization', labelAr: 'حسب الحضارة', hintAr: 'صندوق الماس — يفتح المحور', keys: 'حضارة حزم مظهر تصاميم فرعوني يفتح المحور المحاور civilization packages' },
  { menuId: 'designs-building', labelAr: 'حسب المبنى', hintAr: 'صندوق الماس — يفتح المحور', keys: 'مبنى تصاميم مظهر حزم يفتح المحور المحاور building designs' },
  // V3.889: the People's House registry filters by their exact
  // face names — «المرضى»/«بلا عمل» returned nothing and
  // «العمال»/«الأسر» only matched the whole panel.
  { menuId: 'people-workers', labelAr: 'العمال', hintAr: 'لوحة السكان — يفتح الفلتر', keys: 'عمال يعملون شغل وظائف workers employed' },
  { menuId: 'people-jobless', labelAr: 'بلا عمل', hintAr: 'لوحة السكان — يفتح الفلتر', keys: 'بلا عمل عاطل بطالة وظيفة jobless unemployed' },
  { menuId: 'people-sick', labelAr: 'المرضى', hintAr: 'لوحة السكان — يفتح الفلتر', keys: 'مرضى مريض مرض عيادة علاج sick ill' },
  { menuId: 'people-families', labelAr: 'الأسر', hintAr: 'لوحة السكان — يفتح الفلتر', keys: 'عيال اطفال اسر عائلات عيلة بيت families households' },
  // V3.890: province panel sections by exact face names — both
  // returned nothing, though the whole panel was indexed.
  { menuId: 'provinces-camp', labelAr: 'مخيم الوصول', hintAr: 'الولايات والقرى — يفتح القسم', keys: 'مخيم وصول قادم في الطريق وافدين arrivals camp' },
  { menuId: 'provinces-events', labelAr: 'أحداث الولايات', hintAr: 'الولايات والقرى — يفتح القسم', keys: 'احداث ولايات قرية انضمت انفصلت province events' },
];

// V3.877 Instinct: search could not find «الإسكان» — palace
// offices were never indexed, so all nine tabs were invisible to
// the search that must lead straight to the place. Labels match
// the offices overlay tabs exactly.
const OFFICES: Array<{ officeTab: PalaceOfficeTab; labelAr: string; keys: string }> = [
  { officeTab: 'labor', labelAr: 'مكتب العمل', keys: 'عمل وظائف عاطل توظيف labor jobs' },
  { officeTab: 'housing', labelAr: 'مكتب الإسكان', keys: 'اسكان سكن بيوت فندق housing' },
  { officeTab: 'marriage', labelAr: 'مكتب الزواج', keys: 'زواج عزاب marriage' },
  { officeTab: 'police', labelAr: 'الشرطة', keys: 'سرقه سرقة حرامي شرطة أمن سجل مدني police security' },
  { officeTab: 'travel', labelAr: 'مكتب السفر', keys: 'سفر تأشيرة حدود travel visa' },
  { officeTab: 'citizens', labelAr: 'سجل المواطنين', keys: 'مواطنين سكان سجل citizens registry' },
  { officeTab: 'eternal', labelAr: 'السجل الأبدي', keys: 'وفيات مقبرة ميراث eternal cemetery' },
  { officeTab: 'shares', labelAr: 'سجل الأنصبة', keys: 'انصبة تركة ورثة shares inheritance سجل الأنصبة — ملكية التركات المشتركة' },
  { officeTab: 'possessions', labelAr: 'ممتلكاتي', keys: 'ممتلكات اراضي مشاريع possessions' },
];

// V3.2778: everyday synonyms for owner systems — searching
// فانوس/مستشفى/جامع/طعام returned zero though the places
// exist. Aliases only widen the haystack; the press opens
// the same build card / existing place as the exact name.
const THEME_SEARCH_ALIASES: Record<string, string> = {
  lamp_post: 'فانوس إضاءة إنارة نور ليلي',
  mosque: 'جامع صلاة مصلى',
  farm: 'طعام أكل غذاء خضار خضروات',
  wheat_farm: 'طعام أكل غذاء خضار خضروات',
  bakery: 'طعام أكل غذاء خبز عيش',
  shop: 'طعام أكل غذاء',
  // V3.2791 round 2: تعليم/صحة/ترفيه/دفن returned zero.
  school: 'تعليم دراسة أطفال معلم',
  clinic: 'صحة مستشفى طبيب دكتور علاج مرضى',
  theater: 'ترفيه مسرحية عرض',
  cafe: 'ترفيه قهوة شاي',
  restaurant: 'ترفيه أكل مطعم طعام',
  cemetery: 'دفن موتى قبور وفاة',
  well: 'ميه مية عطش شرب',
  clothing_shop: 'هدوم لبس ملابس',
  clothing_factory: 'هدوم لبس ملابس',
  pasture: 'لحمه لحمة لحم مواشي',
  jeweler: 'جواهر دهب ذهب',
  gem_mine: 'جواهر',
  forest: 'حطب شجر',
  gold_mine: 'دهب',
  // V3.2811 Egyptian dialect: عيش/ميه/هدوم/خضار returned zero.
};

export function searchEverything(query: string, limit = 12, ctx?: SearchContext): SearchResult[] {
  const q = normalizeSearchText(query);
  if (!q) return [];
  const scored: Array<{ r: SearchResult; score: number; priority: number }> = [];
  // V3.2815: a repeated context row (same cube / bridge segment
  // passed twice) showed the same place twice with one identity
  // key. First record of each identity wins, as citizens/goals.
  const seenKeys = new Set<string>();
  const add = (r: SearchResult, hay: string, priority = 1) => {
    const key = searchResultKey(r);
    if (seenKeys.has(key)) return;
    const h = normalizeSearchText(hay);
    const i = h.indexOf(q);
    if (i >= 0) { seenKeys.add(key); scored.push({ r, score: i === 0 ? 0 : 1, priority }); }
  };
  for (const [id, def] of Object.entries(THEMES)) {
    // V3.452: crown landmarks (palace, diamond shop, signal tower)
    // have category null — crown-placed at genesis, never buildable.
    // Offering them as buildings showed a blank hint and armed their
    // build tool; the palace stays reachable via the kingdom menu.
    if (def.category === null) continue;
    const themeId = id as ThemeId;
    const name = STRINGS.themes[themeId]?.name ?? id;
    add({ kind: 'building', themeId, category: def.category, labelAr: name, hintAr: STRINGS.categories[def.category] },
      `${name} ${id.replace(/_/g, ' ')} ${STRINGS.categories[def.category]} ${THEME_SEARCH_ALIASES[id] ?? ''}`);
  }
  for (const [id, name] of Object.entries(STRINGS.resources)) {
    // V3.1041 Instinct: unified «يفتح منتجه» promised a producer
    // for resources that have none (fish) and hid that the press
    // arms building the source. Hint by producer existence.
    const hintAr = MATERIAL_PRODUCER_THEME[id as TradedResourceKey]
      ? 'مورد — يفتح بناء مصدره' : 'مورد — يفتح المخزون';
    add({ kind: 'resource', resource: id as TradedResourceKey, labelAr: name, hintAr },
      `${name} ${id.replace(/_/g, ' ')}`);
  }
  // V3.427 Instinct: search named «كل شيء» but found no citizens or
  // lands. Citizens by name; lands by «أرض» or row/col numbers.
  // V3.1068 Instinct/ChatGPT: two «سامي المغربي» rows — identity
  // guard found (a) a repeated citizenId produced two rows with
  // the same key, (b) same-name citizens were byte-identical
  // rows the player could not tell apart. Dedupe by id (first
  // record wins); a shared name declares each row's place among
  // the same-name citizens. Each row opens only his own file.
  const citizensById = new Map<number, { id: number; name: string; jobAr?: string }>();
  for (const c of ctx?.citizens ?? []) {
    if (!citizensById.has(c.id)) citizensById.set(c.id, c);
  }
  const nameCounts = new Map<string, number>();
  for (const c of citizensById.values()) {
    const key = normalizeSearchText(c.name);
    nameCounts.set(key, (nameCounts.get(key) ?? 0) + 1);
  }
  const nameSeen = new Map<string, number>();
  for (const c of citizensById.values()) {
    const key = normalizeSearchText(c.name);
    const total = nameCounts.get(key) ?? 1;
    const place = (nameSeen.get(key) ?? 0) + 1;
    nameSeen.set(key, place);
    const base = c.jobAr ? `مواطن — ${c.jobAr}` : 'مواطن — يفتح ملفه';
    const hintAr = total > 1 ? `${base} (${citizensCountAr(place)} من ${citizensObjectCountAr(total)} بنفس الاسم)` : base;
    add({ kind: 'citizen', citizenId: c.id, labelAr: c.name, hintAr },
      `${c.name} مواطن ${c.jobAr ?? ''}`);
  }
  for (const cube of ctx?.cubes ?? []) {
    if (cube.owner !== 'player') continue;
    // V3.995 Instinct: searching «مخبز» armed build mode instead
    // of leading to the existing bakery. Existing buildings (both
    // slots) come first; press flies to the place and opens it.
    // V3.1041 Instinct: same theme in both slots returned the
    // same building twice; dedupe by cube+theme identity.
    for (const themeId of new Set([cube.themeId, cube.secondThemeId])) {
      if (!themeId || !(themeId in THEMES)) continue;
      const name = STRINGS.themes[themeId as ThemeId]?.name ?? themeId;
      const label = `${name} موجود`; // owner 12:16: no land+number on the face
      add({ kind: 'existingBuilding', cubeId: cube.id, themeId: themeId as ThemeId,
        labelAr: label, hintAr: 'مبنى موجود — يوديك لمكانه' },
        `${label} ${name} موجود مبنى ${themeId.replace(/_/g, ' ')} ${THEME_SEARCH_ALIASES[themeId] ?? ''}`, 0);
    }
    const label = landDisplayNameAr({ themeId: cube.themeId as ThemeId | null, secondThemeId: (cube.secondThemeId ?? null) as ThemeId | null, owner: cube.owner as never, naturalFeature: null }); // owner 12:16: real land name
    // V3.587: both slots — a second-slot building/sea/forest is
    // not empty land (the land panel reads both since V3.586).
    add({ kind: 'land', cubeId: cube.id, labelAr: label, hintAr: (cube.themeId || cube.secondThemeId) ? 'أرضك — عليها مبنى' : 'أرضك الفاضية' },
      `${label} ارض ${cube.row + 1} ${cube.col + 1}`);
  }
  // V3.440 Instinct live V3.438: search found no «كوبري/جسر» at
  // all — bridges are not building themes, so they were invisible
  // to search and an existing bridge could not be reached to
  // demolish it. Existing segments first (press opens the land
  // panel with «اهدم الكوبري»), then the two build options
  // (press arms the bridge tool).
  for (const b of ctx?.bridges ?? []) {
    const cube = (ctx?.cubes ?? []).find((c) => c.row === b.row && c.col === b.col);
    if (!cube) continue;
    const def = BRIDGE_DEFS[b.kind];
    const label = `${def.nameAr} (صف ${b.row + 1}، عمود ${b.col + 1})`;
    add({ kind: 'bridgeSegment', cubeId: cube.id, labelAr: label, hintAr: 'كوبري مبني — يفتح لوحته والهدم' },
      `${label} كوبري كبري جسر bridge ${b.kind} ${b.row + 1} ${b.col + 1}`, 0);
  }
  for (const def of Object.values(BRIDGE_DEFS)) {
    add({ kind: 'bridge', bridgeKind: def.kind, labelAr: def.nameAr, hintAr: `ابنِه — ${def.cost} ذهب` },
      `${def.nameAr} كوبري كبري جسر bridge ${def.kind}`);
  }
  // V3.2785 Instinct: exact goal face name «دخول المملكة
  // اليوم» returned zero — tabs were indexed, cards were
  // not. Only cards actually shown are passed in, so an
  // unselected daily goal is never promised; press opens
  // that goal's period tab through the existing door.
  const GOAL_PERIOD_AR = {
    daily: 'هدف يومي — يفتح تبويبه',
    weekly: 'هدف أسبوعي — يفتح تبويبه',
    monthly: 'هدف شهري — يفتح تبويبه',
    challenge: 'هدف تحدي — يفتح تبويبه',
  } as const;
  const seenGoals = new Set<string>();
  for (const g of ctx?.goals ?? []) {
    if (seenGoals.has(g.id)) continue;
    seenGoals.add(g.id);
    add({ kind: 'goal', goalId: g.id, period: g.period,
      labelAr: g.labelAr, hintAr: GOAL_PERIOD_AR[g.period] },
      `${g.labelAr} هدف اهداف جوائز`, 0);
  }
  for (const m of MENUS) add({ kind: 'menu', menuId: m.menuId, labelAr: m.labelAr, hintAr: m.hintAr }, `${m.labelAr} ${m.keys}`);
  for (const o of OFFICES) add({ kind: 'office', officeTab: o.officeTab, labelAr: o.labelAr, hintAr: 'دواوين المملكة — يفتح المكتب' }, `${o.labelAr} ${o.keys}`, 0);
  return scored.sort((a, b) => a.priority - b.priority || a.score - b.score || a.r.labelAr.localeCompare(b.r.labelAr, 'ar'))
    .slice(0, limit).map((x) => x.r);
}
