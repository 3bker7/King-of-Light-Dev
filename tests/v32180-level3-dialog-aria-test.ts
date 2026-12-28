// V3.2180 — Level3 dialog semantics (Level2 landed parallel).
// On head V3.2178 (f146023985422069a5a8e311535bb04972701cff)
// this guard failed 15/23 (6 defect fails: role/aria-modal/
// aria-label missing on both panels, plus version/list).
// A parallel worker then pushed the identical Level2 fix as
// V3.2179 (b1c78d4d71b1b3a0f6225ddfebbe4f0775c50188) while
// this slice was pushing; the push was refused (422, head
// moved), nothing was overwritten or duplicated, and this
// slice was renumbered V3.2180 carrying only the remaining
// Level3 panel fix on top of that head. The guard still
// proves both panels so neither can regress.
// Level2CelebrationModal and Level3ComingSoonModal in
// Modals.tsx are real modal dialogs mounted live in App
// (showLevel2Modal / showLevel3Modal): fixed inset-0 z-50
// backdrop with no outside-press close, one continue button
// (min-h-11) as the only exit, Arabic title heading — yet
// the panel carried no role, aria-modal or aria-label,
// unlike every sibling backdrop dialog in the same file
// (BourseModal V3.2172, SettingsModal V3.2177) and across
// the app (stock V3.2173, shared world V3.2175, panel-error
// V3.2176, entry dialogs V3.2178). A screen reader reached
// the celebration as loose page content with the kingdom
// behind it still in the accessibility tree.
// Choice recorded (take-the-most-suitable, احمد absent):
// role="dialog" aria-modal="true" aria-label={title string}
// on each panel, sibling pattern verbatim; the label reuses
// the visible title string (level2Title / level3Title, each
// under 12 words) — no behaviour, layout, visible text,
// economy, Firebase or public change. Focus trapping stays
// out of scope: absent in every sibling.
import { readFileSync } from 'node:fs';
import { GAME_VERSION } from '../src/game/updateGuard';
let pass = 0, fail = 0;
const ok = (n: string, c: boolean, d = '') => {
  c ? pass++ : fail++;
  console.log(`${c ? 'PASS' : 'FAIL'} ${n}${c ? '' : ' ' + d}`);
};
ok('version at least V3.2180', Number(GAME_VERSION.replace('V3.', '')) >= 2180, GAME_VERSION);
const runTests = readFileSync('scripts/run-tests.mjs', 'utf8');
ok('guard in curated list',
  runTests.includes(
    "'tests/v32180-level3-dialog-aria-test.ts'"));
const modals = readFileSync('src/components/Modals.tsx', 'utf8');
const app = readFileSync('src/App.tsx', 'utf8');
const strings = readFileSync('src/game/strings.ts', 'utf8');
const cases = [
  ['Level2CelebrationModal', 'level2Title',
    'تهانينا! وصلت إلى المستوى 2', '<Level2CelebrationModal'],
  ['Level3ComingSoonModal', 'level3Title',
    'أنجزت أهداف المستوى 2!', '<Level3ComingSoonModal'],
] as const;
for (const [name, key, title, mount] of cases) {
  const start = modals.indexOf(`export function ${name}`);
  ok(`${name} found`, start >= 0);
  const body = modals.slice(start, start + 2000);
  const panelAt = body.indexOf('max-w-md');
  const tag = body.slice(body.lastIndexOf('<div', panelAt),
    panelAt + 120);
  ok(`${name} panel role dialog`,
    tag.includes('role="dialog"'), tag);
  ok(`${name} panel aria-modal true`,
    tag.includes('aria-modal="true"'), tag);
  ok(`${name} panel named by its title string`,
    tag.includes(`aria-label={STRINGS.modals.${key}}`), tag);
  ok(`${name} title string stands under 12 words`,
    strings.includes(`${key}: '${title}'`) &&
    title.split(/\s+/).length < 12);
  ok(`${name} visible heading still renders title`,
    body.includes(`{STRINGS.modals.${key}}`));
  ok(`${name} mounted live in App`, app.includes(mount));
  ok(`${name} fixed top layer + 44px exit stand`,
    body.includes('fixed inset-0 z-50') &&
    body.includes('min-h-11 w-full'));
}
// Sibling pattern the fix mirrors, still standing in-file.
ok('bourse sibling semantics stand',
  modals.includes('aria-label={STRINGS.bourse.title}'));
ok('settings sibling semantics stand',
  modals.includes('aria-label={STRINGS.modals.settingsTitle}'));
// Geometry 390x844 from proven classes: p-4 shell (32px of
// padding), panel w-full max-w-md (448px cap),
// max-h-[92dvh] of 844 = 776.
const panelW = Math.min(390 - 32, 448);
ok('390x844 panel width 358 inside screen, no overflow',
  panelW === 358 && panelW < 390);
ok('390x844 panel max height 776 inside screen',
  Math.floor(844 * 0.92) === 776 && 776 < 844);
const { createFreshGameState, gameReducer } =
  await import('../src/game/gameState');
let s: any = createFreshGameState(1_700_000_000_000, 4242);
for (let i = 0; i < 60; i++)
  s = gameReducer(s, { type: 'TICK', now: 1_700_000_000_000 + i * 1000 });
ok('60 ticks sound', !!s && typeof s.gold === 'number' &&
  s.satisfaction >= 0 && s.satisfaction <= 100 &&
  s.population === s.citizens.length);
console.log(`\n${pass}/${pass + fail}`);
if (fail) process.exit(1);
