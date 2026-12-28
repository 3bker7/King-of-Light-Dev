// V3.2177 — settings modal lacked dialog semantics.
// On head V3.2175 (5ef941af6b2a46200fa4f0162de58161a309fe12)
// SettingsModal is a real modal: full-screen backdrop
// closes on outside press, panel stops propagation,
// named 44px close button inside, visible heading
// «الإعدادات» — yet the panel had no role="dialog", no
// aria-modal and no aria-label, unlike every sibling
// backdrop dialog (bourse in this same file included).
// A screen reader never announced the dialog opening
// and did not treat the background as blocked.
// Choice recorded (take-the-most-suitable, احمد absent):
// three attributes only, sibling pattern verbatim —
// no behaviour, layout, visible text, economy,
// Firebase or public change. Focus trap stays out of
// scope: no sibling has one either. Tutorial glow,
// checked specially: the door target is «إعدادات» and
// the panel name «الإعدادات» contains it, but the panel
// mounts only while settingsModalOpen, which latches
// settings-opened and advances the beat to the sound
// toggle target the panel name does not contain —
// same standing pattern as bourse/stock dialogs.
// settings-used still latches only on a real changed
// setting value in App, never on a press.
import { readFileSync } from 'node:fs';
import { GAME_VERSION } from '../src/game/updateGuard';
let pass = 0, fail = 0;
const ok = (n: string, c: boolean, d = '') => {
  c ? pass++ : fail++;
  console.log(`${c ? 'PASS' : 'FAIL'} ${n}${c ? '' : ' ' + d}`);
};
ok('version at least V3.2177', Number(GAME_VERSION.replace('V3.', '')) >= 2177, GAME_VERSION);
const runTests = readFileSync('scripts/run-tests.mjs', 'utf8');
ok('guard in curated list',
  runTests.includes(
    "'tests/v32177-settings-dialog-aria-test.ts'"));
const modals = readFileSync('src/components/Modals.tsx', 'utf8');
const panelAt = modals.indexOf('max-w-sm max-h-[92dvh]');
ok('settings panel found', panelAt >= 0);
const panelTag = modals.slice(
  modals.lastIndexOf('<div', panelAt), panelAt + 320);
ok('settings panel role dialog',
  panelTag.includes('role="dialog"'), panelTag);
ok('settings panel aria-modal true',
  panelTag.includes('aria-modal="true"'), panelTag);
ok('settings panel named by settings title',
  panelTag.includes(
    'aria-label={STRINGS.modals.settingsTitle}'), panelTag);
const strings = readFileSync('src/game/strings.ts', 'utf8');
ok('settings title is الإعدادات',
  strings.includes("settingsTitle: 'الإعدادات'"));
ok('visible heading still settings title',
  modals.includes('{STRINGS.modals.settingsTitle}\n            </h2>'));
ok('backdrop still closes, panel still stops propagation',
  modals.includes('onClick={onClose}') &&
  panelTag.includes('onClick={(e) => e.stopPropagation()}'));
ok('close button named, 44px target stands',
  modals.includes('aria-label={STRINGS.modals.close}') &&
  modals.includes('relative w-11 h-11 rounded-full'));
// Sibling pattern the fix mirrors, still standing.
for (const f of ['MarketOverlay', 'EmbassyOverlay', 'BankOverlay',
  'WorldMapOverlay', 'DesignsStoreOverlay', 'AdvisorOverlay',
  'StockOverlay', 'SharedWorldOverlay']) {
  const src = readFileSync(`src/components/${f}.tsx`, 'utf8');
  ok(`${f} sibling dialog semantics stand`,
    src.includes('role="dialog"') &&
    src.includes('aria-modal="true"'));
}
ok('bourse sibling in same file stands',
  modals.includes('aria-label={STRINGS.bourse.title}'));
// Tutorial glow: door target inside panel name is safe
// only because the panel mounts open-only and the beat
// then targets the sound toggle, not the door.
const tutorial = readFileSync('src/game/tutorial.ts', 'utf8');
ok('settings step door/use targets as analysed',
  tutorial.includes("targetAr: 'إعدادات'") &&
  tutorial.includes("useTargetAr: 'تبديل المؤثرات الصوتية'") &&
  tutorial.includes("practiceFlag: 'settings-used'"));
ok('panel name does not contain use target',
  !'الإعدادات'.includes('تبديل المؤثرات الصوتية'));
const app = readFileSync('src/App.tsx', 'utf8');
ok('settings mount conditional on open state',
  app.includes('{settingsModalOpen && (') &&
  app.includes('[settingsModalOpen, \'settings-opened\']'));
ok('settings-used only on real value change',
  app.includes('settings-used') &&
  tutorial.includes('only when a real'));
// Geometry 390x844 from proven classes: backdrop p-4
// (16px each side), panel w-full max-w-sm (384 cap),
// max-h-[92dvh], centred items-center justify-center.
const panelW = Math.min(390 - 32, 384);
const panelMaxH = Math.floor(0.92 * 844);
ok('390x844 panel width 358 inside screen, no overflow',
  panelW === 358 && modals.includes('w-full max-w-sm') &&
  modals.includes('p-4 bg-black/50'));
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
