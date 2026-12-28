// Noor Al-Shaab — entry/loading screen clipped in phone landscape
// (owner live defect, Brave screenshot 2026-12-07 13:25).
//
// BEFORE (local main d720081): EntryExperience is one portrait column at
// every aspect. Landscape width promotes the title to sm:text-7xl while
// the viewport height collapses; the shell is overflow-y-auto, so the
// loading card is cut and a scrollbar appears. The same shell carries
// loading, classification, kingdom naming, returning-account and
// signed-out welcome/sign-in states.
//
// AFTER: short landscape gets its own two-column composition (brand |
// state card) plus state-internal action/field rows. Portrait classes and
// all handlers/texts stay put. This probe is a class-derived geometry
// model (the VM has no rendered-browser proof); Ahmed's phone remains
// the closure proof.
// Run: bun tests/entry-landscape-test.ts
import { readFileSync } from 'node:fs';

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
const entry = src('../src/components/EntryExperience.tsx');
const css = src('../src/index.css');
const indexHtml = src('../index.html');

const mediaStart = css.indexOf('@media (orientation: landscape) and (max-height: 500px)');
const landscapeCss = mediaStart >= 0 ? css.slice(mediaStart) : '';
const px = (pattern: RegExp, fallback: number) => {
  const match = landscapeCss.match(pattern);
  return match ? Number(match[1]) : fallback;
};

// ---------- A. BEFORE repro: portrait stack cannot fit short landscape ----------
// Class-derived loading height: shell py-6 (48) + kicker/mb (28) +
// sm:text-7xl title at leading-tight (90) + divider (20) + description
// (36) + card mt-7 (28) + card padding (40) + loading header (32) +
// progress (24) + five steps/gaps (132) + footer (32) = 510px before
// any browser chrome or safe-area loss. (Conservative: Arabic line boxes
// and wrapped timeout notes only add height.)
const beforeLoadingH = 48 + 28 + 90 + 20 + 36 + 28 + 2 + 40 + 32 + 24 + 16 + 100 + 32 + 32;
for (const [label, height] of [
  ['568x320', 320],
  ['640x360', 360],
  ['740x360', 360],
  ['844x390', 390],
  ['932x430', 430],
] as const) {
  check(
    `A BEFORE loading stack overflows ${label} (owner screenshot repro)`,
    beforeLoadingH > height,
    `model ${beforeLoadingH}px vs viewport ${height}px`,
  );
}
check(
  'A BEFORE root cause present in base classes: max-w-md column + overflow-y-auto + sm:text-7xl',
  entry.includes('max-w-md flex-col') &&
    entry.includes('overflow-y-auto') &&
    entry.includes('sm:text-7xl'),
);

// ---------- B. Shared shell hooks: every entry state uses one composition ----------
for (const hook of [
  'entry-shell',
  'entry-brand',
  'entry-kicker',
  'entry-title',
  'entry-divider',
  'entry-tagline',
  'entry-card',
  'entry-footer',
  'entry-state-loading',
  'entry-state-classifying',
  'entry-state-naming',
  'entry-state-returning',
  'entry-state-welcome',
  'entry-name-fields',
  'entry-action-row',
  'entry-welcome-actions',
  'entry-feature-list',
  'entry-redirect-warning',
  'entry-auth-error',
  'entry-welcome-copy',
  'entry-google-note',
]) {
  check(`B shared entry hook present: ${hook}`, entry.includes(hook));
}
for (const text of [
  'مملكتك تستيقظ لاستقبالك…',
  'جارٍ فتح حسابك…',
  'حسابك جاهز — سمِّ مملكتك',
  'أهلاً بعودتك',
  'أهلاً بك في نور الشعب',
  'إنشاء حساب جديد',
  'عندي حساب — تسجيل الدخول',
  'اللعب كضيف — الحفظ على هذا الجهاز فقط',
]) {
  check(`B real entry text preserved: ${text}`, entry.includes(text));
}

// ---------- C. Landscape composition is native, bounded and safe-area aware ----------
check(
  'C short-landscape media query exists (orientation + max-height, portrait untouched)',
  mediaStart >= 0,
);
check(
  'C shell becomes a two-column grid, not a shrunk portrait column',
  /\.entry-shell\s*\{[^}]*display:\s*grid;[^}]*grid-template-columns:\s*minmax\(0,\s*0\.62fr\)\s*minmax\(0,\s*1\.38fr\);/s.test(
    landscapeCss,
  ),
);
check(
  'C shell is viewport-bounded with safe-area-aware padding',
  /\.entry-shell\s*\{[^}]*height:\s*100%;[^}]*max-height:\s*100%;[^}]*padding:\s*max\(10px,\s*env\(safe-area-inset-top\)\)\s*max\(16px,\s*env\(safe-area-inset-right\)\)\s*max\(10px,\s*env\(safe-area-inset-bottom\)\)\s*max\(16px,\s*env\(safe-area-inset-left\)\);/s.test(
    landscapeCss,
  ),
);
check(
  'C safe-area honesty: viewport-fit still absent, so env() insets remain inert (not claimed as device proof)',
  !indexHtml.includes('viewport-fit=cover'),
);
check(
  'C brand and card occupy separate columns; footer stays with brand',
  /\.entry-brand\s*\{[^}]*grid-column:\s*1;[^}]*grid-row:\s*1;/s.test(landscapeCss) &&
    /\.entry-card\s*\{[^}]*grid-column:\s*2;[^}]*grid-row:\s*1\s*\/\s*span\s*3;[^}]*margin-top:\s*0;/s.test(
      landscapeCss,
    ) &&
    /\.entry-loading-story-start\s*\{[^}]*grid-column:\s*1;[^}]*grid-row:\s*2;[^}]*margin-top:\s*0;/s.test(
      landscapeCss,
    ) &&
    /\.entry-footer\s*\{[^}]*grid-column:\s*1;[^}]*grid-row:\s*3;/s.test(landscapeCss),
);
check(
  'C title scales from viewport height in landscape (width no longer enlarges it)',
  /\.entry-title\s*\{[^}]*font-size:\s*clamp\(2\.25rem,\s*11vh,\s*3\.5rem\);[^}]*line-height:\s*1\.05;/s.test(
    landscapeCss,
  ),
);
check(
  'C card is height-bounded; emergency scroll remains only as an accessibility fallback',
  /\.entry-card\s*\{[^}]*max-height:\s*100%;[^}]*overflow-y:\s*auto;[^}]*scrollbar-width:\s*thin;/s.test(
    landscapeCss,
  ),
);
check(
  'C state actions and naming fields use landscape rows',
  /\.entry-action-row,\s*\.entry-welcome-actions\s*\{[^}]*display:\s*grid;[^}]*grid-template-columns:\s*repeat\(2,\s*minmax\(0,\s*1fr\)\);/s.test(
    landscapeCss,
  ) &&
    /\.entry-name-fields\s*\{[^}]*display:\s*grid;[^}]*grid-template-columns:\s*repeat\(2,\s*minmax\(0,\s*1fr\)\);/s.test(
      landscapeCss,
    ),
);
check(
  'C touch targets stay clear: landscape buttons and inputs at least 44px',
  /\.entry-card button,\s*\.entry-card input\s*\{[^}]*min-height:\s*44px;/s.test(landscapeCss),
);
check(
  'C exceptional warning/error prioritises actions over secondary feature copy',
  /\.entry-state-welcome:has\(\.entry-redirect-warning\) \.entry-feature-list,\s*\.entry-state-welcome:has\(\.entry-auth-error\) \.entry-feature-list\s*\{[^}]*display:\s*none;/s.test(
    landscapeCss,
  ),
);
check(
  'C long account identity wraps instead of widening the card',
  /\.entry-state-returning\s*\{[^}]*overflow-wrap:\s*anywhere;/s.test(landscapeCss),
);

check(
  'C Tailwind space-y logical margins are fully reset in landscape lists',
  /\.entry-feature-list li,\s*\.entry-state-loading li\s*\{[^}]*margin-block:\s*0;/s.test(landscapeCss),
);
check(
  'C feature icons shrink with their landscape line box',
  /\.entry-feature-list svg\s*\{[^}]*width:\s*18px;[^}]*height:\s*18px;/s.test(landscapeCss),
);
check(
  'C redirect warning replaces secondary welcome copy as well as features',
  /\.entry-state-welcome:has\(\.entry-redirect-warning\) \.entry-welcome-copy\s*\{[^}]*display:\s*none;/s.test(
    landscapeCss,
  ),
);
check(
  'C very short landscape (<=340px) gets a further native compression',
  landscapeCss.includes('@media (max-height: 340px)') &&
    /@media \(max-height: 340px\)[\s\S]*\.entry-card\s*\{[^}]*padding:\s*12px;/s.test(landscapeCss),
);

check(
  'C redirect state drops the Google note and spans guest action full width',
  /\.entry-state-welcome:has\(\.entry-redirect-warning\) \.entry-google-note\s*\{[^}]*display:\s*none;/s.test(landscapeCss) &&
    /\.entry-state-welcome:has\(\.entry-redirect-warning\) \.entry-welcome-actions button:last-child\s*\{[^}]*grid-column:\s*1\s*\/\s*-1;/s.test(landscapeCss),
);
// ---------- D. AFTER geometry: all shared states fit realistic landscape ----------
// Values below are parsed from the shipped landscape CSS where practical;
// text line boxes are conservative Arabic estimates at the shipped sizes.
const shellPadY = px(/\.entry-shell\s*\{[^}]*padding:\s*max\((\d+)px,/s, 999);
const shellPadX = px(
  /\.entry-shell\s*\{[^}]*max\((\d+)px,\s*env\(safe-area-inset-right\)\)/s,
  999,
);
const gridGap = (() => {
  const match = landscapeCss.match(/\.entry-shell\s*\{[^}]*gap:\s*\d+px\s+(\d+)px;/s);
  return match ? Number(match[1]) : 999;
})();
const cardPad = px(/\.entry-card\s*\{[^}]*padding:\s*(\d+)px;/s, 999);
const actionGap = px(/\.entry-action-row,\s*\.entry-welcome-actions\s*\{[^}]*gap:\s*(\d+)px;/s, 999);

function columns(viewportW: number) {
  const shellW = Math.min(viewportW, 920);
  const contentW = shellW - shellPadX * 2;
  const available = contentW - gridGap;
  // minmax(0,.62fr) minmax(0,1.38fr): pure fr split, so narrower
  // split-screen widths compress instead of hard-clipping at a minimum.
  const brand = (available * 0.62) / 2;
  const card = (available * 1.38) / 2;
  return { shellW, contentW, brand, card };
}

function brandHeight(viewportH: number, brandW: number) {
  const titleFont = Math.min(56, Math.max(36, viewportH * 0.11));
  // Text-width estimates from the owner screenshot / shipped font sizes:
  // title ~5.56em wide, kicker ~190px at 13px, tagline ~300px at 14px,
  // footer ~260px at 11px. Lines are derived, never threshold-invented.
  const titleLines = Math.ceil((titleFont * 5.56) / brandW);
  const kickerLines = Math.ceil(190 / brandW);
  const taglineLines = Math.ceil(300 / brandW);
  const footerLines = Math.ceil(260 / brandW);
  return (
    kickerLines * 18 +
    4 +
    titleLines * titleFont * 1.05 +
    8 +
    8 + // divider + margins
    6 +
    taglineLines * 19 +
    8 +
    footerLines * 16
  );
}

// Conservative card heights including the 2px border, actual line boxes,
// 18px feature icons, wrapped paired-button labels and exceptional
// variants. At <=340px height the shipped sub-media compresses padding,
// copy and list rows (buttons keep the 44px touch floor; wrapped labels
// are modelled at 52px). Redirect hides feature list AND welcome copy;
// auth error hides the feature list.
function cardHeightsFor(viewportW: number, viewportH: number): Record<string, number> {
  const compact = viewportH <= 340;
  const pad = compact ? 12 : cardPad;
  const frame = pad * 2 + 2;
  const heading = compact ? 22 : 24;
  const copy = compact ? 4 + 34 : 6 + 38;
  const actionRow = viewportW <= 640 ? 52 : 48;
  const welcomeSecondRow = viewportW <= 568 ? 56 : viewportW <= 640 ? 52 : 44;
  const featureList = compact ? 8 + 3 * 16 + 2 * 4 : 10 + 3 * 18 + 2 * 6;
  const error = compact ? 8 + 32 : 8 + 36; // margin + two wrapped lines
  const redirect = compact ? 8 + 78 : 10 + 88; // 4 lines + padding/border
  return {
    loading: frame + 32 + 24 + 10 + 5 * 18 + 4 * 4,
    loadingTimeoutNotes: frame + 32 + 24 + 10 + 5 * 36 + 4 * 4,
    classifying: frame + heading + copy + 10 + actionRow,
    classifyingError: frame + heading + copy + 10 + actionRow + error,
    naming: frame + heading + copy + 10 + 18 + 4 + 44 + 10 + actionRow,
    namingError: frame + heading + copy + 10 + 18 + 4 + 44 + 10 + actionRow + error,
    returning: frame + heading + 4 + 18 + copy + 10 + actionRow,
    returningLongIdentity: frame + heading * 2 + 4 + 36 + copy + 10 + actionRow,
    welcome: frame + heading + copy + featureList + 10 + actionRow + 8 + welcomeSecondRow,
    welcomeError: frame + heading + copy + 10 + actionRow + 8 + welcomeSecondRow + error,
    welcomeRedirect: frame + heading + redirect + 10 + actionRow + 8 + 44,
    welcomeRedirectError:
      frame + heading + redirect + 10 + actionRow + 8 + 44 + error,
    welcomeLocal: frame + heading + copy + featureList + 10 + 38 + 10 + 48,
  };
}

for (const [label, w, h] of [
  ['568x320', 568, 320],
  ['640x360', 640, 360],
  ['740x360', 740, 360],
  ['844x390', 844, 390],
  ['932x430', 932, 430],
  ['1024x480', 1024, 480],
] as const) {
  const { contentW, brand, card } = columns(w);
  check(
    `D ${label} columns fit width (brand ${brand.toFixed(0)} + gap ${gridGap} + card ${card.toFixed(0)} <= ${contentW})`,
    brand + gridGap + card <= contentW + 0.5 && card >= 340,
  );
  const availableH = h - shellPadY * 2;
  check(
    `D ${label} brand/title/tagline/footer fit height`,
    brandHeight(h, brand) <= availableH,
    `brand ${brandHeight(h, brand).toFixed(1)} vs available ${availableH}`,
  );
  for (const [state, height] of Object.entries(cardHeightsFor(w, h))) {
    check(
      `D ${label} ${state} card fits without scroll`,
      height <= availableH,
      `card ${height} vs available ${availableH}`,
    );
  }
  const actionW = (card - cardPad * 2 - actionGap) / 2;
  check(
    `D ${label} paired action width remains tappable/readable`,
    actionW >= 150,
    `action ${actionW.toFixed(1)}px`,
  );
}

// ---------- E. Portrait/desktop and behaviour law preserved ----------
check(
  'E portrait shell classes preserved (column, max-w-md, py-6)',
  entry.includes('flex max-h-full w-full max-w-md flex-col items-center overflow-y-auto px-5 py-6'),
);
check(
  'E portrait title scale preserved outside short landscape',
  entry.includes('text-6xl') && entry.includes('sm:text-7xl'),
);
check(
  'E landscape rules are height-bounded, so tall desktop landscape is not recomposed',
  css.slice(0, mediaStart).includes('.entry-shell') === false &&
    css.includes('@media (orientation: landscape) and (max-height: 500px)'),
);
const googleButtons = [...entry.matchAll(/onClick=\{handleGoogle\}/g)].length;
const signOutButtons = [...entry.matchAll(/onClick=\{handleSignOut\}/g)].length;
const markedAuth = [...entry.matchAll(/data-no-fullscreen="true"[\s\S]{0,180}?onClick=\{(?:handleGoogle|handleSignOut)\}/g)].length;
check(
  'E every Google/sign-out tap remains excluded from fullscreen gesture',
  googleButtons === 2 && signOutButtons === 2 && markedAuth === googleButtons + signOutButtons,
  `google=${googleButtons} signOut=${signOutButtons} marked=${markedAuth}`,
);
check(
  'E entry buttons still call the same handlers (no sign-in/fullscreen rewiring)',
  entry.includes('onClick={enterKingdom}') &&
    entry.includes('onClick={submitIdentity}') &&
    entry.includes('installFirstTapFullscreen'),
);

console.log(`\nentry-landscape: ${passed} passed, ${failed} failed`);
process.exit(failed > 0 ? 1 : 0);
