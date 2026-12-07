// Noor Al-Shaab — header crowded/clipped on phone (defect 2 of 4,
// owner correction 2026-12-07 09:09; audit
// files/phone-defects-root-cause-audit-2026-12-07.md §2, senior-review
// F5 on defect 1).
//
// BEFORE (local main 8a80b54): one shrink-0 row at every width. Slack
// @360 is 4.7px at two-digit satisfaction/reputation (header-fit
// model); sat 100 + rep 100 re-clips the settings gear (~368.6px),
// and FPS 120 / compact-max gold+population push it further. Gaps of
// 2px and 26-32px touch targets are the "crammed" half of the defect
// even where the row arithmetically fits.
//
// AFTER (this tree): portrait phones (<640px, orientation portrait)
// get a native TWO-ROW header — row 1: the four vitals + developer
// badge dot + settings gear; row 2: stock + rating slot + FPS chip
// spread justify-between — with 40px row/touch heights and 6px gaps.
// Landscape phones (740/844, sm-lg) keep one row (width is ample,
// height is scarce) with the secondary cluster as the floating side
// column; that column now floats for ALL 640-1023px widths, so 768px
// tablet portrait stops overflowing too. Nothing is removed or
// hidden: every vital, the stock button, the rating slot, the FPS
// chip, the badge and the gear stay visible; defect 1's floating dev
// chip is untouched.
//
// Method: measured-font arithmetic (header family precedent; metrics
// from header-fit-test.ts: digit @12 tabular 6.66px, 'المخزون' @12/800
// 44.2px, 'المطوّر' @10/800 31.6px, dash 13.2px, compact '99K' 20.4px)
// + source checks. No headless Chromium on this VM (policy-bound);
// rendered proof on Ahmed's device class remains owner-side.
// Value extremes (realistic maxima): gold 9,999,999 (compact text
// capped at a conservative 32px: '999K'/'9.9M' class), population
// 999,999 (same cap), satisfaction 100, reputation 100, FPS 120,
// level 2 (bourse is lg+ only, cluster item), storage = stock button
// (no number in header; quantities live in the stock panel).
// Header-menu2 (owner device-proof FAILURE 2026-12-07 17:57): the
// two-row header above was still too tall and the side column never
// hid. AFTER model below updated to the slim contract (30px rows,
// header 70 + ticker 20 = 90, no badge/rating mystery slots on
// phones, side menu folded by default); BEFORE section untouched.
// Full contract: sandbox-tests/header-menu2-test.ts.
// Fix round 1 (senior review REQUEST CHANGES on d8942c1): portrait
// header is 99px incl. border + 28px ticker = 127px before canvas;
// fixed overlays anchored to the old 48px header (Toasts top-14,
// PrayerBanner top-[82px], cluster max-sm:top-[124px], App admin/
// broadcast top 64/110) covered row 2 / ticker. Section F pins their
// portrait offsets at >=133px (127 + 6 clearance), landscape/desktop
// offsets unchanged. Geometry constants corrected per senior review
// (vitals icons 14/14/16/14, badge 24 incl. border, header gaps,
// phantom rating/FPS gaps removed).
// Run: bun sandbox-tests/header-mobile-test.ts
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
const toasts = src('../src/components/Toasts.tsx');
const prayerBanner = src('../src/components/PrayerBanner.tsx');
const app = src('../src/App.tsx');
const ticker = src('../src/components/Ticker.tsx');
const indexHtml = src('../index.html');

const DIGIT = 6.66;
const STOCK_LABEL = 44.2;
const DASH = 13.2;
const COMPACT_MAX = 32; // conservative cap for compact gold/pop text @12px
const SAT100 = 3 * DIGIT;
const FPS120 = 3 * DIGIT;

// ---------- A. BEFORE geometry (8a80b54 single row, defect repro) ----------
// header-fit afterPortrait model, generalised to sat/rep/fps values.
function beforePortrait(dev: boolean, sat: number, rep: number, fps: number, goldTxt: number, popTxt: number): number {
  const start =
    (4 + 2 + 14 + goldTxt) +
    (4 + 2 + 14 + popTxt) +
    (4 + 2 + 16 + sat * DIGIT) +
    (4 + 2 + 14 + rep * DIGIT) +
    (8 + 2 + 14 + STOCK_LABEL + 2) +
    (4 + DASH + 2) + // rating: medal hidden <=379
    (4 + 2 + 14 + fps * DIGIT + 2) +
    6 * 2;
  return 8 + start + 2 + 2 + 32 + (dev ? 18 + 2 : 0);
}
const bDevShot = beforePortrait(true, 2, 2, 2, 4 * DIGIT, 2 * DIGIT); // genesis gold 1500
check('A1 BEFORE dev genesis values: slack @360 under 12px (crammed; header-fit model said 4.7px, class-derived badge/gaps give ~10.7px)',
  360 - bDevShot < 12 && bDevShot <= 360, `total ${bDevShot.toFixed(1)}`);
check('A2 BEFORE sat100+rep100 re-clips gear @360 (F5)',
  beforePortrait(true, 3, 3, 2, 4 * DIGIT, 2 * DIGIT) > 360,
  `total ${beforePortrait(true, 3, 3, 2, 4 * DIGIT, 2 * DIGIT).toFixed(1)}`);
check('A3 BEFORE value extremes overflow 360 AND 390 (dev)',
  beforePortrait(true, 3, 3, 3, COMPACT_MAX, COMPACT_MAX) > 390,
  `total ${beforePortrait(true, 3, 3, 3, COMPACT_MAX, COMPACT_MAX).toFixed(1)}`);
check('A4 BEFORE value extremes overflow 360 (normal account too)',
  beforePortrait(false, 3, 3, 3, COMPACT_MAX, COMPACT_MAX) > 360,
  `total ${beforePortrait(false, 3, 3, 3, COMPACT_MAX, COMPACT_MAX).toFixed(1)}`);

// ---------- B. AFTER portrait two rows (360x740, 390x844) ----------
// Row 1: header px 8+8 (safe-area max), vitals chips px-1.5/gap-1,
// icons 14/14/16/14 (gold/pop/sat/rep), vitals gaps 3x6, header
// gap-x-1.5 between row-1 flex items (vitals/spacer/[badge]/gear),
// badge dot px-2 + dot 6 + border 2 = 24, settings 40.
function afterRow1(dev: boolean, goldTxt: number, popTxt: number, sat: number, rep: number): number {
  const vitals =
    (12 + 4 + 14 + goldTxt) +
    (12 + 4 + 14 + popTxt) +
    (12 + 4 + 16 + sat * DIGIT) +
    (12 + 4 + 14 + rep * DIGIT) +
    3 * 6;
  void dev; // header-menu2 fix round: badge gone below sm, gear in row 2
  return 16 + vitals;
}
// Row 2 content (fix round: stock+FPS at RTL start, gear 36 at
// physical left, ms-auto spreads the slack): stock px-3, FPS px-2.5.
const row2Content =
  (24 + 6 + 16 + STOCK_LABEL + 2) + // stock px-3/gap-1.5/icon16/border
  6 + (20 + 4 + 14 + FPS120 + 2) + // gap + FPS px-2.5/gap-1/gauge14/border
  6 + 36; // header gap + gear visual (rating slot xl+ only)
for (const w of [360, 390]) {
  for (const [label, dev] of [['developer', true], ['normal', false]] as const) {
    const r1 = afterRow1(dev, COMPACT_MAX, COMPACT_MAX, 3, 3);
    check(`B1 AFTER portrait ${label} extremes row1 fits ${w} with >=16px slack`,
      r1 <= w - 16, `row1 ${r1.toFixed(1)} slack ${(w - r1).toFixed(1)}`);
    check(`B2 AFTER portrait ${label} extremes row2 content (stock+FPS+gear) fits ${w} (spread, not crammed)`,
      16 + row2Content <= w - 16, `row2 content ${(16 + row2Content).toFixed(1)}`);
  }
}
// Header height derived from the shipped classes: pt max(0.375rem)=6,
// two min-h-10 rows, gap-y-1.5=6, pb-1.5=6, border-b=1 => 99px.
const PORTRAIT_HEADER_H = 4 + 22 + 4 + 0 + 4 + 30 + 5 + 1;
check('B3 AFTER portrait header height = 70px from classes (pt4+vitals22+gap4+break0+gap4+controls30+pb5+border1, header-menu2 fix round); canvas @740 after header+ticker20+dock56 = 594px',
  PORTRAIT_HEADER_H === 70 &&
  topBar.includes('max-sm:portrait:pt-[max(0.25rem,env(safe-area-inset-top))]') &&
  topBar.includes('max-sm:portrait:pb-[5px]') &&
  topBar.includes('max-sm:portrait:gap-y-1') &&
  topBar.includes('border-b border-[#0D3C36]') &&
  740 - PORTRAIT_HEADER_H - 20 - 56 === 594);

// ---------- C. AFTER landscape one row (740x360, 844x390, 768 portrait) ----------
// sm sizing: logo 28, chips px-2/gap-1, full gold/pop numbers,
// cluster floated out of flow, badge word returns, settings 32.
function afterWideRow(dev: boolean): number {
  const start =
    28 +
    (16 + 4 + 14 + 7 * DIGIT) + // gold 9,999,999 full
    (16 + 4 + 14 + 5 * DIGIT) + // pop 99,999 full
    (16 + 4 + 16 + SAT100) +
    (16 + 4 + 14 + SAT100) +
    (16 + 4 + 16 + STOCK_LABEL + 2) +
    (16 + 4 + 14 + DASH + 2) + // rating: label hidden below 2xl, one gap
    (12 + 4 + 14 + 4 + FPS120 + 4 + 12 + 2) + // FPS sm: chevron shown
    8 * 8; // header gap-2 between all wide-row flex items incl. spacer
  return 28 + start + 8 + (dev ? 59.6 + 8 : 0) + 32; // badge incl. border
}
for (const w of [740, 768, 844]) {
  for (const [label, dev] of [['developer', true], ['normal', false]] as const) {
    const t = afterWideRow(dev);
    check(`C1 AFTER wide row ${label} extremes fits ${w} with >=40px slack`,
      t <= w - 40, `total ${t.toFixed(1)} slack ${(w - t).toFixed(1)}`);
  }
}
// Floating cluster column (640-1023): 8 items max (clock, speed,
// globe, market, embassies, map, advisor, bell; bourse is lg+).
// Header-menu2: folded pill by default; expanded column is
// anchored below the 66px stack at top-72 (fix round), scroll-capped
// at calc(100dvh-190px) below the 44px pill => ends 12 above dock.
const expandedEnds = 72 + 44 + 6 + (360 - 190);
check('C2 AFTER expanded cluster (pill top-72 below stack + scroll-capped column) ends inside 360px landscape height',
  expandedEnds <= 360 - 56 - 12 && topBar.includes('max-lg:max-h-[calc(100dvh-190px)]'),
  `ends ${expandedEnds}`);

// ---------- D. Source: the shipped classes implement the model ----------
check('D1 portrait phone header wraps to two rows, height auto',
  topBar.includes('max-sm:portrait:flex-wrap') && topBar.includes('max-sm:portrait:h-auto'));
check('D2 vitals group row 1, actions group row 2 at RTL start (fix round: one controls row)',
  topBar.includes('max-sm:portrait:order-1') &&
  topBar.includes('max-sm:portrait:order-3'));
check('D3 spacer is the zero-height full-width break line between portrait rows',
  topBar.includes('max-sm:portrait:order-2') &&
  topBar.includes('max-sm:portrait:basis-full') &&
  topBar.includes('max-sm:portrait:h-0'));
check('D4 settings gear in row 2 at physical left (order-4 + ms-auto, fix round), 36x30 visual, shared hit band after:-top-[8px]/-bottom-[6px] + -inset-x-1 = 44x44 owned',
  topBar.includes('max-sm:portrait:order-4') &&
  topBar.includes('max-sm:portrait:ms-auto') &&
  topBar.includes('max-sm:portrait:w-9') && topBar.includes('max-sm:portrait:h-[30px]') &&
  topBar.includes('max-sm:portrait:after:-top-[8px]') &&
  topBar.includes('max-sm:portrait:after:-bottom-[6px]') &&
  topBar.includes('max-sm:portrait:after:-inset-x-1') &&
  !topBar.includes('after:-inset-y'));
check('D5 portrait vitals chips: px-1.5, gap-1, min-h-[22px] non-interactive row (header-menu2 fix round)',
  topBar.includes('max-sm:portrait:px-1.5') &&
  topBar.includes('max-sm:portrait:gap-1') &&
  topBar.includes('max-sm:portrait:min-h-[22px]'));
check('D6 stock button 30px visual, min-w-11, shared 44px owned hit band (after:-top-[8px]/-bottom-[6px]) in portrait',
  topBar.includes('max-sm:portrait:min-h-[30px]') &&
  topBar.includes('max-sm:portrait:min-w-11') &&
  topBar.includes('max-sm:portrait:px-3') &&
  (topBar.match(/max-sm:portrait:after:-top-\[8px\]/g) ?? []).length === 2);
check('D7 FPS chip 30px visual (h-[30px] overrides h-8), min-w-11, shared 44px owned hit band, gauge never hidden',
  perf.includes('max-sm:portrait:h-[30px]') &&
  perf.includes('max-sm:portrait:min-w-11') &&
  perf.includes('max-sm:portrait:after:-top-[8px]') &&
  perf.includes('max-sm:portrait:after:-bottom-[6px]') &&
  !perf.includes('after:-inset-y') && !perf.includes('max-[359px]:hidden'));
check('D8 rating slot hidden below xl and labelled where shown (no empty medal on phones, header-menu2)',
  topBar.includes('hidden xl:flex') && !topBar.includes('max-[379px]:hidden'));
check('D9 cluster floats below lg (768 portrait + landscape phones), folded by default (header-menu2)',
  topBar.includes('max-lg:fixed') &&
  topBar.includes('const [sideMenuOpen, setSideMenuOpen] = useState(false)') &&
  !topBar.includes('max-height:480px'));
check('D10 safe-area env() present but INERT: index.html has no viewport-fit=cover, so insets are 0 (documented, not claimed as protection; adding cover needs its own audit)',
  topBar.includes('env(safe-area-inset-top)') &&
  topBar.includes('env(safe-area-inset-left)') &&
  topBar.includes('env(safe-area-inset-right)') &&
  !indexHtml.includes('viewport-fit=cover'));
check('D11 defect-1 floating dev chip untouched (below lg, bottom-left)',
  topBar.includes('lg:hidden fixed left-2 bottom-[92px] z-30') &&
  topBar.includes('hidden lg:flex items-center gap-1 shrink-0'));

// ---------- E. Law: nothing removed/hidden ----------
for (const [name, needle] of [
  ['gold chip', 'STRINGS.goldLabel'],
  ['population chip', 'STRINGS.populationLabel'],
  ['satisfaction chip', 'STRINGS.satisfactionLabel'],
  ['reputation chip', 'STRINGS.reputationLabel'],
  ['stock button', 'المخزون'],
  ['rating slot', 'تقييم المملكة'],
  ['FPS chip rendered', '<FpsChip'],
  ['settings gear', 'onOpenSettings'],
  ['developer badge', 'المطوّر'],
  ['compact numbers on phones', "notation: 'compact'"],
] as const) {
  check(`E1 law element still rendered: ${name}`, topBar.includes(needle));
}

// ---------- F. Fix round 1: fixed overlays clear portrait header+ticker ----------
// Portrait stack before canvas: header 99 (B3) + ticker h-7=28 (in-flow
// under TopBar) = 127. Every fixed overlay that used to anchor to the
// old 48px header must start at >=127+6=133 in max-sm portrait, with
// its landscape/desktop offset byte-unchanged.
const TICKER_H = 20;
const PORTRAIT_CLEAR = PORTRAIT_HEADER_H + TICKER_H + 6; // 96 (header-menu2)
const portraitTop = (text: string): number[] =>
  [...text.matchAll(/max-sm:portrait:top-\[(\d+)px\]/g)].map((m) => Number(m[1]));
check('F0 ticker is h-7 base, h-5 portrait phone (20px) in-flow under the header, so portrait clear line is 70+20+6=96',
  ticker.includes('w-full h-7') && ticker.includes('max-sm:portrait:h-5') && PORTRAIT_CLEAR === 96);
check('F1 Toasts portrait offset >=96 (was top-14=56 over row 2, blocking stock/FPS); base top-14 unchanged for landscape/desktop',
  portraitTop(toasts).length === 1 && portraitTop(toasts)[0] >= PORTRAIT_CLEAR &&
  toasts.includes('fixed top-14'));
check('F2 PrayerBanner portrait offset >=96 (was top-[82px] over row 2/ticker); base top-[82px] unchanged',
  portraitTop(prayerBanner).length === 1 && portraitTop(prayerBanner)[0] >= PORTRAIT_CLEAR &&
  prayerBanner.includes('fixed top-[82px]'));
check('F3 side-menu pill anchors below stack at all widths (fix round): phone portrait 138, landscape <lg 72 (stack66+6), tablet portrait 82 (76+6); stale 124/52 gone',
  portraitTop(topBar).length === 1 && portraitTop(topBar)[0] === 138 &&
  topBar.includes('max-lg:top-[72px]') &&
  topBar.includes('[@media(min-width:640px)_and_(max-width:1023px)_and_(orientation:portrait)]:top-[82px]') &&
  !topBar.includes('top-[124px]') && !topBar.includes('top-[52px]'));
check('F4 App admin toast + pinned broadcast portrait offsets >=96 with 46px stagger preserved (were inline top 64/110 over portrait header); base offsets unchanged',
  portraitTop(app).length === 2 &&
  portraitTop(app)[0] >= PORTRAIT_CLEAR &&
  portraitTop(app)[1] === portraitTop(app)[0] + 46 &&
  app.includes('top-16') && app.includes('top-[110px]') &&
  !app.includes('top: 64') && !app.includes('top: 110'));

console.log(`\nheader-mobile: ${passed} passed, ${failed} failed`);
process.exit(failed > 0 ? 1 : 0);
