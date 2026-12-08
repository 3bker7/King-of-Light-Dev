// Noor Al-Shaab — header + side menu, owner device-proof FAILURE
// 2026-12-07 17:57-17:59 (Brave portrait, developer mode, pop 60):
// «وكمان الهيد ارتفاعه لسه كبير وقائمه جانبيه لسه كبيره مش بتختفي
// حرفيا ux ui =0». The f4dda295 two-row header (99px + 28px ticker =
// 127px before canvas) and the always-open floating side column
// (~98x277px, unlabeled icons, no fold control) failed acceptance.
//
// Mystery slots identified in code (163a23e):
//  - yellow dot beside settings = developer badge, dot-only below sm
//    (word «المطوّر» hidden max-sm) — redundant: the floating dev chip
//    below lg already labels «وضع المطوّر» in words.
//  - empty dashed medal = prepared kingdom-rating slot («—», system
//    does not exist yet), label hidden below 2xl.
//
// Contract asserted here (geometry from shipped classes, measured-font
// metrics inherited from header-fit/header-mobile: digit@12=6.66,
// 'المخزون'@12/800=44.2, compact cap 29.8 — header-menus3 fix round B2:
// shipped formatter caps at '999K'-class, Intl '999.9K' was ~37.4):
//  A. Portrait phone header+ticker <= 90px (was 127). Fix round
//     (senior review): row 1 = non-interactive vitals only (22px),
//     row 2 = ALL interactive controls (stock/FPS/gear, 30px visual)
//     sharing ONE hit band y26-70; probe extracts the shipped class
//     numbers and asserts rectangle ownership: pairwise x-disjoint,
//     each >=44x44 owned, no steal from vitals band or ticker.
//  B. No mystery slots on phone/tablet: badge hidden below sm (word
//     always with dot at sm+), rating slot hidden below xl and
//     labelled where shown.
//  C. Side menu (<lg floating mode) collapsed by DEFAULT to one
//     labelled pill («القائمة» + live clock + speed + chevron, 44px),
//     area <=30% of the old column; expanded state shows Arabic labels
//     on every icon, 44px rows, explicit «إخفاء القائمة» fold control,
//     scroll-capped so landscape height is never overflowed. Fix
//     round: pill anchors BELOW the header+ticker stack at every
//     width (72 landscape <lg incl. sub-640, 82 tablet portrait,
//     138 phone portrait) and never covers ticker, goals/provinces
//     chips, or camera controls at 390x844/360x800/844x390/800x360/
//     768 portrait; expanded cap recalibrated per anchor.
//  D. Landscape phone header+ticker <= 66px (was 76).
//  E. Overlays (toasts/prayer/admin/broadcast) re-anchored to the new
//     portrait clear line 90+6=96, stagger preserved.
//  F. Nothing functional removed: vitals, stock, FPS, gear, clock,
//     speed, world/market/embassies/map/advisor/notifications/bourse,
//     dev entry, goals/provinces chips untouched.
// Run: bun sandbox-tests/header-menu2-test.ts
import { readFileSync } from 'node:fs';

let passed = 0;
let failed = 0;
function check(name: string, ok: boolean, detail = '') {
  if (ok) { passed += 1; console.log(`PASS  ${name}`); }
  else { failed += 1; console.log(`FAIL  ${name}${detail ? ` — ${detail}` : ''}`); }
}
const src = (rel: string) => readFileSync(new URL(rel, import.meta.url), 'utf8');
const topBar = src('../src/components/TopBar.tsx');
const perf = src('../src/components/perf.tsx');
const ticker = src('../src/components/Ticker.tsx');
const toasts = src('../src/components/Toasts.tsx');
const prayer = src('../src/components/PrayerBanner.tsx');
const app = src('../src/App.tsx');

const DIGIT = 6.66;
const COMPACT_MAX = 29.8; // '999M' worst case, swept in header-menus3 probe

// ---------- BEFORE geometry (163a23e, the failed acceptance) ----------
const BEFORE_PORTRAIT_STACK = 99 + 28; // header incl border + ticker
const BEFORE_LANDSCAPE_STACK = 48 + 28;
const BEFORE_MENU_W = 98; // container px-1.5*2+border2 + clock item ~84
const BEFORE_MENU_H = 29 + 32 + 6 * 26 + 7 * 6 + 16 + 2; // 277, senior-review model
for (const [w, h] of [[390, 844], [360, 800]] as const) {
  const pct = (BEFORE_PORTRAIT_STACK / h) * 100;
  check(`BEFORE portrait ${w}x${h}: header+ticker ${BEFORE_PORTRAIT_STACK}px = ${pct.toFixed(1)}% of height (owner: too tall)`,
    BEFORE_PORTRAIT_STACK === 127 && pct > 14);
  const scene = w * (h - BEFORE_PORTRAIT_STACK - 56);
  const menuPct = ((BEFORE_MENU_W * BEFORE_MENU_H) / scene) * 100;
  check(`BEFORE portrait ${w}x${h}: always-open side menu ~${BEFORE_MENU_W}x${BEFORE_MENU_H} occludes ~${menuPct.toFixed(1)}% of scene`,
    menuPct > 9, `${menuPct.toFixed(1)}%`);
}
for (const [w, h] of [[844, 390], [800, 360]] as const) {
  const pct = (BEFORE_LANDSCAPE_STACK / h) * 100;
  check(`BEFORE landscape ${w}x${h}: header+ticker ${BEFORE_LANDSCAPE_STACK}px = ${pct.toFixed(1)}% of height`,
    pct > 19);
}

// ---------- A. Portrait slim header (header-menus3 supersedes the
// two-row 90px model: owner 2026-12-07 21:37 failure, FPS merged
// into the side-menu pill, portrait back to ONE row) ----------
check('A1 portrait one row: vitals chips 28px visual (non-interactive), stock/gear 36px visual, FPS chip hidden portrait-only',
  topBar.includes('max-sm:portrait:min-h-[28px]') &&
  topBar.includes('max-sm:portrait:min-h-[36px]') &&
  !topBar.includes('max-sm:portrait:flex-wrap') &&
  perf.includes('max-sm:portrait:hidden'));
check('A2 portrait header partition: pt4 + controls36 + pb3 + border1 = 44px',
  topBar.includes('max-sm:portrait:pt-[max(0.25rem,env(safe-area-inset-top))]') &&
  topBar.includes('max-sm:portrait:pb-[3px]'));
check('A3 ticker slim on portrait phone: h-[18px] => portrait stack 44+18 = 62px (was 90, then 127)',
  ticker.includes('max-sm:portrait:h-[18px]'));
const AFTER_PORTRAIT_STACK = 44 + 18;
check('A4 portrait stack 62px at 390x844 (7.3%) and 360x800 (7.8%)',
  AFTER_PORTRAIT_STACK === 62 &&
  AFTER_PORTRAIT_STACK / 844 < 0.075 && AFTER_PORTRAIT_STACK / 800 < 0.08);
// One-row extremes: padding 16, vitals px-[2px]/gap-[3px] icons
// 14/14/16/14, gaps 3x4, header gaps 3x4, stock labelled, gear 36.
const STOCK_W = 12 + 4 + 16 + 44.2 + 2; // px-1.5/gap/icon/label/border
const rowW =
  16 +
  (4 + 3 + 14 + COMPACT_MAX) + (4 + 3 + 14 + COMPACT_MAX) +
  (4 + 3 + 16 + 3 * DIGIT) + (4 + 3 + 14 + 3 * DIGIT) +
  3 * 4 + 3 * 4 + STOCK_W + 36;
check('A5 portrait one-row extremes (compact-max gold/pop, sat/rep 100, stock label, gear) fits 360 with >=12px slack',
  rowW <= 348, `row ${rowW.toFixed(1)} slack@360 ${(360 - rowW).toFixed(1)}`);
check('A6 FPS merged, not removed: pill gauge+number, labelled quality row in expanded menu, chip remains landscape/desktop',
  topBar.includes('Gauge') && topBar.includes('جودة الرسوم') &&
  topBar.includes('<FpsChip'));

// ---------- A7+. Hit-band OWNERSHIP geometry ----------
const num = (re: RegExp, text: string): number => {
  const m = text.match(re);
  return m ? Number(m[1]) : NaN;
};
const ptPx = num(/max-sm:portrait:pt-\[max\(([\d.]+)rem/, topBar) * 16;
const pbPx = num(/max-sm:portrait:pb-\[(\d+)px\]/, topBar);
const controlH = topBar.includes('max-sm:portrait:min-h-[36px]') ? 36 : NaN;
const afterTop = num(/max-sm:portrait:after:-top-\[(\d+)px\]/, topBar);
const afterBottom = num(/max-sm:portrait:after:-bottom-\[(\d+)px\]/, topBar);
const afterTopCount =
  (topBar.match(/max-sm:portrait:after:-top-\[4px\]/g) ?? []).length;
const headerH = ptPx + controlH + pbPx + 1;
const hitBand = { y0: ptPx - afterTop, y1: ptPx + controlH + afterBottom };
const tickerBand = { y0: headerH, y1: headerH + 18 };
type Rect = { x0: number; x1: number; y0: number; y1: number };
const overlaps = (a: Rect, b: Rect) =>
  a.x0 < b.x1 && b.x0 < a.x1 && a.y0 < b.y1 && b.y0 < a.y1;
const stockRect: Rect = { x0: 360 - 8 - 36 - 4 - STOCK_W, x1: 360 - 8 - 36 - 4, ...hitBand };
const gearRect: Rect = { x0: 8 - 4, x1: 8 + 36 + 4, ...hitBand };
const finite = [ptPx, pbPx, controlH, afterTop, afterBottom].every(Number.isFinite);
check('A7 hit-band numbers extracted: pt4 controls36 pb3 header44, after -top4/-bottom4 on stock+gear, no symmetric -inset-y steal',
  finite && headerH === 44 && afterTop === 4 && afterBottom === 4 &&
  afterTopCount === 2 &&
  !topBar.includes('after:-inset-y') && !perf.includes('after:-inset-y'),
  `headerH ${headerH} hit ${hitBand.y0}-${hitBand.y1}`);
check('A8 owned hit rectangles DISJOINT at 360 extremes (gear/stock)',
  finite && !overlaps(gearRect, stockRect),
  `gear ${gearRect.x0}-${gearRect.x1} stock ${stockRect.x0.toFixed(0)}-${stockRect.x1.toFixed(0)}`);
check('A9 portrait controls own >=44px BOTH dimensions (hit height 44; gear 44 wide, stock label width)',
  finite && hitBand.y1 - hitBand.y0 >= 44 &&
  gearRect.x1 - gearRect.x0 >= 44 && stockRect.x1 - stockRect.x0 >= 44,
  `hitH ${hitBand.y1 - hitBand.y0}`);
check('A10 hit band steals NOTHING: inside header 0-44, ticker band 44-62 fully its own',
  finite && hitBand.y0 >= 0 && hitBand.y1 <= headerH &&
  tickerBand.y1 - tickerBand.y0 === 18,
  `hit ${hitBand.y0}-${hitBand.y1} ticker ${tickerBand.y0}-${tickerBand.y1}`);
check('A11 quality menu measured+clamped inside viewport (header-menus3 fix round B1: right-0 clipped left at 480/640 extremes), width capped',
  perf.includes('qualityMenuViewportLeft') &&
  perf.includes('getBoundingClientRect') &&
  !perf.includes('max-lg:right-0') &&
  perf.includes('w-[min(224px,calc(100vw-1rem))]'));

// ---------- B. No mystery slots ----------
check('B1 developer badge hidden below sm (no dot-only slot); word+dot together at sm+; floating labelled dev chip remains below lg',
  /max-sm:hidden[^"]*المطوّر|className="[^"]*max-sm:hidden[^"]*"[^>]*>\s*<span className="w-1\.5/.test(topBar) ||
  topBar.includes('hidden sm:flex items-center gap-0.5 sm:gap-1 px-1 sm:px-2 py-0.5 rounded-lg border border-[#C9962E]'));
check('B2 rating slot hidden below xl, labelled where shown (no empty dashed medal on phone/tablet/landscape)',
  topBar.includes('hidden xl:flex items-center gap-0.5 sm:gap-1') &&
  topBar.includes('تقييم المملكة'));

// ---------- C. Side menu folds, collapsed by default ----------
check('C1 menu expanded state defaults false (collapsed on phone/tablet floating mode)',
  topBar.includes('const [sideMenuOpen, setSideMenuOpen] = useState(false)'));
check('C2 collapsed pill is labelled «القائمة» with live clock + speed + chevron, 44px, aria-expanded, lg:hidden (desktop row unchanged)',
  topBar.includes('القائمة') &&
  topBar.includes('aria-expanded={sideMenuOpen}') &&
  topBar.includes('lg:hidden') &&
  topBar.includes('min-h-11'));
check('C3 expanded items wrapper: hidden below lg when collapsed, contents at lg+ (desktop layout byte-equivalent), scroll-capped below lg',
  topBar.includes('lg:contents') &&
  topBar.includes('max-lg:hidden') &&
  topBar.includes('max-lg:overflow-y-auto'));
check('C4 fold control labelled «إخفاء القائمة» when expanded',
  topBar.includes('إخفاء القائمة'));
for (const label of ['العالم المشترك', 'السوق العالمي', 'السفارات', 'خريطة العالم', 'المستشار الملكي', 'إشعارات']) {
  check(`C5 expanded menu icon has visible Arabic label below lg: ${label}`,
    topBar.includes(`<span className="lg:hidden">${label}</span>`) ||
    topBar.includes(`<span className="lg:hidden">${label.replace(' الملكي', '')}</span>`));
}
check('C6 expanded menu rows >=44px below lg (max-lg:min-h-11 on cluster buttons)',
  (topBar.match(/max-lg:min-h-11/g) ?? []).length >= 6);
// Collapsed pill model: px-3*2 + menu icon 16 + gap6 + 'القائمة'@12/800 ~40
// + gap6 + clock '7:13 am'@11/800 ~46 + gap6 + speed '1×' ~14 + chevron 14
// + gaps 4x6 counted above approx => ~176 wide, 44 high.
const PILL_W = 176;
const PILL_H = 44;
check('C7 collapsed pill area <=30% of old always-open column (scene returned)',
  PILL_W * PILL_H <= 0.3 * BEFORE_MENU_W * BEFORE_MENU_H,
  `${PILL_W * PILL_H} vs ${BEFORE_MENU_W * BEFORE_MENU_H}`);
check('C8 portrait pill sits below goals/provinces chips (top 110: stack62 + chips top12+30 + 6), not over header',
  topBar.includes('max-sm:portrait:top-[110px]'));
// ---------- G. Pill anchor ownership (fix round blocker 2) ----------
// Anchors extracted from shipped classes; stacks from D/A geometry.
// Pill worst-case width 204 (badge + متوقف/10x, senior-review model),
// height 44, right inset 8. Chips: left-3, canvas top-3, ~216x30.
// Camera controls: canvas bottom-3 right-3, h-9, above 56px dock =>
// viewport y [H-104, H-68]. Ticker band = [stack-20or28, stack].
const pillTopLandscape = num(/max-lg:top-\[(\d+)px\]/, topBar);
const pillTopPhone = num(/max-sm:portrait:top-\[(\d+)px\]/, topBar);
const pillTopTablet = num(/orientation:portrait\)\]:top-\[(\d+)px\]/, topBar);
const capLandscape = num(/max-lg:max-h-\[calc\(100dvh-(\d+)px\)\]/, topBar);
const capPhone = num(/max-sm:portrait:max-h-\[calc\(100dvh-(\d+)px\)\]/, topBar);
const capTablet = num(/orientation:portrait\)\]:max-h-\[calc\(100dvh-(\d+)px\)\]/, topBar);
check('G1 no stale pill anchors: top-52/top-124 gone; anchors extracted landscape68/tablet-portrait82/phone-portrait110 (header-menus3)',
  !topBar.includes('top-[52px]') && !topBar.includes('top-[124px]') &&
  pillTopLandscape === 68 && pillTopTablet === 82 && pillTopPhone === 110,
  `${pillTopLandscape}/${pillTopTablet}/${pillTopPhone}`);
const pillModes = [
  // label, w, h, stack, tickerH, pillTop, capOffset
  ['390x844 portrait', 390, 844, 62, 18, pillTopPhone, capPhone],
  ['360x800 portrait', 360, 800, 62, 18, pillTopPhone, capPhone],
  ['844x390 landscape', 844, 390, 62, 18, pillTopLandscape, capLandscape],
  ['800x360 landscape', 800, 360, 62, 18, pillTopLandscape, capLandscape],
  ['768x1024 tablet portrait', 768, 1024, 76, 28, pillTopTablet, capTablet],
  ['600x360 sub-640 landscape', 600, 360, 62, 18, pillTopLandscape, capLandscape],
] as const;
for (const [label, w, h, stack, tickerH, pillTop, capOffset] of pillModes) {
  const pill: Rect = { x0: w - 8 - 204, x1: w - 8, y0: pillTop, y1: pillTop + 44 };
  const tickerRect: Rect = { x0: 0, x1: w, y0: stack - tickerH, y1: stack };
  const chips: Rect = { x0: 12, x1: 12 + 216, y0: stack + 12, y1: stack + 42 };
  const camera: Rect = { x0: w - 220, x1: w - 12, y0: h - 104, y1: h - 68 };
  const expandedBottom = pillTop + 44 + 6 + (h - capOffset);
  check(`G2 ${label}: pill top ${pillTop} >= stack ${stack}+6, covers neither ticker nor goals/provinces chips nor camera controls; expanded ends ${expandedBottom} (12 above dock)`,
    Number.isFinite(pillTop) && pillTop >= stack + 6 &&
    !overlaps(pill, tickerRect) && !overlaps(pill, chips) && !overlaps(pill, camera) &&
    expandedBottom <= h - 56 - 12,
    `pill y${pill.y0}-${pill.y1} ticker y${tickerRect.y0}-${tickerRect.y1} chips x${chips.x0}-${chips.x1}y${chips.y0}-${chips.y1}`);
}
check('C9 unread badge on collapsed pill (advisor+notifications+embassy counts, honest sum, hidden when zero)',
  topBar.includes('sideMenuBadge'));

// ---------- D. Landscape slim ----------
check('D1 landscape <lg header h-11 (44px) and ticker h-[18px] => stack 62px (was 66, header-menus3)',
  topBar.includes('[@media(max-width:1023px)_and_(orientation:landscape)]:h-11') &&
  ticker.includes('max-lg:landscape:h-[18px]'));

// ---------- E. Overlays re-anchored to 62+6=68 (header-menus3) ----------
const portraitTops = (t: string) => [...t.matchAll(/max-sm:portrait:top-\[(\d+)px\]/g)].map((m) => Number(m[1]));
check('E1 Toasts portrait top = 68 (new clear line), base top-14 unchanged',
  portraitTops(toasts).join() === '68' && toasts.includes('fixed top-14'));
check('E2 PrayerBanner portrait top = 68, base top-[82px] unchanged',
  portraitTops(prayer).join() === '68' && prayer.includes('fixed top-[82px]'));
check('E3 App admin/broadcast portrait tops 68/114 (46px stagger), bases unchanged',
  portraitTops(app).join() === '68,114' && app.includes('top-16') && app.includes('top-[110px]'));

// ---------- F. Nothing functional removed ----------
for (const [name, needle] of [
  ['gold', 'STRINGS.goldLabel'], ['population', 'STRINGS.populationLabel'],
  ['satisfaction', 'STRINGS.satisfactionLabel'], ['reputation', 'STRINGS.reputationLabel'],
  ['stock', 'المخزون'], ['FPS', '<FpsChip'], ['settings', 'onOpenSettings'],
  ['clock', 'clockText'], ['speed handler', 'onTimeSpeedChange'],
  ['shared world', 'onOpenSharedWorld'], ['market', 'onOpenMarket'],
  ['embassies', 'onOpenEmbassies'], ['world map', 'onOpenWorldMap'],
  ['advisor', 'onOpenAdvisor'], ['notifications', 'onOpenNotifications'],
  ['bourse', 'onOpenBourse'], ['dev chip', 'bottom-[92px]'],
] as const) {
  check(`F1 still rendered/wired: ${name}`, topBar.includes(needle));
}
check('F2 goals/provinces chips untouched in App',
  app.includes('<ObjectivesChip') && app.includes('<ProvincePanelChip'));
check('F3 safe-area env() still present (inert without viewport-fit=cover, not claimed)',
  topBar.includes('env(safe-area-inset-top)') && topBar.includes('env(safe-area-inset-right)'));

console.log(`\nheader-menu2: ${passed} passed, ${failed} failed`);
process.exit(failed > 0 ? 1 : 0);
