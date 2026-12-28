// V3.2087 — owner tutorial defect follow-up: «الإعدادات
// والتعليم» use beat orders «بدّل أي إعداد يناسبك», but the
// generic micro-use latch completed settings-used on ANY
// button/input after settings-opened — نسخ الرابط، دليل
// المملكة، حفظ الهوية، أي زر — with no setting changed.
// Choice recorded: no press finishes settings-used (like
// build/visit/search-used); App latches it only when a real
// setting value (sound mute / graphics quality mode / perf
// overlay) actually changes while Settings is open, over
// marking toggle buttons — pressing the already-current
// quality or a refused fullscreen retry changes nothing.
// Fullscreen alone does not finish it (its result can be
// refused); sound/quality/perf toggles always can.
import { readFileSync } from 'node:fs';
import { GAME_VERSION } from '../src/game/updateGuard';
let pass = 0, fail = 0;
const ok = (n: string, c: boolean, d = '') => {
  c ? pass++ : fail++;
  console.log(`${c ? 'PASS' : 'FAIL'} ${n}${c ? '' : ' ' + d}`);
};
ok('version at least V3.2163', Number(GAME_VERSION.replace('V3.','')) >= 2163, GAME_VERSION);
const runTests = readFileSync('scripts/run-tests.mjs', 'utf8');
ok('guard in curated list',
  runTests.includes("'tests/v32087-tutorial-settings-used-toggle-only-test.ts'"));
const tut: any = await import('../src/game/tutorial');
const words = (s: string) => s.split(/\s+/).filter(Boolean).length;
const step = tut.tutorialStepById('settings-restart');
ok('step practice flag is settings-used',
  step?.practiceFlag === 'settings-used', step?.practiceFlag);
ok('use label orders toggling a setting',
  step?.useLabelAr === 'بدّل أي إعداد يناسبك', step?.useLabelAr);
ok('use label under 12 words', words(step.useLabelAr) < 12);
ok('practice hint under 12 words',
  words(step.practiceHintAr) < 12, step.practiceHintAr);
ok('use beat rings the real sound toggle',
  step?.useTargetAr === 'تبديل المؤثرات الصوتية', step?.useTargetAr);
// No press completes settings-used — a changed value does.
const counts = (flag: string, name: string, disabled = false) =>
  tut.tutorialUsePressCounts?.(flag, name, disabled);
ok('copy-link button never counts',
  counts('settings-used', 'نسخ الرابط') === false);
ok('guide/restart buttons never count',
  counts('settings-used', 'دليل المملكة') === false &&
  counts('settings-used', 'البرنامج التعليمي') === false);
ok('any HUD button never counts',
  counts('settings-used', 'الأهداف أهداف اليوم') === false);
ok('typing a name never counts',
  counts('settings-used', 'اسم المملكة') === false);
ok('close/back/cancel/skip never count',
  counts('settings-used', 'إغلاق') === false &&
  counts('settings-used', 'ارجع') === false);
// Only a real changed setting value counts.
const changed = (a: any, b: any) =>
  tut.tutorialSettingsChanged?.(a, b);
const base = { muted: false, qualityMode: 'auto', perfOverlay: false };
ok('same values never count',
  changed(base, { ...base }) === false);
ok('sound toggle counts',
  changed(base, { ...base, muted: true }) === true);
ok('quality change counts',
  changed(base, { ...base, qualityMode: 'low' }) === true);
ok('perf overlay toggle counts',
  changed(base, { ...base, perfOverlay: true }) === true);
ok('no baseline never counts',
  changed(null, base) === false && changed(base, null) === false);
// Other -used steps keep generic in-place micro-use.
ok('other used steps keep generic press',
  counts('bourse-used', 'قمح قمح') === false &&
  counts('bank-used', 'اضغط قسم القرض') === false);
ok('build/visit/search still press-proof',
  counts('build-used', 'بطاقة بناء بئر ماء') === false &&
  counts('visit-used', 'عودة لمملكتي') === false &&
  counts('search-used', 'حقل البحث') === false);
// App latches only on changed values while Settings open.
const app = readFileSync('src/App.tsx', 'utf8');
ok('App latches settings-used from changed values',
  app.includes('tutorialSettingsChanged') &&
  app.includes("'settings-used'"));
const overlay = readFileSync('src/components/TutorialOverlay.tsx', 'utf8');
ok('overlay applies press classifier',
  overlay.includes('tutorialUsePressCounts(flag, name'));
const modals = readFileSync('src/components/Modals.tsx', 'utf8');
ok('sound toggle carries the ringed label',
  modals.includes('aria-label="تبديل المؤثرات الصوتية"'));
// Beats unchanged: open then toggle, done only on settings-used.
const opened = tut.tutorialBeats(step, [], ['settings-opened'], 1);
ok('opened alone leaves use beat current',
  tut.currentTutorialBeat(opened)?.id === 'use',
  JSON.stringify(opened));
const used = tut.tutorialBeats(step, [],
  ['settings-opened', 'settings-used'], 1);
ok('settings-used finishes every beat',
  tut.currentTutorialBeat(used) === null, JSON.stringify(used));
// 390x844: settings modal is near-full (p-4, max-w-sm,
// max-h-92dvh); card inside screen, zero overlap with the
// ringed sound-toggle target row.
const modal = { x: 16, y: 34, w: 358, h: 776 };
const toggle = { x: 36, y: 520, w: 90, h: 44 };
const overlap = (a: any, b: any) =>
  Math.max(0, Math.min(a.x + a.w, b.x + b.w) - Math.max(a.x, b.x)) *
  Math.max(0, Math.min(a.y + a.h, b.y + b.h) - Math.max(a.y, b.y));
const spot = tut.tutorialCardPlacement({ vw: 390, vh: 844,
  card: { w: 374, h: 238 }, obstacles: [modal], target: toggle });
ok('390x844 zero overlap sound toggle',
  overlap(spot, toggle) === 0, JSON.stringify(spot));
ok('390x844 inside screen', spot.x >= 0 && spot.y >= 0 &&
  spot.x + spot.w <= 390 && spot.y + spot.h <= 844);
// 60 ticks still sound.
const { createFreshGameState, gameReducer } =
  await import('../src/game/gameState');
let s: any = createFreshGameState(1_700_000_000_000, 4242);
for (let i = 0; i < 60; i++)
  s = gameReducer(s, { type: 'TICK', now: 1_700_000_000_000 + i * 1000 });
ok('60 ticks sound', !!s && typeof s.gold === 'number');
console.log(`\n${pass}/${pass + fail}`);
if (fail) process.exit(1);
