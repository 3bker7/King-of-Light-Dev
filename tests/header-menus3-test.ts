// Noor Al-Shaab — header/menus item 3, owner device-proof FAILURE
// 2026-12-07 21:37-21:42 (Brave portrait, pop 68, FPS 13-15, browser
// UI visible): header still far too tall, wants normal level with
// non-essentials lightened; opened menu text clipped at the side.
// Screenshots (899x2048): ...21-37-43 (dev panel), ...21-40-46
// (speed list bottom row cut at the side-menu edge), ...21-41-12
// (graphics-quality menu clipped off the RIGHT edge: FPS chip sits
// at the RTL start/right, its menu anchored left-0 extends right).
//
// BEFORE (e38d3e6): portrait header 70 + ticker 20 = 90 stack,
// landscape 44 + 22 = 66. Two portrait rows because the FPS chip
// (~60px) could not join the vitals+stock+gear line at 360px.
//
// AFTER contract (geometry from shipped classes; metrics inherited:
// digit@12=6.66, 'المخزون'@12/800=44.2; compact cap DERIVED below by
// sweeping the shipped formatter — senior-review fix round B2: the
// old Intl compact rendered 999949 as '999.9K' ~37.4px, not 32, so
// extremes were ~355/360 slack ~5; compactHeaderNumber caps text at
// '999K'-class ~29.8px and restores >=12px real margin):
//  A. Portrait ONE row: header 44 (pt4+controls36+pb3+border1) +
//     ticker 18 = 62 stack (was 90, -28). Vitals gold/pop/sat/rep +
//     labelled stock + gear fit 360 at value extremes. FPS is the
//     lightened non-essential: merged into the folded side-menu pill
//     (gauge+number, always visible below lg) with a labelled
//     quality row inside the expanded menu; the header chip remains
//     at landscape/tablet/desktop widths. Stock/gear own 44x44 hit
//     rectangles inside the 44px header, ticker band untouched.
//  B. Landscape <lg: header 44 + ticker 18 = 62 (was 66); stock/FPS/
//     gear 36px visual with 44px hit band.
//  C. Every opened menu inside the viewport, no side/bottom clip:
//     FPS quality menu measured from the chip's real rect and
//     clamped inside the viewport (fix round B1: right-0 clipped
//     LEFT at 480/640 extremes + developer badge, where vitals and
//     stock precede the chip in the RTL row), width capped, title
//     wraps, rows 44px; positional cases below model chip position;
//     speed list in-flow below lg with its own capped scroll +
//     sticky label, rows 44px, labels wrap; clock tooltip capped +
//     wraps; side menu width capped; objectives/provinces panels
//     capped so bottom clears the dock, chips/close own 44px hit;
//     warehouse sheet labels wrap (no truncate), close 44px hit;
//     dev menu + PRO close rows 44px.
//  D. Pill anchors/caps + overlay clear line recalibrated to the
//     62px stack; nothing functional removed (dev entry, settings,
//     warehouse, quality, speed, clock, badges all still wired).
// Browser UI/fullscreen is NOT claimed closed here (separate owed
// proof). Run: bun tests/header-menus3-test.ts
import { readFileSync } from 'node:fs';
// Fix-round helpers; absent on the pre-fix tree, where the stubs
// reproduce the old behaviour (right-0 menu, no capped formatter)
// so the B1/B2 checks FAIL on values instead of crashing on import.
let compactHeaderNumber: (v: number) => string = () => '';
let qualityMenuViewportLeft: (
  chipRight: number,
  viewportWidth: number,
  menuWidth: number
) => number = (chipRight, _viewportWidth, menuWidth) => chipRight - menuWidth;
try {
  ({ compactHeaderNumber, qualityMenuViewportLeft } = await import(
    '../src/components/headerLayout'
  ));
} catch {
  // Pre-fix tree: headerLayout module absent.
}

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
const objectives = src('../src/components/Objectives.tsx');
const provinces = src('../src/components/ProvincePanel.tsx');
const stock = src('../src/components/StockOverlay.tsx');
const toasts = src('../src/components/Toasts.tsx');
const prayer = src('../src/components/PrayerBanner.tsx');
const app = src('../src/App.tsx');

const DIGIT = 6.66;
// Honest compact metric (B2): sweep the SHIPPED formatter over value
// extremes (incl. MAX_GOLD 2,147,483,647 and negative gold) and
// measure each string with inherited @12px metrics (digit 6.66,
// dot 3.4, minus 4.0, K 7.4, M 9.8 from '1.2M'=26.5, B 8.6, T 7.4).
const CHAR_W: Record<string, number> = {
  '.': 3.4, '-': 4.0, K: 7.4, M: 9.8, B: 8.6, T: 7.4,
};
const textW = (s: string) =>
  [...s].reduce((sum, ch) => sum + (CHAR_W[ch] ?? DIGIT), 0);
const sweep: number[] = [];
for (const exp of [0, 3, 4, 5, 6, 7, 8, 9]) {
  for (const mantissa of [1, 1.2, 9.9, 10, 99, 99.9, 100, 123, 999, 999.9]) {
    sweep.push(Math.floor(mantissa * 10 ** exp));
  }
}
sweep.push(9999, 10000, 999949, 999999, 2147483647);
const COMPACT_MAX = Math.max(...sweep.map((v) => textW(compactHeaderNumber(v))));
const COMPACT_NEG_MAX = Math.max(
  ...sweep.map((v) => textW(compactHeaderNumber(-v)))
);
const num = (re: RegExp, text: string): number => {
  const m = text.match(re);
  return m ? Number(m[1]) : NaN;
};
type Rect = { x0: number; x1: number; y0: number; y1: number };
const overlaps = (a: Rect, b: Rect) =>
  a.x0 < b.x1 && b.x0 < a.x1 && a.y0 < b.y1 && b.y0 < a.y1;

// ---------- A. Portrait one-row slim header ----------
check('A1 portrait header no longer wraps to two rows (no flex-wrap/basis-full break line)',
  !topBar.includes('max-sm:portrait:flex-wrap') &&
  !topBar.includes('max-sm:portrait:basis-full'));
const ptPx = num(/max-sm:portrait:pt-\[max\(([\d.]+)rem/, topBar) * 16;
const pbPx = num(/max-sm:portrait:pb-\[(\d+)px\]/, topBar);
const controlH = topBar.includes('max-sm:portrait:min-h-[36px]') ? 36 : NaN; // stock control visual
const headerH = ptPx + controlH + pbPx + 1;
check('A2 portrait header height from shipped classes = 44 (pt4+controls36+pb3+border1)',
  headerH === 44, `pt${ptPx} ctrl${controlH} pb${pbPx} => ${headerH}`);
check('A3 ticker portrait h-[18px], landscape h-[18px] (was 20/22)',
  ticker.includes('max-sm:portrait:h-[18px]') &&
  ticker.includes('max-lg:landscape:h-[18px]'));
const STACK = headerH + 18;
check('A4 portrait stack = 62px, materially below 90 (-28); 7.3% of 844, 7.8% of 800 (was 10.7/11.3%)',
  STACK === 62 && STACK <= 90 - 24 && STACK / 844 < 0.075 && STACK / 800 < 0.08);
// Width at extremes: padding 16; vitals chips px-[2px]/gap-[3px],
// icons 14/14/16/14, gold/pop compact-max, sat/rep 100; vitals gaps
// 3x4; header gaps 3x4 (vitals-actions, actions-spacer, spacer-gear);
// stock px-1.5/gap-1/icon16/label44.2/border2; gear 36.
const vitals =
  (4 + 3 + 14 + COMPACT_MAX) + (4 + 3 + 14 + COMPACT_MAX) +
  (4 + 3 + 16 + 3 * DIGIT) + (4 + 3 + 14 + 3 * DIGIT) + 3 * 4;
const STOCK_W = 12 + 4 + 16 + 44.2 + 2;
const rowW = 16 + vitals + 3 * 4 + STOCK_W + 36;
check('A5a shipped compact formatter caps extremes (999949->999K not 999.9K, truncates, negatives by magnitude, TopBar wired to it)',
  compactHeaderNumber(999949) === '999K' &&
  compactHeaderNumber(999999) === '999K' &&
  compactHeaderNumber(1234567) === '1.2M' &&
  compactHeaderNumber(2147483647) === '2.1B' &&
  compactHeaderNumber(-999949) === '-999K' &&
  compactHeaderNumber(9999) === '9999' &&
  COMPACT_MAX <= 29.8 &&
  topBar.includes('compactHeaderNumber') &&
  !topBar.includes("notation: 'compact'"),
  `compactMax ${COMPACT_MAX.toFixed(1)} negMax ${COMPACT_NEG_MAX.toFixed(1)}`);
check('A5 one-row extremes fit 360 with >=12px slack (FPS merged out of the row, stock label kept)',
  rowW <= 348, `row ${rowW.toFixed(1)} slack@360 ${(360 - rowW).toFixed(1)}`);
const rowWNegGold = rowW - COMPACT_MAX + COMPACT_NEG_MAX;
check('A5b one-row extremes with NEGATIVE gold extreme still fit 360 with >=12px slack',
  rowWNegGold <= 348,
  `row ${rowWNegGold.toFixed(1)} slack@360 ${(360 - rowWNegGold).toFixed(1)}`);
check('A6 shipped portrait chip/stock sizing matches the model (chip px-[2px] gap-[3px] min-h-[28px]; stock px-1.5 gap-1 min-h-[36px])',
  topBar.includes('max-sm:portrait:px-[2px]') &&
  topBar.includes('max-sm:portrait:gap-[3px]') &&
  topBar.includes('max-sm:portrait:min-h-[28px]') &&
  topBar.includes('max-sm:portrait:px-1.5') &&
  topBar.includes('max-sm:portrait:min-h-[36px]'));
check('A7 FPS chip hidden only in portrait phones (merged to pill+menu); chip still rendered for landscape/tablet/desktop',
  perf.includes('max-sm:portrait:hidden') && topBar.includes('<FpsChip'));
check('A8 pill carries merged FPS (gauge + live number) and expanded menu has labelled quality row wired to same handler',
  topBar.includes('Gauge') &&
  topBar.includes('جودة الرسوم') &&
  topBar.includes('onQualityModeChange(mode)') &&
  topBar.includes('QUALITY_MODE_NAMES_AR'));
// Hit rectangles: controls y4-40, after -top4/-bottom4 => y0-44.
const afterTop = num(/max-sm:portrait:after:-top-\[(\d+)px\]/, topBar);
const afterBottom = num(/max-sm:portrait:after:-bottom-\[(\d+)px\]/, topBar);
const hitBand = { y0: ptPx - afterTop, y1: ptPx + controlH + afterBottom };
const stockRect: Rect = { x0: 360 - 8 - 36 - 4 - STOCK_W, x1: 360 - 8 - 36 - 4, ...hitBand };
const gearRect: Rect = { x0: 8 - 4, x1: 8 + 36 + 4, ...hitBand };
const tickerBand: Rect = { x0: 0, x1: 360, y0: headerH, y1: STACK };
check('A9 stock+gear own >=44x44 hit, disjoint, inside header, ticker band untouched',
  hitBand.y1 - hitBand.y0 >= 44 && hitBand.y0 >= 0 && hitBand.y1 <= headerH &&
  gearRect.x1 - gearRect.x0 >= 44 && stockRect.x1 - stockRect.x0 >= 44 &&
  !overlaps(gearRect, stockRect) && !overlaps(gearRect, tickerBand) &&
  !overlaps(stockRect, tickerBand),
  `hit y${hitBand.y0}-${hitBand.y1} stock x${stockRect.x0.toFixed(0)}-${stockRect.x1.toFixed(0)} gear x${gearRect.x0}-${gearRect.x1}`);

// ---------- B. Landscape ----------
check('B1 landscape header h-11 (44) + ticker 18 = 62 stack (was 66)',
  topBar.includes('[@media(max-width:1023px)_and_(orientation:landscape)]:h-11'));
check('B2 landscape stock/FPS/gear 36px visual + 44px hit band (max-lg:landscape after -top/-bottom 4)',
  (topBar.match(/max-lg:landscape:min-h-\[36px\]/g) ?? []).length >= 1 &&
  perf.includes('max-lg:landscape:h-[36px]') &&
  topBar.includes('max-lg:landscape:after:-top-[4px]') &&
  perf.includes('max-lg:landscape:after:-top-[4px]'));

// ---------- C. Menus inside viewport ----------
check('C1 FPS quality menu measured+clamped (no fixed left-0/right-0/centred anchor), width capped, re-placed on resize/orientation',
  perf.includes('qualityMenuViewportLeft') &&
  perf.includes('getBoundingClientRect') &&
  perf.includes("addEventListener('resize'") &&
  perf.includes("addEventListener('orientationchange'") &&
  !perf.includes('max-lg:right-0') &&
  !perf.includes('left-1/2') &&
  perf.includes('w-[min(224px,calc(100vw-1rem))]'));
// Positional model (B1): chip right edges from the senior review's
// independent model (digit@12=6.66, shipped paddings/gaps/logo/full
// numbers at sm+, developer badge ~83px shifting the chip left),
// plus chip-at-edge / chip-off-row / tiny-viewport extremes. The
// shipped clamp must keep the whole menu inside every viewport.
for (const [label, vw, chipRight] of [
  ['640 landscape/tablet gold+pop 5-digit', 640, 223],
  ['640 gold+pop 6-digit', 640, 210],
  ['640 gold+pop 7-digit', 640, 197],
  ['480 landscape compact extremes', 480, 193],
  ['700 developer-badge extremes', 700, 187],
  ['700 6-digit', 700, 270],
  ['768 tablet portrait 6-digit', 768, 338],
  ['800 owner landscape 6-digit', 800, 370],
  ['844 landscape 6-digit', 844, 414],
  ['1024 desktop chip near right edge', 1024, 1010],
  ['360 landscape chip pushed off-row left', 360, -20],
  ['320 landscape chip mid-row', 320, 60],
  ['240 tiny viewport', 240, 100],
] as const) {
  const menuW = Math.min(224, vw - 16);
  const left = qualityMenuViewportLeft(chipRight, vw, menuW);
  check(`C1b quality menu fully in viewport: ${label} (chipRight ${chipRight} -> menu ${left}..${left + menuW} of ${vw})`,
    left >= 8 && left + menuW <= vw - 8);
}
check('C1c clamp preserves right-alignment to chip when it fits (844: menu right = chip right)',
  qualityMenuViewportLeft(414, 844, 224) === 414 - 224);
check('C2 FPS menu title wraps (no whitespace-nowrap clip), rows 44px below lg',
  !perf.includes('whitespace-nowrap">\n            جودة الرسوم') &&
  perf.includes('max-lg:min-h-11'));
check('C3 speed list in-flow below lg (static, full width) with capped own scroll + overscroll contain',
  topBar.includes('max-lg:static') &&
  topBar.includes('max-lg:max-h-[min(352px,52dvh)]') &&
  topBar.includes('max-lg:overflow-y-auto') &&
  topBar.includes('max-lg:overscroll-contain'));
check('C4 speed rows 44px below lg, labels wrap instead of clipping',
  (topBar.match(/max-lg:min-h-11/g) ?? []).length >= 8 &&
  topBar.includes('max-lg:whitespace-normal'));
check('C5 clock tooltip capped + wraps below lg, anchored right-0',
  topBar.includes('max-lg:max-w-[calc(100vw-2rem)]') &&
  topBar.includes('max-lg:whitespace-normal') &&
  topBar.includes('max-lg:right-0'));
check('C6 side menu expanded width capped inside viewport',
  topBar.includes('max-lg:w-[min(200px,72vw)]'));
check('C7 objectives/provinces panels bottom clears dock: max-h calc(100dvh-176px), width capped 100vw-24',
  objectives.includes('max-h-[calc(100dvh-176px)]') &&
  provinces.includes('max-h-[calc(100dvh-176px)]') &&
  provinces.includes('max-w-[calc(100vw-24px)]') &&
  !provinces.includes('100vw-104px'));
check('C8 objectives/provinces chips + panel close buttons own 44px hit (pseudo expansion)',
  objectives.includes('after:-inset-y-[7px]') &&
  provinces.includes('after:-inset-y-[7px]') &&
  objectives.includes('after:-inset-2.5') &&
  provinces.includes('after:-inset-2.5'));
check('C9 warehouse sheet: labels wrap not truncate, close 44px hit, sheet capped 82dvh with own scroll',
  !stock.includes('truncate') && stock.includes('break-words') &&
  stock.includes('after:-inset-1.5') &&
  stock.includes('max-h-[82dvh]') && stock.includes('overflow-y-auto'));
check('C10 dev menu rows + chip 44px, PRO close 44px',
  (topBar.match(/min-h-11/g) ?? []).length >= 6 &&
  topBar.includes('لوحة المطوّر'));

// ---------- D. Anchors / clear line / nothing removed ----------
const pillLandscape = num(/max-lg:top-\[(\d+)px\]/, topBar);
const pillPhone = num(/max-sm:portrait:top-\[(\d+)px\]/, topBar);
const pillTablet = num(/orientation:portrait\)\]:top-\[(\d+)px\]/, topBar);
const capLandscape = num(/max-lg:max-h-\[calc\(100dvh-(\d+)px\)\]/, topBar);
const capPhone = topBar.includes('max-sm:portrait:max-h-[62dvh]') ? 228 : NaN; // 62dvh leaves >=228px outside the menu at phone heights >=600; geometry below uses the dvh cap directly
const capTablet = num(/orientation:portrait\)\]:max-h-\[calc\(100dvh-(\d+)px\)\]/, topBar);
check('D1 pill anchors recalibrated: landscape 68 (62+6), phone portrait 110 (62+chips42+6), tablet 82; caps 186/228/200 end 12 above dock',
  pillLandscape === 68 && pillPhone === 110 && pillTablet === 82 &&
  capLandscape === 186 && capPhone === 228 && capTablet === 200,
  `${pillLandscape}/${pillPhone}/${pillTablet} caps ${capLandscape}/${capPhone}/${capTablet}`);
for (const [label, w, h, stack, pillTop, cap] of [
  ['390x844 portrait', 390, 844, 62, pillPhone, capPhone],
  ['360x800 portrait', 360, 800, 62, pillPhone, capPhone],
  ['844x390 landscape', 844, 390, 62, pillLandscape, capLandscape],
  ['800x360 landscape', 800, 360, 62, pillLandscape, capLandscape],
  ['768x1024 tablet portrait', 768, 1024, 76, pillTablet, capTablet],
] as const) {
  const pill: Rect = { x0: w - 8 - 260, x1: w - 8, y0: pillTop, y1: pillTop + 44 };
  const tickerRect: Rect = { x0: 0, x1: w, y0: stack - 18, y1: stack };
  const chips: Rect = { x0: 12, x1: 228, y0: stack + 12, y1: stack + 42 };
  const expandedBottom = pillTop + 44 + 6 + (label.includes('portrait') && w < 640 ? h * 0.62 : h - cap);
  check(`D2 ${label}: pill below stack+chips, expanded ends ${expandedBottom} (12 above dock)`,
    pillTop >= stack + 6 && !overlaps(pill, tickerRect) &&
    (label.includes('portrait') && w < 640 ? !overlaps(pill, chips) : true) &&
    expandedBottom <= h - 56 - 12);
}
const portraitTops = (t: string) =>
  [...t.matchAll(/max-sm:portrait:top-\[(\d+)px\]/g)].map((m) => Number(m[1]));
check('D3 overlays clear line 68 (62+6): toasts/prayer 68, admin/broadcast 68/114 stagger 46',
  portraitTops(toasts).join() === '68' &&
  portraitTops(prayer).join() === '68' &&
  portraitTops(app).join() === '68,114');
for (const [name, needle] of [
  ['gold', 'STRINGS.goldLabel'], ['population', 'STRINGS.populationLabel'],
  ['satisfaction', 'STRINGS.satisfactionLabel'], ['reputation', 'STRINGS.reputationLabel'],
  ['stock', 'المخزون'], ['settings', 'onOpenSettings'],
  ['clock', 'clockText'], ['speed handler', 'onTimeSpeedChange'],
  ['shared world', 'onOpenSharedWorld'], ['advisor', 'onOpenAdvisor'],
  ['notifications', 'onOpenNotifications'], ['bourse', 'onOpenBourse'],
  ['dev entry', 'bottom-[92px]'], ['quality handler', 'onQualityModeChange'],
] as const) {
  check(`D4 still rendered/wired: ${name}`, topBar.includes(needle));
}
check('D5 no mystery slots on phones: dev badge hidden below sm, rating hidden below xl',
  topBar.includes('hidden sm:flex items-center gap-0.5') &&
  topBar.includes('hidden xl:flex items-center gap-0.5'));

console.log(`\nheader-menus3: ${passed} passed, ${failed} failed`);
process.exit(failed > 0 ? 1 : 0);
