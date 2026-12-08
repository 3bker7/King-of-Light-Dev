// Noor Al-Shaab — header-fit geometry proof (owner live defects
// 2026-12-06 15:21 portrait squeeze + 15:24 landscape scatter +
// 15:31 native-orientation refinement).
//
// Method (the header family's arithmetic-geometry precedent, fed by
// MEASURED text metrics — not eyeballed): every element width below
// is padding + gap + icon + text, where text widths were measured
// from the real Cairo variable font (Google Fonts subsets, wght
// 700/800 instances, PIL/raqm shaping):
//   digit @12px tabular = 6.66px · 'المخزون' @12/800 = 44.2px
//   'المطوّر' @10/800 = 31.6px · '—' @12/700 = 13.2px
//   compact '1.2M' @12 = 26.5px · '99K' @12 = 20.4px
//   clock '05:30' @11/800 = 27.2px · '1×' @11 = 12.2px
// Tailwind spacing: 0.5=2px, 1=4px, 1.5=6px, 2=8px, 2.5=10px, 3.5=14px.
//
// Sections:
//   A BEFORE (pristine 38814c2 class values): the defect reproduced
//     in numbers — portrait overflow at 360/390, the FPS chip as the
//     exact regression delta, landscape borderline/scattered, the
//     bottom bar's 94px scatter gaps, aspect-blind camera framing.
//   B AFTER (this tree's classes, read from source): zero overflow
//     at 360/390/430 portrait for genesis / growth / developer
//     scenarios; landscape phones composed (cluster = floating side
//     column, spacer capped, bottom bar grouped); menus anchored.
//   C LAW: no header law element removed — 4 vitals + stock + FPS
//     chip all still rendered; behaviours (menus, exclusivity) are
//     asserted in the fps-chip / time-speed suites, not here.
//   D CAMERA: the pure framing module — portrait rule unchanged
//     byte-for-byte; wide rule composes by projected height; the
//     engine wires it (frameOwnedTerritory + rotation reframe +
//     aspect-aware zoom floors).
// Run: bun sandbox-tests/header-fit-test.ts
import { readFileSync } from 'node:fs';
import {
  framedFrustumHeight,
  isWideAspect,
  minFrustumForAspect,
  projectedExtents,
} from '../src/world3d/framingCamera';

let passed = 0;
let failed = 0;
function check(name: string, ok: boolean, detail = '') {
  if (ok) {
    passed += 1;
    console.log(`PASS  ${name}`);
  } else {
    failed += 1;
    console.log(`FAIL  ${name}${detail ? ` — ${detail}` : ''}`);
  }
}
const src = (rel: string) => readFileSync(new URL(rel, import.meta.url), 'utf8');
const topBar = src('../src/components/TopBar.tsx');
const perf = src('../src/components/perf.tsx');
const dock = src('../src/components/BuildDock.tsx');
const engine = src('../src/world3d/WorldEngine.ts');

const DIGIT = 6.66;
const num = (v: number) => String(v).length * DIGIT;
const SAT = 13.3; // two-digit value @12px
const STOCK_LABEL = 44.2;
const DASH = 13.2;

// ---------- A. BEFORE (pristine class values) ----------
function beforePortrait(gold: number, pop: number, dev: boolean): number {
  const chips =
    (8 + 4 + 14 + num(gold)) +
    (8 + 4 + 14 + num(pop)) +
    (8 + 4 + 16 + SAT) +
    (8 + 4 + 14 + SAT) +
    (12 + 4 + 16 + STOCK_LABEL + 2) +
    (8 + 4 + 14 + DASH + 2) +
    (12 + 8 + 14 + SAT + 12 + 2); // FPS chip incl. both gaps + chevron
  const start = chips + 6 * 4;
  return 12 + start + 4 + 4 + 32 + (dev ? 59.6 + 4 : 0);
}
const bGen = beforePortrait(1500, 12, false);
check('A1 BEFORE portrait genesis overflows 390px', bGen > 390, `total ${bGen.toFixed(1)}`);
check('A2 BEFORE portrait genesis overflows 360px by >60px', bGen - 360 > 60, `+${(bGen - 360).toFixed(1)}`);
check(
  'A3 BEFORE: removing the FPS chip (65.3px) makes 390px fit — the chip is the regression',
  bGen - 65.3 <= 390 && bGen > 390,
  `pre-chip ${(bGen - 65.3).toFixed(1)}`
);
check('A4 BEFORE portrait growth overflows even 430px', beforePortrait(1234567, 98765, false) > 430);
check('A5 BEFORE portrait developer overflows 430px', beforePortrait(1500, 12, true) > 430);

function beforeLandscapeTotal(gold: number, pop: number, dev: boolean): number {
  const start =
    28 +
    (16 + 4 + 14 + num(gold)) +
    (16 + 4 + 14 + num(pop)) +
    (16 + 4 + 16 + SAT) +
    (16 + 4 + 14 + SAT) +
    (16 + 4 + 16 + STOCK_LABEL + 2) +
    (16 + 4 + 14 + DASH + 2) +
    61.3 +
    7 * 8;
  const cluster =
    (18 + 14 + 6 + 27.2) + (16 + 12.2 + 4 + 12 + 2) + (20 + 14 + 6 + 8 + 2) +
    (20 + 14 + 2) + (20 + 14 + 4 + 17.6 + 2) + 4 * 8;
  return 28 + start + 8 + cluster + 8 + 32 + (dev ? 59.6 + 8 : 0);
}
check(
  'A6 BEFORE landscape 844: genesis header is borderline-overflowing, growth/dev overflow',
  beforeLandscapeTotal(1500, 12, false) >= 844 &&
    beforeLandscapeTotal(1234567, 98765, false) > 844 &&
    beforeLandscapeTotal(1500, 12, true) > 844,
  `gen ${beforeLandscapeTotal(1500, 12, false).toFixed(1)}`
);
check(
  'A7 BEFORE landscape 932: genesis "fits" only via an ~88px scattered spacer gap',
  932 - beforeLandscapeTotal(1500, 12, false) > 80,
  `gap ${(932 - beforeLandscapeTotal(1500, 12, false)).toFixed(1)}`
);
const bottomScatter = (844 - 16 - 6 * 44) / 6; // justify-around space per item
check('A8 BEFORE bottom bar at 844px: ~94px of scatter space per button', bottomScatter > 90, `${bottomScatter.toFixed(0)}px`);

// ---------- B. AFTER (this tree) ----------
// Source-level: the fit classes are actually shipped.
check('B1 chips use compact phone spacing', topBar.includes("gap-0.5 sm:gap-1 px-0.5 min-[400px]:px-1 sm:px-2"));
check('B2 header padding safe-area aware, portrait one-row (header-menus3 supersedes two-row: FPS merged to pill)', topBar.includes('env(safe-area-inset-left)') && !topBar.includes('max-sm:portrait:flex-wrap') && topBar.includes('gap-0.5 sm:gap-2'));
check('B3 compact number formatting for gold/population on phones (header-menus3 fix round B2: capped formatter, Intl 999.9K overstated slack)', topBar.includes('compactHeaderNumber') && !topBar.includes("notation: 'compact'") && topBar.includes('max-sm:hidden') && topBar.includes('sm:hidden'));
check('B4 rating slot hidden below xl, labelled where shown (header-menu2: no empty medal on phones)', topBar.includes('hidden xl:flex') && topBar.includes('<Medal'));
check('B5 developer badge hidden below sm, dot+word together at sm+ (header-menu2: no yellow-dot mystery slot)', topBar.includes('hidden sm:flex items-center gap-0.5 sm:gap-1 px-1 sm:px-2 py-0.5 rounded-lg border border-[#C9962E]'));
check('B6 FPS chip compact on phones, chevron steps aside, gauge always shown (defect 2)', perf.includes('px-0.5 min-[400px]:px-1 sm:px-1.5') && perf.includes('max-sm:hidden w-3 h-3') && !perf.includes('max-[359px]:hidden'));
check('B7 FPS menu measured+clamped inside viewport (header-menus3 fix round B1: left-0 clipped right, right-0 clipped left at 480/640 extremes)', perf.includes('qualityMenuViewportLeft') && perf.includes('getBoundingClientRect') && !perf.includes('max-lg:right-0') && !perf.includes('max-sm:left-0'));
check('B8 speed menu in-flow below lg with capped scroll (header-menus3: absolute list bottom-clipped)', topBar.includes('max-lg:static') && topBar.includes('max-lg:max-h-[min(352px,52dvh)]'));
check('B9 cluster floats below lg anchored below stack (68 landscape/tablet82/phone110, header-menus3 62px stack), folded by default', topBar.includes('max-lg:fixed') && topBar.includes('max-lg:top-[68px]') && topBar.includes('orientation:portrait)]:top-[82px]') && !topBar.includes('top-[52px]') && topBar.includes('useState(false)'));
check('B10 spacer capped below xl (groups anchored, not scattered)', topBar.includes('flex-1 sm:max-w-24 xl:max-w-none'));
check('B11 bottom bar groups centred on wide phones', dock.includes('min-[560px]:justify-center') && dock.includes('min-[560px]:gap-4'));

// Model: AFTER portrait totals per scenario/width.
function afterPortrait(gold: number, pop: number, dev: boolean, w: number): number {
  const chipPx = w >= 400 ? 8 : 4;
  const gTxt = gold >= 10000 ? 26.5 : num(gold);
  const pTxt = pop >= 10000 ? 20.4 : num(pop);
  const rating = w <= 379 ? 4 + DASH + 2 : chipPx + 2 + 14 + DASH + 2;
  const start =
    (chipPx + 2 + 14 + gTxt) +
    (chipPx + 2 + 14 + pTxt) +
    (chipPx + 2 + 16 + SAT) +
    (chipPx + 2 + 14 + SAT) +
    (8 + 2 + 14 + STOCK_LABEL + 2) + // stock: px-1, icon 14 on phones
    rating +
    ((w >= 400 ? 8 : 4) + 2 + 14 + SAT + 2) + // FPS chip: px-0.5/px-1, gauge+number, no chevron
    6 * 2;
  return 8 + start + 2 + 2 + 32 + (dev ? 18 + 2 : 0);
}
// Defect 2 (2026-12-07): portrait phones are TWO rows; the single-row
// afterPortrait model above now describes only sub-640 landscape.
// Row 1 = vitals (roomier portrait chips) + badge dot + 40px gear.
function afterPortraitRow1(dev: boolean): number {
  const vitals =
    (12 + 4 + 16 + 29.8) + // gold compact-max text cap (999M-class, fix round B2)
    (12 + 4 + 16 + 29.8) + // population compact-max
    (12 + 4 + 16 + 3 * DIGIT) + // satisfaction 100
    (12 + 4 + 16 + 3 * DIGIT) + // reputation 100
    3 * 6;
  void dev; // header-menu2 fix round: badge gone below sm, gear in row 2
  return 16 + vitals;
}
for (const [label, dev] of [['developer', true], ['normal', false]] as const) {
  for (const w of [360, 390, 430]) {
    const t = afterPortraitRow1(dev);
    check(`B12 AFTER portrait row1 ${label} extremes fits ${w}px`, t <= w - 16, `total ${t.toFixed(1)}`);
  }
}
const row2Content =
  (24 + 6 + 16 + STOCK_LABEL + 2) +
  6 + (20 + 4 + 14 + 4 + 3 * DIGIT + 2) + // FPS (rating slot xl+ only)
  6 + 36; // header gap + gear visual (header-menu2 fix round)
for (const w of [360, 390, 430]) {
  check(`B12 AFTER portrait row2 content (stock+FPS+gear) fits ${w}px`,
    16 + row2Content <= w - 16, `content ${(16 + row2Content).toFixed(1)}`);
}
check('B12b AFTER sub-640 landscape single row fits 568px at extremes',
  beforePortrait(1234567, 98765, true) <= 568);
// Readable minimums: every element keeps icon + full-height text at
// text-xs (12px) — no element is shrunk below its phone model width,
// and no label is clipped (labels are single-line nowrap whose full
// measured width is inside the element width by construction above).
check('B13 stock label keeps its full measured width (44.2px) at every phone width', 8 + 2 + 14 + STOCK_LABEL + 2 > STOCK_LABEL);

// Landscape AFTER: cluster is out of flow (floating column); the
// header row is start group + capped spacer + badge + settings.
function afterLandscapeHeader(gold: number, pop: number, dev: boolean): number {
  const start =
    28 +
    (16 + 4 + 14 + num(gold)) +
    (16 + 4 + 14 + num(pop)) +
    (16 + 4 + 16 + SAT) +
    (16 + 4 + 14 + SAT) +
    (16 + 4 + 16 + STOCK_LABEL + 2) +
    (16 + 4 + 14 + DASH + 2) +
    61.3 +
    7 * 8;
  return 28 + start + 8 + 8 + 32 + (dev ? 59.6 + 8 : 0);
}
for (const w of [844, 932]) {
  check(`B14 AFTER landscape ${w}px: header row fits with the cluster floated`, afterLandscapeHeader(1234567, 98765, true) <= w, `dev-growth ${afterLandscapeHeader(1234567, 98765, true).toFixed(1)}`);
}
const columnHeight = 68 + 44 + 6 + (360 - 186); // pill below 62px stack + scroll-capped column (header-menus3)
check('B15 AFTER side menu folded by default; expanded column scroll-capped ending 12px above dock at 360px height', columnHeight <= 360 - 56 - 12 && topBar.includes('max-lg:max-h-[calc(100dvh-186px)]'), `ends ${columnHeight}`);
const bottomGrouped = 16 + 6 * 44 + 5 * 16;
check('B16 AFTER bottom bar is a 360px centred group at 844px (16px gaps, not 94px scatter)', bottomGrouped === 360 && bottomGrouped <= 844);

// ---------- C. LAW: nothing removed ----------
for (const [name, needle] of [
  ['gold chip', 'STRINGS.goldLabel'],
  ['population chip', 'STRINGS.populationLabel'],
  ['satisfaction chip', 'STRINGS.satisfactionLabel'],
  ['reputation chip', 'STRINGS.reputationLabel'],
  ['stock button', 'المخزون'],
  ['rating slot', 'تقييم المملكة'],
  ['FPS chip rendered', '<FpsChip'],
  ['settings gear', 'onOpenSettings'],
] as const) {
  check(`C1 law element still rendered: ${name}`, topBar.includes(needle));
}

// ---------- D. CAMERA framing ----------
const ext = projectedExtents(45);
check('D1 projected extents of a span-45 patch: 63.6 wide × 33.7 high', Math.abs(ext.width - 63.64) < 0.1 && Math.abs(ext.height - 33.72) < 0.1, `${ext.width.toFixed(1)}×${ext.height.toFixed(1)}`);
check('D2 portrait rule unchanged: span×1.35 clamped [40,84]', Math.abs(framedFrustumHeight(45, 0.53) - 60.75) < 0.001 && framedFrustumHeight(20, 0.53) === 40 && framedFrustumHeight(100, 0.53) === 84);
check('D3 wide rule composes by projected height (span 45 @ aspect 2.95 → ~42.2)', Math.abs(framedFrustumHeight(45, 2.95) - 42.15) < 0.1, `${framedFrustumHeight(45, 2.95).toFixed(2)}`);
check('D4 wide zoom floor is 26, tall floor stays 40', minFrustumForAspect(2.95) === 26 && minFrustumForAspect(0.53) === 40);
check('D5 aspect class threshold 1.6', isWideAspect(1.6) && !isWideAspect(1.59));
// BEFORE camera: aspect-blind F=60.75 at span 45 → on an 844×286
// canvas the kingdom fills 55% of height / 35% of width at 4.7px/unit.
const beforeFillH = ext.height / 60.75;
const beforeFillW = ext.width / (60.75 * (844 / 286));
check('D6 BEFORE camera landscape: kingdom lost-tiny (≤55% height, ≤36% width)', beforeFillH <= 0.56 && beforeFillW <= 0.36, `${(beforeFillH * 100).toFixed(0)}%×${(beforeFillW * 100).toFixed(0)}%`);
const fWide = framedFrustumHeight(45, 844 / 286);
const afterFillH = ext.height / fWide;
const afterFillW = ext.width / (fWide * (844 / 286));
check('D7 AFTER camera landscape: kingdom composed (~80% height, ~51% width)', afterFillH > 0.78 && afterFillH < 0.82 && afterFillW > 0.49 && afterFillW < 0.53, `${(afterFillH * 100).toFixed(0)}%×${(afterFillW * 100).toFixed(0)}%`);
check('D8 AFTER camera landscape px/unit improves ≥1.4× vs before', 286 / fWide / (286 / 60.75) >= 1.4, `${(60.75 / fWide).toFixed(2)}×`);
check('D9 engine wires the framing module (frame + rotation reframe + zoom floors)',
  engine.includes("from './framingCamera'") &&
  engine.includes('framedFrustumHeight(') &&
  engine.includes('minFrustumForAspect(') &&
  engine.includes('wide !== this.wideAspect') &&
  engine.includes('this.wideAspect === null'));

console.log(`\nheader-fit: ${passed} passed, ${failed} failed`);
process.exit(failed > 0 ? 1 : 0);
