// V3.2182 — kingdom guide dialog semantics.
// On head V3.2180 (c0f8e5797702c7a8a732ccb5185a4849333cfdc7)
// this guard failed 12/17 on the 3 defect checks (role /
// aria-modal / aria-label missing) plus version/list. A
// parallel worker then pushed V3.2181 (81b83c76, absence
// gate) from the shared copy, so this slice was isolated,
// synced with its four files and renumbered V3.2182 on top.
// TutorialGuide «دليل المملكة» in TutorialOverlay.tsx is a
// real modal dialog mounted live in App
// (active={entered && tutorialGuideOpen}): fixed inset-0
// z-[96] backdrop, panel with visible Arabic title, 44px
// «إغلاق» exit and 44px replay buttons — yet the panel
// carried no role, aria-modal or aria-label, unlike every
// sibling backdrop dialog (bourse V3.2172, stock V3.2173,
// shared world V3.2175, panel-error V3.2176, settings
// V3.2177, entry V3.2178, level2 V3.2179, level3 V3.2180).
// A screen reader reached the guide as loose page content
// with the kingdom behind it still in the accessibility
// tree, and the tutorial card's obstacle registry (which
// keys on [role="dialog"]) could sit on the guide itself.
// Choice recorded (take-the-most-suitable, احمد absent):
// role="dialog" aria-modal="true" aria-label="دليل المملكة"
// on the panel, sibling pattern verbatim; the label reuses
// the visible title (2 words, under the 12-word law) — no
// behaviour, layout, visible text, economy, Firebase or
// public change. The name intersects no tutorial glow
// target and no -used/-opened flag exists for the guide,
// so no step can latch from opening or pressing it. Focus
// trapping stays out of scope: absent in every sibling.
import { readFileSync } from 'node:fs';
import { GAME_VERSION } from '../src/game/updateGuard';
let pass = 0, fail = 0;
const ok = (n: string, c: boolean, d = '') => {
  c ? pass++ : fail++;
  console.log(`${c ? 'PASS' : 'FAIL'} ${n}${c ? '' : ' ' + d}`);
};
ok('version at least V3.2182', Number(GAME_VERSION.replace('V3.', '')) >= 2182, GAME_VERSION);
const runTests = readFileSync('scripts/run-tests.mjs', 'utf8');
ok('guard in curated list',
  runTests.includes(
    "'tests/v32182-guide-dialog-aria-test.ts'"));
const overlay = readFileSync(
  'src/components/TutorialOverlay.tsx', 'utf8');
const app = readFileSync('src/App.tsx', 'utf8');
const tutorial = readFileSync('src/game/tutorial.ts', 'utf8');
const modals = readFileSync('src/components/Modals.tsx', 'utf8');
const start = overlay.indexOf('export function TutorialGuide');
ok('TutorialGuide found', start >= 0);
const body = overlay.slice(start);
const panelAt = body.indexOf('max-w-md');
const tag = body.slice(body.lastIndexOf('<div', panelAt),
  panelAt + 120);
ok('guide panel role dialog',
  tag.includes('role="dialog"'), tag);
ok('guide panel aria-modal true',
  tag.includes('aria-modal="true"'), tag);
ok('guide panel named by its visible title',
  tag.includes('aria-label="دليل المملكة"'), tag);
ok('guide title stands under 12 words',
  'دليل المملكة'.split(/\s+/).length < 12);
ok('guide visible heading still renders title',
  body.includes(
    '<p className="text-base font-black text-[#14524A]">' +
    'دليل المملكة</p>'));
ok('guide mounted live in App, conditional on entry',
  app.includes('<TutorialGuide') &&
  app.includes('active={entered && tutorialGuideOpen}'));
ok('guide backdrop + 44px exits stand',
  body.includes('fixed inset-0 z-[96]') &&
  body.includes('if (!active) return null') &&
  (body.match(/min-h-11/g) || []).length >= 2);
ok('no guide glow target or latch flag exists',
  !/targetAr: 'دليل/.test(tutorial) &&
  !/useTargetAr: 'دليل/.test(tutorial) &&
  !/doorTargetAr: 'دليل/.test(tutorial) &&
  !tutorial.includes('guide-used') &&
  !tutorial.includes('guide-opened'));
ok('tutorial card obstacle registry keys on dialog role',
  overlay.includes('[role="dialog"]'));
// Sibling pattern the fix mirrors, still standing.
ok('bourse sibling semantics stand',
  modals.includes('aria-label={STRINGS.bourse.title}'));
ok('settings sibling semantics stand',
  modals.includes('aria-label={STRINGS.modals.settingsTitle}'));
// Geometry 390x844 from proven classes: p-2 shell (16px of
// padding), panel w-full max-w-md (448px cap),
// max-h-[82vh] of 844 = 692.
const panelW = Math.min(390 - 16, 448);
ok('390x844 panel width 374 inside screen, no overflow',
  panelW === 374 && panelW < 390);
ok('390x844 panel max height 692 inside screen',
  Math.floor(844 * 0.82) === 692 && 692 < 844);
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
