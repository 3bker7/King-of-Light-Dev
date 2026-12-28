// V3.2179 — level-2 celebration modal lacked dialog
// semantics (renumbered above parallel V3.2178 entry
// dialogs, files synced literally). On V3.2177 it is a real
// modal: full-screen backdrop with no outside close,
// only exit is the 44px «متابعة الحكم» button, visible
// heading «تهانينا! وصلت إلى المستوى 2» — yet the
// panel had no role="dialog", no aria-modal and no
// aria-label, unlike every sibling backdrop dialog
// (bourse/settings in this same file included).
// A screen reader never announced the dialog opening
// and did not treat the background as blocked.
// Choice recorded (take-the-most-suitable, احمد
// absent): Level2 before Level3 (same size, real
// unlock first); three attributes only, sibling
// pattern verbatim — no behaviour, layout, visible
// text, economy, Firebase or public change. Focus
// trap stays out of scope: no sibling has one either.
// Tutorial glow: level step targets «للمستوى التالي»
// and «اضغط تفاصيل المستوى»; the panel name contains
// neither and neither contains it, and no -used flag
// latches on this panel.
import { readFileSync } from 'node:fs';
import { GAME_VERSION } from '../src/game/updateGuard';
let pass = 0, fail = 0;
const ok = (n: string, c: boolean, d = '') => {
  c ? pass++ : fail++;
  console.log(`${c ? 'PASS' : 'FAIL'} ${n}${c ? '' : ' ' + d}`);
};
ok('version at least V3.2179', Number(GAME_VERSION.replace('V3.', '')) >= 2179, GAME_VERSION);
const runTests = readFileSync('scripts/run-tests.mjs', 'utf8');
ok('guard in curated list',
  runTests.includes(
    "'tests/v32179-level2-dialog-aria-test.ts'"));
const modals = readFileSync('src/components/Modals.tsx', 'utf8');
const fnAt = modals.indexOf('export function Level2CelebrationModal');
ok('level2 modal found', fnAt >= 0);
const panelAt = modals.indexOf('max-w-md max-h-[92dvh]', fnAt);
const panelTag = modals.slice(
  modals.lastIndexOf('<div', panelAt), panelAt + 320);
ok('level2 panel role dialog',
  panelTag.includes('role="dialog"'), panelTag);
ok('level2 panel aria-modal true',
  panelTag.includes('aria-modal="true"'), panelTag);
ok('level2 panel named by level2 title',
  panelTag.includes(
    'aria-label={STRINGS.modals.level2Title}'), panelTag);
const strings = readFileSync('src/game/strings.ts', 'utf8');
ok('level2 title stands',
  strings.includes(
    "level2Title: 'تهانينا! وصلت إلى المستوى 2'"));
ok('visible heading still level2 title',
  modals.includes('{STRINGS.modals.level2Title}\n          </h2>'));
ok('backdrop has no outside close, exit is continue',
  modals.includes('fixed inset-0 z-50 flex items-center ' +
    'justify-center p-4 bg-black/55') &&
  modals.includes('{STRINGS.modals.continuePlay}'));
ok('continue button 44px target stands',
  modals.includes('min-h-11 w-full py-2.5 px-4 rounded-xl'));
// Sibling pattern the fix mirrors, still standing.
for (const f of ['MarketOverlay', 'EmbassyOverlay', 'BankOverlay',
  'WorldMapOverlay', 'DesignsStoreOverlay', 'AdvisorOverlay',
  'StockOverlay', 'SharedWorldOverlay']) {
  const src = readFileSync(`src/components/${f}.tsx`, 'utf8');
  ok(`${f} sibling dialog semantics stand`,
    src.includes('role="dialog"') &&
    src.includes('aria-modal="true"'));
}
ok('bourse/settings siblings in same file stand',
  modals.includes('aria-label={STRINGS.bourse.title}') &&
  modals.includes('aria-label={STRINGS.modals.settingsTitle}'));
// Tutorial glow: panel name vs level-step targets.
const tutorial = readFileSync('src/game/tutorial.ts', 'utf8');
ok('level step targets as analysed',
  tutorial.includes("targetAr: 'للمستوى التالي'") &&
  tutorial.includes("useTargetAr: 'اضغط تفاصيل المستوى'"));
const name = 'تهانينا! وصلت إلى المستوى 2';
ok('panel name no glow intersection either way',
  !name.includes('للمستوى التالي') &&
  !'للمستوى التالي'.includes(name) &&
  !name.includes('اضغط تفاصيل المستوى') &&
  !'اضغط تفاصيل المستوى'.includes(name));
const app = readFileSync('src/App.tsx', 'utf8');
ok('level2 mount conditional on open state',
  app.includes('{showLevel2Modal && (') &&
  app.includes('<Level2CelebrationModal'));
// Geometry 390x844 from proven classes: backdrop p-4
// (16px each side), panel w-full max-w-md (448 cap),
// max-h-[92dvh], centred items-center justify-center.
const panelW = Math.min(390 - 32, 448);
const panelMaxH = Math.floor(0.92 * 844);
ok('390x844 panel width 358 inside screen, no overflow',
  panelW === 358 && modals.includes('w-full max-w-md') &&
  modals.includes('p-4 bg-black/55'));
ok('390x844 panel max height under viewport, centred',
  panelMaxH === 776 && panelMaxH < 844 &&
  modals.includes('items-center justify-center') &&
  modals.includes('max-h-[92dvh]'));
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
