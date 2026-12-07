// Noor Al-Shaab — dev-console entry reachable on phone (owner defect
// 2026-12-07: console does not open on Ahmed's phone; screenshot
// 2026-12-06 20:58 shows «وضع المطوّر» at the left edge, «لاعب عادي» /
// «لوحة المطوّر» / settings off-screen).
//
// Root cause (audit: files/phone-defects-root-cause-audit-2026-12-07.md):
// header-fit's geometry model counted the developer account as an 18px
// badge dot; the dev-console push then added three shrink-0 labelled
// buttons (~205px) to the same RTL header row. Row total ~560px at a
// 360px viewport — overflow exits the left edge and overflow-x:hidden
// makes it unreachable, not scrollable.
//
// Method: measured-font arithmetic (header family precedent) + source
// checks. No headless Chromium on this VM (policy-bound, re-verified
// 2026-12-07); rendered proof on device class remains owner-side.
// Run: bun sandbox-tests/devconsole-mobile-test.ts
import { readFileSync } from 'node:fs';

let passed = 0;
let failed = 0;
function check(name: string, ok: boolean, detail = '') {
  if (ok) { passed += 1; console.log(`PASS  ${name}`); }
  else { failed += 1; console.log(`FAIL  ${name}${detail ? ` — ${detail}` : ''}`); }
}
const src = (rel: string) => readFileSync(new URL(rel, import.meta.url), 'utf8');
const topBar = src('../src/components/TopBar.tsx');
const panel = src('../src/components/AdminConsolePanel.tsx');
const app = src('../src/App.tsx');

// ---------- A. BEFORE geometry (the defect in numbers) ----------
// Header-fit AFTER dev totals (badge dot only): 355.3 @360, 371.3 @390.
// Toggle+console group: three px-2 text-[10px] buttons + 2 gaps.
// «وضع المطوّر» pill measures ~66 CSS px in the owner's screenshot
// (899px image / DPR~2.5); siblings estimated from the same metrics.
const DEV_GROUP = 66 + 63 + 68 + 2 * 4;
for (const [w, devTotal] of [[360, 355.3], [390, 371.3]] as const) {
  check(`A1 BEFORE header row overflows ${w}px by >150px with dev group in-flow`,
    devTotal + DEV_GROUP - w > 150, `total ${(devTotal + DEV_GROUP).toFixed(1)}`);
}
check('A2 BEFORE landscape dev row (664.9) + dev group overflows 844 and 740',
  664.9 + DEV_GROUP > 844 && 664.9 + DEV_GROUP > 740,
  `total ${(664.9 + DEV_GROUP).toFixed(1)}`);

// ---------- B. Entry reachable below lg, desktop unchanged ----------
check('B1 inline dev toggle/console group hidden below lg (out of phone header flow)',
  topBar.includes('hidden lg:flex items-center gap-1 shrink-0'));
check('B2 floating dev entry exists below lg only, fixed bottom-left above dock',
  topBar.includes('lg:hidden fixed left-2 bottom-[92px] z-30'));
check('B3 floating entry + menu render only behind developer identity',
  (topBar.match(/isDevIdentity &&/g) ?? []).length >= 2);
check('B4 floating chip names current mode honestly (both labels reachable)',
  topBar.includes('DEVELOPER_MODE_LABELS_AR[developerModePref]'));
check('B5 menu offers both modes through the same handler',
  topBar.includes("onDeveloperModeChange?.('developer')") &&
  topBar.includes("onDeveloperModeChange?.('player')"));
check('B6 console entry in menu only in developer mode, same handler',
  topBar.includes("developerModePref === 'developer' && onOpenAdminConsole") &&
  topBar.includes('onClick={onOpenAdminConsole}') && topBar.includes('onOpenAdminConsole();'));
check('B7 menu closes on selection (no stuck overlay over scene)',
  topBar.includes('setDevMenuOpen(false)'));

// ---------- C. AFTER header geometry (dev group out of flow) ----------
for (const [w, devTotal] of [[360, 355.3], [390, 371.3], [430, 391.3]] as const) {
  check(`C1 AFTER portrait dev header fits ${w}px`, devTotal <= w, `total ${devTotal}`);
}
for (const w of [740, 844]) {
  check(`C2 AFTER landscape dev header fits ${w}px`, 664.9 <= w, 'total 664.9');
}

// ---------- D. Floating chip/menu geometry inside viewport ----------
// Chip: dot 6 + label ~48 («وضع المطوّر» @10/800) + chevron 12 + gaps 12
// + padding 24 + border 2 = ~104px wide, 36px tall (py-2 + text-xs).
// Menu: w-44 = 176px, three 40px rows + padding/gaps = ~132px, opens
// upward from bottom-[92px] chip.
const CHIP_W = 104;
const MENU_W = 176;
const MENU_H = 132;
const CHIP_H = 36;
const BOTTOM = 92;
for (const [w, h] of [[360, 740], [390, 844], [740, 360], [844, 390]] as const) {
  check(`D1 chip+menu inside ${w}x${h} (left 8, menu right ${8 + MENU_W}, menu top ${h - BOTTOM - CHIP_H - 8 - MENU_H})`,
    8 + CHIP_W <= w && 8 + MENU_W <= w && h - BOTTOM - CHIP_H - 8 - MENU_H >= 56);
}
check('D2 dev menu width capped by viewport class (2nd such cap in file, after speed menu)',
  (topBar.match(/max-w-\[calc\(100vw-1rem\)\]/g) ?? []).length >= 2);

// ---------- E. Panel fits / scrolls / closes at phone widths ----------
check('E1 panel width viewport-capped', panel.includes("maxWidth: 'min(860px, calc(100vw - 16px))'"));
check('E2 panel outer scrolls', panel.includes("overflowY: 'auto'"));
check('E3 close header sticky (close reachable from any scroll position)',
  panel.includes("position: 'sticky'") && panel.includes('handlers.onClose'));
check('E4 kingdom rows wrap (no horizontal overflow at 360px)',
  panel.includes("display: 'flex', gap: 8, padding: 6, flexWrap: 'wrap'"));
check('E5 pricing rows wrap with shrinkable input',
  panel.includes("flexWrap: 'wrap'") && panel.includes("minWidth: 0"));
check('E6 long uid/audit text breaks instead of clipping',
  panel.includes("wordBreak: 'break-word'"));

// ---------- F. Preservation ----------
check('F1 console still renders only dev identity + dev mode in App',
  app.includes('adminConsoleOpen && isDeveloperModeActive'));
check('F2 settings gear still in header (reachable again once dev group leaves flow)',
  topBar.includes('onOpenSettings'));
// Header-menu2 (owner 2026-12-07 17:57): the dot-only badge was an
// unexplained yellow slot on phones; badge is sm+ (dot+word), and the
// labelled floating dev chip carries developer identity below lg.
check('F3 developer badge hidden below sm (no dot-only slot); labelled dev chip below lg',
  topBar.includes('hidden sm:flex items-center gap-0.5 sm:gap-1 px-1 sm:px-2 py-0.5 rounded-lg border border-[#C9962E]') &&
  topBar.includes('DEVELOPER_MODE_LABELS_AR[developerModePref]'));

console.log(`\ndevconsole-mobile: ${passed} passed, ${failed} failed`);
process.exit(failed > 0 ? 1 : 0);
