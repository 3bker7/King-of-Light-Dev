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
// 'المخزون'@12/800=44.2, compact cap 32):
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
const COMPACT_MAX = 32;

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

// ---------- A. Portrait slim header ----------
check('A1 portrait rows: vitals chips 22px visual (non-interactive), controls 30px visual (stock min-h, FPS h, gear h), no min-h-10',
  topBar.includes('max-sm:portrait:min-h-[22px]') &&
  topBar.includes('max-sm:portrait:min-h-[30px]') &&
  !topBar.includes('max-sm:portrait:min-h-10') &&
  perf.includes('max-sm:portrait:h-[30px]'));
check('A2 portrait header partition: pt4 + vitals22 + gap4 + break0 + gap4 + controls30 + pb5 + border1 = 70px',
  topBar.includes('max-sm:portrait:pt-[max(0.25rem,env(safe-area-inset-top))]') &&
  topBar.includes('max-sm:portrait:gap-y-1') &&
  topBar.includes('max-sm:portrait:basis-full') &&
  topBar.includes('max-sm:portrait:pb-[5px]'));
check('A3 ticker slim on portrait phone: h-5 (20px) => portrait stack 70+20 = 90px (was 127, -37px)',
  ticker.includes('max-sm:portrait:h-5'));
const AFTER_PORTRAIT_STACK = 70 + 20;
check('A4 portrait stack <=90px at 390x844 (10.7%) and 360x800 (11.3%)',
  AFTER_PORTRAIT_STACK <= 90 &&
  AFTER_PORTRAIT_STACK / 844 < 0.11 && AFTER_PORTRAIT_STACK / 800 < 0.12);
// Row 1 extremes: header px 16, vitals px-1.5/gap-1 icons 14/14/16/14,
// gaps 3x6, header gap 6, gear 36 visual. No badge, no rating.
const row1 =
  16 +
  (12 + 4 + 14 + COMPACT_MAX) + (12 + 4 + 14 + COMPACT_MAX) +
  (12 + 4 + 16 + 3 * DIGIT) + (12 + 4 + 14 + 3 * DIGIT) +
  3 * 6;
check('A5 portrait row1 extremes (vitals only, compact-max gold/pop, sat/rep 100; gear moved to row2) fits 360 with >=40px slack',
  row1 <= 320, `row1 ${row1.toFixed(1)} slack@360 ${(360 - row1).toFixed(1)}`);
// Row 2: stock labelled + FPS at RTL start, gear at physical left.
const STOCK_W = 24 + 6 + 16 + 44.2 + 2; // px-3/gap/icon/label/border = 92.2
const FPS_W = 20 + 4 + 14 + 3 * DIGIT + 2; // px-2.5/gap/gauge/120/border = 60
const row2 = 16 + STOCK_W + 6 + FPS_W + 6 + 36;
check('A6 portrait row2 (stock labelled + FPS 120 + gear 36) fits 360, no rating slot',
  row2 <= 360 - 40, `row2 content ${row2.toFixed(1)}`);

// ---------- A7+. Hit-band OWNERSHIP geometry (fix round blocker 1) ----------
// Numbers are EXTRACTED from the shipped classes, then rectangles are
// modelled and asserted pairwise — class presence alone proves nothing
// (the first cut passed class checks while gear stole 11px of FPS).
const num = (re: RegExp, text: string): number => {
  const m = text.match(re);
  return m ? Number(m[1]) : NaN;
};
const ptPx = num(/max-sm:portrait:pt-\[max\(([\d.]+)rem/, topBar) * 16;
const pbPx = num(/max-sm:portrait:pb-\[(\d+)px\]/, topBar);
const gapYPx = topBar.includes('max-sm:portrait:gap-y-1') ? 4 : NaN;
const vitalsH = num(/max-sm:portrait:min-h-\[(\d+)px\]/, topBar); // chipCls, first hit
const controlH = 30; // asserted as shipped classes in A1 (stock min-h/FPS h/gear h)
const afterTop = num(/max-sm:portrait:after:-top-\[(\d+)px\]/, topBar);
const afterBottom = num(/max-sm:portrait:after:-bottom-\[(\d+)px\]/, topBar);
const afterTopCount =
  (topBar.match(/max-sm:portrait:after:-top-\[8px\]/g) ?? []).length +
  (perf.match(/max-sm:portrait:after:-top-\[8px\]/g) ?? []).length;
const afterBottomCount =
  (topBar.match(/max-sm:portrait:after:-bottom-\[6px\]/g) ?? []).length +
  (perf.match(/max-sm:portrait:after:-bottom-\[6px\]/g) ?? []).length;
const headerH = ptPx + vitalsH + gapYPx + 0 + gapYPx + controlH + pbPx + 1;
const vitalsBand = { y0: ptPx, y1: ptPx + vitalsH };
const row2Y0 = ptPx + vitalsH + gapYPx + gapYPx;
const hitBand = { y0: row2Y0 - afterTop, y1: row2Y0 + controlH + afterBottom };
const tickerBand = { y0: headerH, y1: headerH + 20 };
type Rect = { x0: number; x1: number; y0: number; y1: number };
const overlaps = (a: Rect, b: Rect) =>
  a.x0 < b.x1 && b.x0 < a.x1 && a.y0 < b.y1 && b.y0 < a.y1;
// x-rectangles at 360px extremes: padding 8, stock right, FPS left of
// stock (gap 6), gear visual 36 at left with -inset-x-1 => hit 44.
const stockRect: Rect = { x0: 360 - 8 - STOCK_W, x1: 352, ...hitBand };
const fpsRect: Rect = { x0: stockRect.x0 - 6 - FPS_W, x1: stockRect.x0 - 6, ...hitBand };
const gearRect: Rect = { x0: 8 - 4, x1: 8 + 36 + 4, ...hitBand };
const finite = [ptPx, pbPx, gapYPx, vitalsH, afterTop, afterBottom].every(Number.isFinite);
check('A7 hit-band numbers extracted from shipped classes: pt4 vitals22 gap4 controls30 pb5, after -top8/-bottom6 on all 3 controls, no symmetric -inset-y steal left',
  finite && headerH === 70 && afterTop === 8 && afterBottom === 6 &&
  afterTopCount === 3 && afterBottomCount === 3 &&
  !topBar.includes('after:-inset-y') && !perf.includes('after:-inset-y'),
  `headerH ${headerH} hit ${hitBand.y0}-${hitBand.y1}`);
check('A8 owned hit rectangles pairwise DISJOINT at 360 extremes (gear/FPS/stock x-bands never overlap)',
  finite && !overlaps(gearRect, fpsRect) && !overlaps(fpsRect, stockRect) && !overlaps(gearRect, stockRect),
  `gear ${gearRect.x0}-${gearRect.x1} fps ${fpsRect.x0.toFixed(0)}-${fpsRect.x1.toFixed(0)} stock ${stockRect.x0.toFixed(0)}-${stockRect.x1}`);
check('A9 every portrait control owns >=44px BOTH dimensions (hit height 44; widths gear44/FPS>=44 min-w-11/stock label)',
  finite && hitBand.y1 - hitBand.y0 >= 44 &&
  gearRect.x1 - gearRect.x0 >= 44 && fpsRect.x1 - fpsRect.x0 >= 44 &&
  stockRect.x1 - stockRect.x0 >= 44 &&
  perf.includes('max-sm:portrait:min-w-11') &&
  topBar.includes('max-sm:portrait:min-w-11'),
  `hitH ${hitBand.y1 - hitBand.y0}`);
check('A10 hit band steals NOTHING: top touches vitals band bottom (26), bottom touches ticker top (70); ticker band 70-90 fully its own',
  finite && hitBand.y0 >= vitalsBand.y1 && hitBand.y1 <= tickerBand.y0 &&
  tickerBand.y1 - tickerBand.y0 === 20,
  `vitals ${vitalsBand.y0}-${vitalsBand.y1} hit ${hitBand.y0}-${hitBand.y1} ticker ${tickerBand.y0}-${tickerBand.y1}`);
check('A11 gear is in row 2 at physical left (order-4 + ms-auto), actions cluster order-3 at RTL start; FPS dropdown (148px from chip left) stays inside 360',
  topBar.includes('max-sm:portrait:order-4') &&
  topBar.includes('max-sm:portrait:ms-auto') &&
  topBar.includes('max-sm:portrait:order-3') &&
  fpsRect.x0 + 148 <= 360,
  `fps dropdown right ${(fpsRect.x0 + 148).toFixed(0)}`);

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
check('C8 portrait pill sits below goals/provinces chips (top >=138: stack90 + chips top12+30 + 6), not over header',
  topBar.includes('max-sm:portrait:top-[138px]'));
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
check('G1 no stale pill anchors: top-52/top-124 gone; anchors extracted landscape72/tablet-portrait82/phone-portrait138',
  !topBar.includes('top-[52px]') && !topBar.includes('top-[124px]') &&
  pillTopLandscape === 72 && pillTopTablet === 82 && pillTopPhone === 138,
  `${pillTopLandscape}/${pillTopTablet}/${pillTopPhone}`);
const pillModes = [
  // label, w, h, stack, tickerH, pillTop, capOffset
  ['390x844 portrait', 390, 844, 90, 20, pillTopPhone, capPhone],
  ['360x800 portrait', 360, 800, 90, 20, pillTopPhone, capPhone],
  ['844x390 landscape', 844, 390, 66, 22, pillTopLandscape, capLandscape],
  ['800x360 landscape', 800, 360, 66, 22, pillTopLandscape, capLandscape],
  ['768x1024 tablet portrait', 768, 1024, 76, 28, pillTopTablet, capTablet],
  ['600x360 sub-640 landscape', 600, 360, 66, 22, pillTopLandscape, capLandscape],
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
check('D1 landscape <lg header h-11 (44px) and ticker h-[22px] => stack 66px (was 76)',
  topBar.includes('[@media(max-width:1023px)_and_(orientation:landscape)]:h-11') &&
  ticker.includes('max-lg:landscape:h-[22px]'));

// ---------- E. Overlays re-anchored to 90+6=96 ----------
const portraitTops = (t: string) => [...t.matchAll(/max-sm:portrait:top-\[(\d+)px\]/g)].map((m) => Number(m[1]));
check('E1 Toasts portrait top = 96 (new clear line), base top-14 unchanged',
  portraitTops(toasts).join() === '96' && toasts.includes('fixed top-14'));
check('E2 PrayerBanner portrait top = 96, base top-[82px] unchanged',
  portraitTops(prayer).join() === '96' && prayer.includes('fixed top-[82px]'));
check('E3 App admin/broadcast portrait tops 96/142 (46px stagger), bases unchanged',
  portraitTops(app).join() === '96,142' && app.includes('top-16') && app.includes('top-[110px]'));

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
