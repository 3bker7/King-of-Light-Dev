// V3.2089 — owner tutorial defect follow-up: «سوق اللاعبين»
// use beat orders «اضغط عرضًا وشوف تفاصيله», but the generic
// micro-use latch completed market-used on ANY button after
// market-opened — tabs, refresh, filter, buy — with no offer
// pressed; MarketOverlay had no selection/details state and
// offer buttons bought instantly.
// Choice recorded: no press finishes market-used (like
// build/visit/search/settings/bourse-used); each offer head
// becomes a real «اضغط عرض …» button that selects it and
// opens its real details (total, days left) spending no
// trade, and App latches market-used only from selecting a
// listing that really exists while the market is open.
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
  runTests.includes("'tests/v32089-tutorial-market-used-offer-only-test.ts'"));
const tut: any = await import('../src/game/tutorial');
const words = (s: string) => s.split(/\s+/).filter(Boolean).length;
const step = tut.tutorialStepById('market-players');
ok('step practice flag is market-used',
  step?.practiceFlag === 'market-used', step?.practiceFlag);
ok('use label orders pressing an offer',
  step?.useLabelAr === 'اضغط عرضًا وشوف تفاصيله', step?.useLabelAr);
ok('use label under 12 words', words(step.useLabelAr) < 12);
ok('practice hint under 12 words',
  words(step.practiceHintAr) < 12, step.practiceHintAr);
ok('use beat rings the real offer button',
  step?.useTargetAr === 'اضغط عرض', step?.useTargetAr);
// No press completes market-used — a real selection does.
const counts = (flag: string, name: string, disabled = false) =>
  tut.tutorialUsePressCounts?.(flag, name, disabled);
ok('buy buttons never count',
  counts('market-used', 'شراء 1 وحدة') === false &&
  counts('market-used', 'الكل (5 وحدات)') === false);
ok('tabs/refresh/filter never count',
  counts('market-used', 'عروضي') === false &&
  counts('market-used', 'تحديث العروض') === false &&
  counts('market-used', 'كل الموارد') === false);
ok('offer-name press alone never counts',
  counts('market-used', 'اضغط عرض قمح') === false);
ok('any HUD button never counts',
  counts('market-used', 'الأهداف أهداف اليوم') === false);
ok('close/back/cancel/skip never count',
  counts('market-used', 'إغلاق') === false &&
  counts('market-used', 'ارجع') === false);
// Only selecting a really listed offer counts.
const chosen = (id: any, ids: any) =>
  tut.tutorialMarketListingCounts?.(id, ids);
ok('listed offer counts',
  chosen('abc', ['abc', 'def']) === true);
ok('unknown/empty never count',
  chosen('', ['abc']) === false && chosen(null, ['abc']) === false &&
  chosen('zzz', ['abc']) === false && chosen('abc', []) === false &&
  chosen('abc', null) === false);
// Other -used steps keep generic in-place micro-use.
ok('other used steps keep generic press',
  counts('bank-used', 'اضغط قسم القرض') === false);
ok('build/visit/search/settings/bourse still press-proof',
  counts('build-used', 'بطاقة بناء بئر ماء') === false &&
  counts('visit-used', 'عودة لمملكتي') === false &&
  counts('search-used', 'حقل البحث') === false &&
  counts('settings-used', 'نسخ الرابط') === false &&
  counts('bourse-used', 'اختر مورد قمح') === false);
// Panel offers a real selectable offer head with details;
// App latches market-used only from that selection.
const panel = readFileSync('src/components/MarketOverlay.tsx', 'utf8');
ok('panel offer head is a select button',
  panel.includes('اضغط عرض') && panel.includes('onSelectListing') &&
  panel.includes('aria-pressed') && panel.includes('selectedListingId'));
ok('panel shows real offer details when selected',
  panel.includes('تفاصيل العرض'));
const app = readFileSync('src/App.tsx', 'utf8');
ok('App latches market-used from selection',
  app.includes('tutorialMarketListingCounts') &&
  app.includes("'market-used'"));
const overlay = readFileSync('src/components/TutorialOverlay.tsx', 'utf8');
ok('overlay applies press classifier',
  overlay.includes('tutorialUsePressCounts(flag, name'));
// Beats unchanged: open then press offer, done on market-used.
const opened = tut.tutorialBeats(step, [], ['market-opened'], 2);
ok('opened alone leaves use beat current',
  tut.currentTutorialBeat(opened)?.id === 'use',
  JSON.stringify(opened));
const used = tut.tutorialBeats(step, [],
  ['market-opened', 'market-used'], 2);
ok('market-used finishes every beat',
  tut.currentTutorialBeat(used) === null, JSON.stringify(used));
// 390x844: market panel near-full (p-3, max-w-600,
// max-h-85dvh); card inside screen, zero overlap with the
// ringed offer-select button row.
const modal = { x: 12, y: 63, w: 366, h: 717 };
const offerBtn = { x: 26, y: 300, w: 338, h: 44 };
const overlap = (a: any, b: any) =>
  Math.max(0, Math.min(a.x + a.w, b.x + b.w) - Math.max(a.x, b.x)) *
  Math.max(0, Math.min(a.y + a.h, b.y + b.h) - Math.max(a.y, b.y));
const spot = tut.tutorialCardPlacement({ vw: 390, vh: 844,
  card: { w: 374, h: 238 }, obstacles: [modal],
  target: offerBtn });
ok('390x844 zero overlap offer button',
  overlap(spot, offerBtn) === 0, JSON.stringify(spot));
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
