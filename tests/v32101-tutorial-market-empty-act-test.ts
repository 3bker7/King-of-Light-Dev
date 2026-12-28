// V3.2101 — owner tutorial defect follow-up (team
// research): «سوق اللاعبين» use beat orders «اضغط عرضًا
// وشوف تفاصيله», but when the market has no offers at
// all (guest, or no sellers) the empty state was text
// only — no offer exists to press, so the step could
// never finish by its promised act; only skip, no
// reward. Embassy/notifications/worldmap already carry
// empty-state safe acts; market did not.
// Choice recorded (Ahmed choices rule, team research):
// real act kept instead of rewording away — no offers:
// «اعرض بضاعتك للبيع» opens the real listing form
// (spends nothing, publishes nothing) and reports
// 'empty-mine', counted only while listings are truly
// empty. A filtered-empty list keeps the real offers
// behind the filter, so no empty act there.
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
  runTests.includes(
    "'tests/v32101-tutorial-market-empty-act-test.ts'"));
const tut: any = await import('../src/game/tutorial');
const words = (s: string) => s.split(/\s+/).filter(Boolean).length;
const step = tut.tutorialStepById('market-players');
ok('step practice flag is market-used',
  step?.practiceFlag === 'market-used', step?.practiceFlag);
ok('use label orders pressing an offer',
  step?.useLabelAr === 'اضغط عرضًا وشوف تفاصيله', step?.useLabelAr);
ok('use label under 12 words', words(step.useLabelAr) < 12);
ok('practice hint under 12 words',
  words(step.practiceHintAr) < 12, step?.practiceHintAr);
ok('use beat rings the real offer press',
  step?.useTargetAr === 'اضغط عرض', step?.useTargetAr);
// Helper: real listed offer counts; empty act counts
// only while truly no offers; stale/unknown never do.
const counts = tut.tutorialMarketListingCounts;
ok('real listed offer counts', counts('a1', ['a1', 'b2']) === true);
ok('unknown offer never counts', counts('zz', ['a1']) === false);
ok('empty act counts with no offers',
  counts('empty-mine', []) === true);
ok('empty act never counts while offers exist',
  counts('empty-mine', ['a1']) === false);
ok('null/empty id never counts',
  counts(null, []) === false && counts('', []) === false);
// No press completes market-used generically.
ok('offer press alone never counts generically',
  tut.tutorialUsePressCounts('market-used',
    'اضغط عرض قمح من نور') === false);
ok('empty act press never counts generically',
  tut.tutorialUsePressCounts('market-used',
    'اضغط عرض: اعرض بضاعتك') === false);
// Beats: door alone never finishes; used finishes.
const door = tut.tutorialBeats(step, [], ['market-opened'], 2);
ok('door alone does not finish use beat',
  door[0]?.done === true && door[1]?.done === false &&
  tut.currentTutorialBeat(door)?.id === 'use', JSON.stringify(door));
const used = tut.tutorialBeats(step, [],
  ['market-opened', 'market-used'], 2);
ok('market-used finishes every beat',
  tut.currentTutorialBeat(used) === null, JSON.stringify(used));
// Market empty state carries the safe act, truly-empty
// only, opening the real listing form, spending nothing.
const market = readFileSync(
  'src/components/MarketOverlay.tsx', 'utf8');
ok('empty act button named for the glow',
  market.includes('aria-label="اضغط عرض: اعرض بضاعتك"'));
ok('empty act opens listing form tab',
  market.includes("setTab('my_listings')") &&
  market.includes("onSelectListing?.('empty-mine')"));
ok('empty act only when truly no offers',
  market.includes('listings.every((l) => l.qty <= 0)'));
ok('empty act label under 12 words',
  words('اعرض بضاعتك للبيع') < 12 &&
  market.includes('اعرض بضاعتك للبيع'));
const app = readFileSync('src/App.tsx', 'utf8');
ok('app latches market-used from listing report',
  app.includes("'market-used'") &&
  app.includes('tutorialMarketListingCounts'));
// 390x844: market panel approx x=12 y=50 w=366 h=743;
// empty-act button approx x=110 y=420 w=170 h=44 inside
// it; offer row approx x=28 y=250 w=334 h=44. Compact
// tutorial card ~96px: inside screen, zero overlap.
const overlap = (a: any, b: any) =>
  Math.max(0, Math.min(a.x + a.w, b.x + b.w) - Math.max(a.x, b.x)) *
  Math.max(0, Math.min(a.y + a.h, b.y + b.h) - Math.max(a.y, b.y));
const panelBox = { x: 12, y: 50, w: 366, h: 743 };
for (const [name, target] of [
  ['empty-act button', { x: 110, y: 420, w: 170, h: 44 }],
  ['offer row', { x: 28, y: 250, w: 334, h: 44 }],
] as const) {
  const spot = tut.tutorialCardPlacement({ vw: 390, vh: 844,
    card: { w: 374, h: 96 }, obstacles: [panelBox], target });
  ok(`390x844 zero overlap card ${name}`,
    overlap(spot, target) === 0, JSON.stringify(spot));
  ok(`390x844 inside screen ${name}`, spot.x >= 0 && spot.y >= 0 &&
    spot.x + spot.w <= 390 && spot.y + spot.h <= 844);
}
// 60 ticks still sound.
const { createFreshGameState, gameReducer } =
  await import('../src/game/gameState');
let s: any = createFreshGameState(1_700_000_000_000, 4242);
for (let i = 0; i < 60; i++)
  s = gameReducer(s, { type: 'TICK', now: 1_700_000_000_000 + i * 1000 });
ok('60 ticks sound', !!s && typeof s.gold === 'number');
console.log(`\n${pass}/${pass + fail}`);
if (fail) process.exit(1);
