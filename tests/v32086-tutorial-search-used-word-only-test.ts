// V3.2086 — owner tutorial defect follow-up: «ابحث وروح»
// use beat orders «اكتب كلمة في البحث», but the micro-use
// latch completed search-used on merely clicking/focusing
// the empty search field or any button after search-opened
// — with no word written at all.
// Choice recorded: no press finishes search-used (like
// build-used V3.2084 / visit-used V3.2085); only a real
// non-empty input event in «حقل البحث» itself finishes it,
// over latching from searchQuery state — return-to-place
// fills that state programmatically (App handleSideReturn)
// with no word written by the player in this beat.
// Whitespace-only, another field (world-map kingdom
// search), a result/close/any button never count.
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
  runTests.includes("'tests/v32086-tutorial-search-used-word-only-test.ts'"));
const tut: any = await import('../src/game/tutorial');
const words = (s: string) => s.split(/\s+/).filter(Boolean).length;
// Premise literally: the step orders writing a word.
const step = tut.tutorialStepById('search-place');
ok('step practice flag is search-used',
  step?.practiceFlag === 'search-used', step?.practiceFlag);
ok('use label orders writing a word',
  step?.useLabelAr === 'اكتب كلمة في البحث', step?.useLabelAr);
ok('use label under 12 words', words(step.useLabelAr) < 12);
ok('practice hint under 12 words',
  words(step.practiceHintAr) < 12, step.practiceHintAr);
// No press completes search-used — a written word does.
const counts = (flag: string, name: string, disabled = false) =>
  tut.tutorialUsePressCounts?.(flag, name, disabled);
ok('focusing empty field never counts',
  counts('search-used', 'حقل البحث') === false);
ok('any button never counts',
  counts('search-used', 'الأهداف أهداف اليوم') === false);
ok('result button press alone never counts',
  counts('search-used', 'قمح مورد') === false);
ok('close/back/cancel/skip never count',
  counts('search-used', 'إغلاق البحث') === false &&
  counts('search-used', 'ارجع') === false &&
  counts('search-used', 'إلغاء') === false &&
  counts('search-used', 'تخطي') === false);
// Only a real non-empty word in the search field counts.
const word = (label: string, value: string) =>
  tut.tutorialSearchWordCounts?.(label, value);
ok('written word in search field counts',
  word('حقل البحث', 'قمح') === true);
ok('word with surrounding spaces counts',
  word('حقل البحث', '  بيت  ') === true);
ok('empty field never counts',
  word('حقل البحث', '') === false);
ok('whitespace-only never counts',
  word('حقل البحث', '   ') === false);
ok('other field word never counts',
  word('ابحث باسم المملكة أو رقمها', 'قمح') === false &&
  word('', 'قمح') === false);
// Other -used steps keep generic in-place micro-use.
ok('other used steps keep generic press',
  counts('bourse-used', 'قمح قمح') === false &&
  counts('bank-used', 'اضغط قسم القرض') === false);
ok('build/visit still press-proof',
  counts('build-used', 'بطاقة بناء بئر ماء') === false &&
  counts('visit-used', 'عودة لمملكتي') === false);
// Overlay wires input-only search word, never state.
const overlay = readFileSync('src/components/TutorialOverlay.tsx', 'utf8');
ok('overlay applies press classifier',
  overlay.includes('tutorialUsePressCounts(flag, name'));
ok('overlay search word is input-event only',
  overlay.includes("flag === 'search-used'") &&
  overlay.includes("e.type !== 'input'") &&
  overlay.includes('tutorialSearchWordCounts'));
ok('overlay search word scoped to search panel',
  overlay.includes("closest('[data-search-panel]')"));
const dock = readFileSync('src/components/BuildDock.tsx', 'utf8');
ok('search field premise (label + panel)',
  dock.includes('aria-label="حقل البحث"') &&
  dock.includes('data-search-panel="true"'));
const app = readFileSync('src/App.tsx', 'utf8');
// V3.2368: card gated behind panel, so real typing latches
// in App via onSearchTyped (field onChange only); query
// state fills programmatically and must never latch.
ok('App latches search-used on real typing only',
  app.includes('onSearchTyped=') &&
  app.includes('value.trim()') &&
  app.includes('onSearchQueryChange={setSearchQuery}') &&
  (dock.match(/onSearchTyped\?\.\(/g) ?? []).length === 1);
// Beats unchanged: open then write, done only on search-used.
const opened = tut.tutorialBeats(step, [], ['search-opened'], 1);
ok('opened alone leaves use beat current',
  tut.currentTutorialBeat(opened)?.id === 'use',
  JSON.stringify(opened));
const used = tut.tutorialBeats(step, [],
  ['search-opened', 'search-used'], 1);
ok('search-used finishes every beat',
  tut.currentTutorialBeat(used) === null, JSON.stringify(used));
// 390x844: search panel is the obstacle (inset-x-2, top
// 56px, field 44px + results); card zero overlap, on screen.
const panel = { x: 8, y: 56, w: 374, h: 220 };
const overlap = (a: any, b: any) =>
  Math.max(0, Math.min(a.x + a.w, b.x + b.w) - Math.max(a.x, b.x)) *
  Math.max(0, Math.min(a.y + a.h, b.y + b.h) - Math.max(a.y, b.y));
const spot = tut.tutorialCardPlacement({ vw: 390, vh: 844,
  card: { w: 374, h: 238 }, obstacles: [panel], target: panel });
ok('390x844 zero overlap search panel',
  overlap(spot, panel) === 0, JSON.stringify(spot));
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
