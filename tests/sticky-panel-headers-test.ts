/**
 * Sticky panel headers (owner live defect, 2026-12-06): when any list or
 * panel was opened and scrolled, its header — title + close (X) — scrolled
 * away and disappeared with the content, so the player lost the title and
 * the close button mid-scroll.
 *
 * The fix law pinned here: EVERY scrollable panel in the game carries the
 * shared sticky-header pattern from src/index.css —
 *   - `.panel-pinned-header`: the header is a NON-scrolling flex sibling
 *     above the panel's own scroll body (flex-column panels), or
 *   - `.panel-sticky-header`: the header lives inside the scroll region
 *     (the Inspector's swappable bodies) and sticks to its top with a
 *     solid parchment backdrop.
 * In both patterns the close control sits INSIDE the pinned header, so it
 * stays reachable at any scroll position.
 *
 * Source-scan style, following the repo's existing UI suites
 * (causes-ui-test F, ux-element9-test A): the assertions read the real
 * component sources and pin the wiring. On pristine 0bf88cf none of the
 * shared classes exist and five panels scroll their headers away, so
 * this suite fails there and passes after the fix.
 *
 * Run: bun tests/sticky-panel-headers-test.ts
 */
import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';

const ROOT = join(fileURLToPath(new URL('..', import.meta.url)), 'repo');
const read = (p: string) => readFileSync(join(ROOT, p), 'utf8');

let passed = 0;
let failed = 0;
const failures: string[] = [];
function check(name: string, cond: boolean, detail = '') {
  if (cond) {
    passed++;
    console.log(`PASS  ${name}`);
  } else {
    failed++;
    failures.push(name);
    console.log(`FAIL  ${name} ${detail}`);
  }
}

/** Slice one exported component's source out of a multi-component file. */
function slice(src: string, startMarker: string, endMarker?: string): string {
  const start = src.indexOf(startMarker);
  if (start < 0) return '';
  if (!endMarker) return src.slice(start);
  const end = src.indexOf(endMarker, start + startMarker.length);
  return end < 0 ? src.slice(start) : src.slice(start, end);
}

/**
 * A "sibling-pinned" panel: the header element carries
 * .panel-pinned-header, the close control is inside that header, and the
 * panel's vertical scroll region starts only AFTER the header (so the
 * header can never be scrolled away).
 */
function checkSiblingPanel(
  label: string,
  src: string,
  closeMarker: string,
  opts: { scrollRegion?: boolean } = {}
) {
  const headerIdx = src.indexOf('panel-pinned-header');
  check(`${label}: header carries .panel-pinned-header`, headerIdx >= 0);
  if (headerIdx < 0) return;
  const scrollIdx = src.indexOf('overflow-y-auto', headerIdx);
  if (opts.scrollRegion !== false) {
    check(
      `${label}: a scroll region exists below the pinned header`,
      scrollIdx > headerIdx
    );
  }
  const headerBlock = src.slice(
    headerIdx,
    scrollIdx > headerIdx ? scrollIdx : headerIdx + 1600
  );
  check(
    `${label}: close control is inside the pinned header`,
    headerBlock.includes(closeMarker) && headerBlock.includes('<X')
  );
}

/**
 * A "sticky-in-scroll" header (Inspector bodies): the header element
 * carries .panel-sticky-header and the close control is inside it.
 */
function checkStickyHeader(label: string, src: string, closeMarker: string) {
  const headerIdx = src.indexOf('panel-sticky-header');
  check(`${label}: header carries .panel-sticky-header`, headerIdx >= 0);
  if (headerIdx < 0) return;
  const headerBlock = src.slice(headerIdx, headerIdx + 1600);
  check(
    `${label}: close control is inside the sticky header`,
    headerBlock.includes(closeMarker) && headerBlock.includes('<X')
  );
}

// ---------- The shared pattern itself ----------
{
  const css = read('src/index.css');
  const pinned = css.slice(css.indexOf('.panel-pinned-header'));
  check(
    'CSS: .panel-pinned-header pins via flex-shrink: 0',
    pinned.includes('flex-shrink: 0')
  );
  const sticky = css.slice(css.indexOf('.panel-sticky-header'));
  check(
    'CSS: .panel-sticky-header uses position: sticky at top: 0',
    sticky.includes('position: sticky') && sticky.includes('top: 0')
  );
  check(
    'CSS: .panel-sticky-header has a solid backdrop (no text showing through)',
    /background-color:\s*#[0-9A-Fa-f]{6}/.test(sticky)
  );
}

// ---------- Panels already built as flex-column siblings ----------
checkSiblingPanel('AdvisorOverlay (المستشار)', read('src/components/AdvisorOverlay.tsx'), 'onClick={onClose}');
checkSiblingPanel('BankOverlay (البنك)', read('src/components/BankOverlay.tsx'), 'onClick={onClose}');
checkSiblingPanel('EmbassyOverlay (السفارات)', read('src/components/EmbassyOverlay.tsx'), 'onClick={onClose}');
checkSiblingPanel('MarketOverlay (السوق العالمي)', read('src/components/MarketOverlay.tsx'), 'onClick={onClose}');
checkSiblingPanel('PalaceOfficesOverlay (الدواوين + متجر حزم المظهر)', read('src/components/PalaceOfficesOverlay.tsx'), 'onClick={onClose}');
checkSiblingPanel('DevNewsPanel (الإشعارات)', read('src/components/DevNewsPanel.tsx'), 'onClick={onClose}');
checkSiblingPanel('StockOverlay (المخزون)', read('src/components/StockOverlay.tsx'), 'onClick={onClose}');
checkSiblingPanel('SharedWorldOverlay (العالم المشترك)', read('src/components/SharedWorldOverlay.tsx'), 'onClick={onClose}');
// The world map has no internal scroll region (fixed canvas + info card);
// its header must still be a pinned sibling above them.
checkSiblingPanel('WorldMapOverlay (خريطة العالم)', read('src/components/WorldMapOverlay.tsx'), 'onClick={onClose}', { scrollRegion: false });

// Bourse (world market modal) — sliced out of Modals.tsx.
{
  const modals = read('src/components/Modals.tsx');
  const bourse = slice(modals, 'export function BourseModal', 'export function Level2CelebrationModal');
  check('BourseModal: component found', bourse.length > 0);
  checkSiblingPanel('BourseModal (البورصة)', bourse, 'onClick={onClose}');
}

// ---------- Panels whose header scrolled away on pristine ----------
{
  // Settings: the whole panel was the scroll container.
  const modals = read('src/components/Modals.tsx');
  const settings = slice(modals, 'export function SettingsModal');
  check('SettingsModal: component found', settings.length > 0);
  check(
    'SettingsModal: panel root no longer scrolls as a whole',
    !settings.includes('max-h-[92dvh] overflow-y-auto')
  );
  checkSiblingPanel('SettingsModal (الإعدادات)', settings, 'onClick={onClose}');
}
{
  // Away report: the whole panel scrolled and there was no close X at all.
  const away = read('src/components/AwayReport.tsx');
  check(
    'AwayReport: panel root no longer scrolls as a whole',
    !away.includes('max-h-[85dvh] overflow-y-auto')
  );
  checkSiblingPanel('AwayReport (تقرير الغياب)', away, 'onClick={onClose}');
}
{
  // Objectives: the whole section scrolled; it had no close control —
  // the pinned header now carries an X wired to the existing onToggle.
  const objectives = read('src/components/Objectives.tsx');
  const card = slice(objectives, 'const card = isOpen');
  check(
    'Objectives: section no longer scrolls as a whole',
    !card.includes('max-h-[calc(100dvh-160px)] overflow-y-auto')
  );
  checkSiblingPanel('Objectives (الأهداف)', card, 'onClick={onToggle}');
}
{
  // Province panel (الولايات): same whole-section scroll defect.
  const province = read('src/components/ProvincePanel.tsx');
  const panel = slice(province, 'export function ProvincePanel(');
  check('ProvincePanel: component found', panel.length > 0);
  check(
    'ProvincePanel: section no longer scrolls as a whole',
    !panel.includes('max-h-[calc(100dvh-160px)] overflow-y-auto')
  );
  checkSiblingPanel('ProvincePanel (الولايات)', panel, 'onClick={onToggle}');
}
{
  // BuildDock: BOTH the desktop slide-out panel and the mobile bottom
  // sheet carry the pinned header above their theme-card scroll region.
  const dock = read('src/components/BuildDock.tsx');
  const count = dock.split('panel-pinned-header').length - 1;
  check('BuildDock: both build panels carry .panel-pinned-header', count >= 2, `found ${count}`);
  const first = dock.indexOf('panel-pinned-header');
  const second = dock.indexOf('panel-pinned-header', first + 1);
  for (const [label, idx] of [['desktop', first], ['mobile', second]] as const) {
    if (idx < 0) continue;
    const scrollIdx = dock.indexOf('overflow-y-auto', idx);
    const block = dock.slice(idx, scrollIdx > idx ? scrollIdx : idx + 1600);
    check(
      `BuildDock ${label}: close control is inside the pinned header`,
      block.includes('onToggleCategory(null)') && block.includes('<X')
    );
  }
}

// ---------- Inspector: headers inside the scroll region stick ----------
{
  const inspector = read('src/components/Inspector.tsx');
  const count = inspector.split('panel-sticky-header').length - 1;
  check(
    'Inspector: kingdom-summary and building headers carry .panel-sticky-header',
    count >= 2,
    `found ${count}`
  );
  const summary = slice(inspector, 'const renderKingdomSummary', 'const renderBody');
  checkStickyHeader('Inspector kingdom summary (ملخص المملكة)', summary, 'onClick={onClose}');
  const cubeHeader = slice(inspector, 'if (selectedCube)', 'renderNeutralCube(selectedCube)');
  checkStickyHeader('Inspector building panel (لوحة المبنى)', cubeHeader, 'onClick={onClose}');
  // The citizen card is the Inspector's third body; its header sticks too.
  checkStickyHeader('CitizenCard (بطاقة المواطن)', read('src/components/CitizenCard.tsx'), 'onClick={onClose}');
}

console.log(`\n${passed} passed, ${failed} failed`);
if (failed > 0) {
  console.log(`Failures: ${failures.join(' | ')}`);
  process.exit(1);
}
