// V3.2747 — Tutorial slice 7 (owner defects, dev only).
// Proven on V3.2746 (04c220ec): (1) guide arrow covered the
// version stamp 24x19=456px2 live (arrow [8,754 24x32], stamp
// [8,757 72x19], 390x844); (2) onGuidePlace returned silently
// with no theme / changed theme / no valid target, and its
// camera reference fell back to {45,45}; (3) food-shop asked
// for a shop in chapter 1 before the bread chain (chapter 2)
// produced anything sellable; (4) welcome-treasury had no
// practice and no beat — فهمت alone advanced it. Already
// true and pinned here: one glow ring tracking its one typed
// target / world-mark projection per frame, guide opens the
// door / scrolls the card / flies to the mark and never
// chooses, places, buys or claims, every main text <12
// words, one current beat, count index+1/main-length.
// No economy/reward number changes; public V0.08 untouched;
// Ahmed device proof owed; no owner closure. AUD 0/24.
import { readFileSync } from 'node:fs';
import { GAME_VERSION } from '../src/game/updateGuard';
import * as tut from '../src/game/tutorial';
import { advisorHasSellableFood } from '../src/game/advisor';
import { createFreshGameState, gameReducer } from '../src/game/gameState';
import { createSeededRng } from '../src/game/rng';

let pass = 0, fail = 0;
const ok = (n: string, c: boolean, d = '') => {
  c ? pass++ : fail++;
  console.log(`${c ? 'PASS' : 'FAIL'} ${n}${c ? '' : ' ' + d}`);
};
const wc = (s: string) => s.split(/\s+/).filter(Boolean).length;
const app = readFileSync('src/App.tsx', 'utf8');
const overlay = readFileSync('src/components/TutorialOverlay.tsx', 'utf8');
const T = tut as unknown as Record<string, unknown>;

ok('version at least V3.2747', Number(GAME_VERSION.split('.')[1]) >= 2747, GAME_VERSION);
ok('guard in curated list', readFileSync('scripts/run-tests.mjs', 'utf8')
  .includes("'tests/v32747-tutorial-owner-test.ts'"));

// --- unified count + beginner one-step texts (already true) ---
const main = tut.TUTORIAL_MAIN_STEPS;
ok('main count is one source (16)', main.length === 16 &&
  overlay.includes('{index + 1}/{TUTORIAL_MAIN_STEPS.length}'));
ok('every main title/text/hint under 12 words', main.every((s) =>
  wc(s.titleAr) < 12 && wc(s.textAr) < 12 &&
  wc(s.practiceHintAr ?? '') < 12));
ok('every main step has real practice (no فهمت-only step)',
  main.every((s) => !!(s.practiceTheme || s.practiceThemes?.length ||
    s.practiceFlag)),
  main.filter((s) => !(s.practiceTheme || s.practiceThemes?.length ||
    s.practiceFlag)).map((s) => s.id).join(','));
for (const s of main) {
  const beats = tut.tutorialBeats(s, [], [], 1, false, null, null, 'blue');
  ok(`${s.id}: beats exist, labels <12 words, one current`,
    beats.length > 0 && beats.every((b) => wc(b.labelAr) < 12) &&
    (tut.currentTutorialBeat(beats) === beats.find((b) => !b.done) ||
      beats.every((b) => b.done)));
}

// --- welcome: real event, guide opens the treasury door ---
const welcome = tut.tutorialStepById('welcome-treasury')!;
ok('welcome practice is treasury-opened',
  welcome.practiceFlag === 'treasury-opened');
const wBeats = tut.tutorialBeats(welcome, [], [], 1, false, null, null, 'blue');
ok('welcome beat rings treasury, guide opens door, not done yet',
  wBeats.length === 1 && wBeats[0].id === 'open' && !wBeats[0].done &&
  wBeats[0].target.kind === 'panel' &&
  (wBeats[0].target as { id: string }).id === 'welcome-treasury' &&
  tut.tutorialGuideAction(wBeats[0]) === 'open-door');
ok('welcome done only by the real opened flag',
  !tut.practiceDone(welcome, [], []) &&
  tut.practiceDone(welcome, [], ['treasury-opened']));
ok('App latches treasury-opened from real gold opening',
  app.includes("'treasury-opened'"));

// --- production before shop ---
const ids = main.map((s) => s.id);
ok('chain-build (bread) comes before food-shop',
  ids.indexOf('chain-build') >= 0 &&
  ids.indexOf('chain-build') < ids.indexOf('food-shop'),
  ids.join(','));
ok('water-well still before chain-build',
  ids.indexOf('water-well') < ids.indexOf('chain-build'));
const shop = tut.tutorialStepById('food-shop')!;
ok('shop text names the sellable goods, <12 words',
  shop.textAr === 'الآن ابنِ المحل؛ عندك ما تبيعه.' && wc(shop.textAr) < 12);
const shopNoGoods = tut.tutorialBeats(shop, [], ['bread-stocked'], 1,
  false, null, null, 'blue');
ok('raw/none sellable: shop not asked, honest wait beat, no glow',
  shopNoGoods.length === 1 && shopNoGoods[0].target.kind === 'none' &&
  !shopNoGoods[0].done && wc(shopNoGoods[0].labelAr) < 12);
const shopGoods = tut.tutorialBeats(shop, [], ['sellable-food'], 1,
  false, null, null, 'blue');
ok('sellable food: shop walk opens (open/choose/place)',
  shopGoods.map((b) => b.id).join(',') === 'open,choose,place');
ok('standing shop is done even if goods sold out (no regress)',
  tut.practiceDone(shop, ['shop'], []));
ok('sellable truth: 8 yes, wheat/flour no',
  ['fish', 'crops', 'fruit', 'dates', 'honey', 'lamb', 'beef', 'bread']
    .every((k) => advisorHasSellableFood({ [k]: 1 })) &&
  !advisorHasSellableFood({ wheat: 9, flour: 9 }) &&
  !advisorHasSellableFood({}));
ok('App passes sellable-food via advisorHasSellableFood',
  app.includes('advisorHasSellableFood(state.warehouse)') &&
  app.includes("'sellable-food'"));
ok('chain order wheat_farm->mill->bakery kept',
  readFileSync('src/game/tutorial.ts', 'utf8')
    .includes("['wheat_farm', 'mill', 'bakery']"));

// --- guide decision: never silent, camera only to real target ---
type Decision = { state: string; textAr: string; fly: boolean };
const decide = T.tutorialGuidePlaceDecision as
  ((a: string | null, b: string | null, c: boolean) => Decision) | undefined;
ok('pure guide decision exists', typeof decide === 'function');
if (decide) {
  const cases: [string | null, string | null, boolean, string][] = [
    [null, null, false, 'no-active-theme'],
    ['bakery', 'mill', true, 'theme-changed'],
    ['bakery', null, true, 'theme-changed'],
    ['bakery', 'bakery', false, 'no-valid-target'],
    ['bakery', 'bakery', true, 'target-found'],
  ];
  for (const [req, cur, has, want] of cases) {
    const d = decide(req, cur, has);
    ok(`decision ${want}: text <12, fly only on target`,
      d.state === want && wc(d.textAr) < 12 &&
      d.fly === (want === 'target-found'), JSON.stringify(d));
  }
  ok('no-valid-target claims no fullness',
    !/ممتلئ|امتلاء/.test(decide('bakery', 'bakery', false).textAr));
}
const guideAt = app.indexOf('onGuidePlace={');
const guide = guideAt >= 0 ? app.slice(guideAt, guideAt + 2600) : '';
ok('guide handler located', guideAt >= 0);
ok('guide handler uses the decision + shows its text',
  guide.includes('tutorialGuidePlaceDecision') &&
  guide.includes('setAdviceNoticeAr'));
ok('guide handler has no silent bare return',
  guide.length > 0 && !/if \([^)]*\) return;/.test(guide) &&
  !/^\s*return;\s*$/m.test(guide));
ok('guide handler no {45,45} fallback, flies via focusOnWorldPoint',
  guide.length > 0 && !guide.includes('45') &&
  guide.includes('focusOnWorldPoint'));
ok('guide never chooses/clears the card or builds/buys',
  guide.length > 0 && !guide.includes('setActiveBuildTheme') &&
  !guide.includes('PLACE_THEME') && !guide.includes('dispatch('));

// --- arrow never covers the version stamp ---
type Rect = { x: number; y: number; w: number; h: number };
const arrowCenter = T.tutorialArrowCenterX as
  ((r: Rect, vh: number) => number | null) | undefined;
ok('pure arrow placement exists', typeof arrowCenter === 'function');
// Stamp model 390x844: [8,757 72x19]; arrow 24x32 above ring.
const stamp = { x: 8, y: 757, w: 72, h: 19 };
const inter = (a: Rect, b: Rect) =>
  Math.max(0, Math.min(a.x + a.w, b.x + b.w) - Math.max(a.x, b.x)) *
  Math.max(0, Math.min(a.y + a.h, b.y + b.h) - Math.max(a.y, b.y));
ok('before: measured arrow/stamp intersection is 456px2',
  inter({ x: 8, y: 754, w: 24, h: 32 }, stamp) === 456);
if (arrowCenter) {
  // Measured case: ring top 782 (arrow -top-7 => y754), centre 20.
  const ring = { x: 2, y: 782, w: 36, h: 56 };
  const c = arrowCenter(ring, 844);
  ok('after: measured case arrow hidden or clear of stamp (0px2)',
    c === null || inter({ x: c - 12, y: 754, w: 24, h: 32 }, stamp) === 0,
    `center=${c}`);
  // Wide ring over the stamp band: arrow shifts right, still on ring.
  const wide = { x: 2, y: 782, w: 374, h: 56 };
  const cw = arrowCenter(wide, 844);
  ok('wide ring: arrow shifted clear, still within ring span',
    cw !== null && cw >= wide.x + 12 && cw <= wide.x + wide.w - 12 &&
    inter({ x: cw - 12, y: 754, w: 24, h: 32 }, stamp) === 0,
    `center=${cw}`);
  // Ordinary target far from stamp: arrow stays centred.
  const mid = { x: 150, y: 300, w: 90, h: 50 };
  ok('ordinary ring: arrow centred as before',
    arrowCenter(mid, 844) === 195);
  // Below-side arrow (ring high, arrow under it) near stamp band
  // cannot happen at vh 844; top-left ring arrow above is clear.
  const top = { x: 2, y: 200, w: 36, h: 50 };
  ok('top-left ring: arrow centred, clear of stamp',
    arrowCenter(top, 844) === 20);
}
ok('overlay renders arrow only via the placement law',
  overlay.includes('tutorialArrowCenterX'));

// --- one fixed glow, press-and-go law (already true, pinned) ---
ok('one ring, per-frame track of cached target/mark projection',
  overlay.includes('ringTargetRef') &&
  overlay.includes('getMarkRectRef.current?.()') &&
  overlay.includes('requestAnimationFrame(track)'));
ok('guide actions: door opens, card scrolls, place flies',
  tut.tutorialGuideAction({ id: 'open', target: { kind: 'panel', id: 'x' } } as never) === 'open-door' &&
  tut.tutorialGuideAction({ id: 'choose', target: { kind: 'card', theme: 'well' } } as never) === 'scroll-only' &&
  tut.tutorialGuideAction({ id: 'place', target: { kind: 'place', theme: 'well' } } as never) === 'fly-place');
ok('guide press never places/claims/spends in overlay',
  !overlay.includes('PLACE_THEME') && !overlay.includes('dispatch('));

// --- rewards unchanged (light gold, once by claim law) ---
ok('reward gold unchanged per step',
  tut.TUTORIAL_STEPS.every((s) =>
    s.rewardGold === (s.id === 'welcome-treasury' ? 0 :
      s.chapter === 1 ? (s.id === 'advisor-goals' ? 3 : 2) :
      s.chapter === 2 ? (s.id === 'food-shop' ? 2 : 3) :
      ['stock-warehouse', 'search-place', 'alerts-guide']
        .includes(s.id) ? 3 : 4)));

let sim: any = createFreshGameState(1_700_000_000_000, 7, createSeededRng(7));
const t0 = Date.now();
for (let k = 0; k < 60; k++)
  sim = gameReducer(sim, { type: 'TICK', now: t0 + k * 1000 } as never);
ok('60 ticks bounded', sim.satisfaction >= 0 && sim.satisfaction <= 100);
console.log(fail ? `${fail} FAIL (${pass} pass)` : `v32747 ok ${pass}/${pass}`);
if (fail) process.exit(1);
