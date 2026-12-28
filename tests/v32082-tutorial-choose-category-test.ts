// V3.2082 — owner tutorial defect follow-up: the choose beat
// named the card but not its category, so opening a wrong
// category completed «open» and the card was absent with only
// the generic hidden hint. The choose label now appends the
// card's real category from THEMES/STRINGS (the same name the
// BuildDock category door carries), in the generic build walk
// and the bread-chain walk alike.
import { readFileSync } from 'node:fs';
import { GAME_VERSION } from '../src/game/updateGuard';
let pass = 0, fail = 0;
const ok = (n: string, c: boolean, d = '') => {
  c ? pass++ : fail++;
  console.log(`${c ? 'PASS' : 'FAIL'} ${n}${c ? '' : ' ' + d}`);
};
ok('version at least V3.2789', Number(GAME_VERSION.replace('V3.','')) >= 2789, GAME_VERSION);
const runTests = readFileSync('scripts/run-tests.mjs', 'utf8');
ok('guard in curated list',
  runTests.includes("'tests/v32082-tutorial-choose-category-test.ts'"));
const tut: any = await import('../src/game/tutorial');
const { STRINGS } = await import('../src/game/strings');
const { THEMES } = await import('../src/game/constants');
const words = (s: string) => s.split(/\s+/).filter(Boolean).length;
// Generic walk: well lives in food («الغذاء والزراعة»).
const well = tut.tutorialStepById('water-well');
const wb = tut.tutorialBeats(well, [], ['build-opened:food'], 1);
const wChoose = wb.find((b: any) => b.id === 'choose');
ok('well choose short, open names category',
  wChoose?.labelAr === 'اختر بطاقة بئر ماء' && wb[0]?.labelAr === 'افتح الغذاء والزراعة',
  wChoose?.labelAr);
ok('well choose still rings its own card',
  wChoose?.targetAr === 'بطاقة بناء بئر ماء', wChoose?.targetAr);
// Shop lives in trade, house in industry: category follows
// the walked theme, never a fixed string.
const shop = tut.tutorialStepById('food-shop');
const sChoose = tut.tutorialBeats(shop, [], ['build-opened:trade', 'sellable-food'], 1)
  .find((b: any) => b.id === 'choose');
ok('shop choose short, open names trade category',
  sChoose?.labelAr === 'اختر بطاقة محل تجاري' &&
  tut.tutorialBeats(shop, [], ['sellable-food'], 1)[0]?.labelAr ===
    `افتح ${STRINGS.categories.trade}`,
  sChoose?.labelAr);
const house = tut.tutorialStepById('house-work');
const hChoose = tut.tutorialBeats(house, [], ['build-opened:industry'], 1)
  .find((b: any) => b.id === 'choose');
ok('house choose short, open names industry category',
  hChoose?.labelAr === 'اختر بطاقة بيت' &&
  tut.tutorialBeats(house, [], [], 1)[0]?.labelAr ===
    `افتح ${STRINGS.categories.industry}`,
  hChoose?.labelAr);
// Level-1 staff walk picks cemetery (welfare), not clinic.
const staff = tut.tutorialStepById('staff-service');
const cChoose = tut.tutorialBeats(staff, [], ['build-opened:welfare'], 1)
  .find((b: any) => b.id === 'choose');
ok('cemetery choose short, open names welfare category',
  cChoose?.labelAr === 'اختر بطاقة مقبرة' && tut.tutorialBeats(staff, [], [], 1)[0]?.labelAr === 'افتح الرفاهية والمجتمع',
  cChoose?.labelAr);
// Bread-chain walk: wheat farm is food too.
const chain = tut.tutorialStepById('chain-build');
const chChoose = tut.tutorialBeats(chain, [], ['build-opened:food'], 1)
  .find((b: any) => b.id === 'choose');
ok('chain choose short, open names food category',
  chChoose?.labelAr ===
    `اختر بطاقة ${STRINGS.themes.wheat_farm.name}` &&
  tut.tutorialBeats(chain, [], [], 1)[0]?.labelAr ===
    `افتح ${STRINGS.categories.food}`,
  chChoose?.labelAr);
// Every practice theme's category name is real in STRINGS and
// the label stays under 12 words.
for (const step of tut.TUTORIAL_STEPS) {
  const beats = tut.tutorialBeats(step, [], ['build-opened'], 2);
  for (const b of beats)
    ok(`label under 12 words: ${step.id}/${b.id}`,
      words(b.labelAr) < 12, b.labelAr);
}
ok('category names exist for every walked theme',
  ['well', 'shop', 'house', 'cemetery', 'wheat_farm'].every((t) => {
    const cat = THEMES[t as keyof typeof THEMES].category;
    return !!cat && !!STRINGS.categories[cat];
  }));
// BuildDock category door carries the same name the beat says.
const dock = readFileSync('src/components/BuildDock.tsx', 'utf8');
ok('BuildDock door uses STRINGS.categories',
  dock.includes('STRINGS.categories[cat]'));
// Wrong category opened: open beat stays current, names and
// rings the right category door; right category advances.
const wrong = tut.tutorialBeats(well, [], ['build-opened:trade'], 1);
ok('wrong category keeps open current',
  tut.currentTutorialBeat(wrong)?.id === 'open',
  JSON.stringify(wrong));
ok('open beat names and rings right category',
  tut.currentTutorialBeat(wrong)?.labelAr ===
    'افتح الغذاء والزراعة' &&
  tut.currentTutorialBeat(wrong)?.targetAr ===
    STRINGS.categories.food,
  JSON.stringify(tut.currentTutorialBeat(wrong)));
const right = tut.tutorialBeats(well, [], ['build-opened:food'], 1);
ok('right category advances to choose',
  tut.currentTutorialBeat(right)?.id === 'choose',
  JSON.stringify(right));
// Chain walk same law; generic build-menu stays generic.
const chWrong = tut.tutorialBeats(chain, [],
  ['build-opened:mines'], 1);
ok('chain wrong category keeps open on food',
  tut.currentTutorialBeat(chWrong)?.id === 'open' &&
  tut.currentTutorialBeat(chWrong)?.targetAr ===
    STRINGS.categories.food, JSON.stringify(chWrong));
const menu = tut.tutorialStepById('build-menu');
ok('build-menu named beats: wrong category keeps open',
  tut.currentTutorialBeat(
    tut.tutorialBeats(menu, [], ['build-opened:trade'], 1, false, 'trade'))?.id ===
    'open' &&
  tut.currentTutorialBeat(
    tut.tutorialBeats(menu, [], ['build-opened:food'], 1, false, 'food'))?.id ===
    'choose');
// App latches the category flag beside the generic one.
const app = readFileSync('src/App.tsx', 'utf8');
ok('App latches build-opened category',
  app.includes('`build-opened:${openBuildCategory}`'));
// Dynamics: reaction and idle hint carry the category too.
ok('reaction names short choose after opening',
  (tut.tutorialBeatReactionAr(wb) ?? '')
    .includes('اختر بطاقة بئر ماء'),
  tut.tutorialBeatReactionAr(wb));
const idle = tut.tutorialIdleHint(well, wb, 40000);
ok('idle 40s orders short card instruction',
  idle?.level === 3 &&
  idle.textAr.includes('اختر بطاقة بئر ماء'), idle?.textAr);
// 390x844: card in the build sheet; tutorial card dodges both.
const overlap = (a: any, b: any) =>
  Math.max(0, Math.min(a.x + a.w, b.x + b.w) - Math.max(a.x, b.x)) *
  Math.max(0, Math.min(a.y + a.h, b.y + b.h) - Math.max(a.y, b.y));
const sheet = { x: 0, y: 470, w: 390, h: 374 };
const card = { x: 16, y: 612, w: 358, h: 84 };
const ring = tut.clampGlowRing(
  { x: card.x - 6, y: card.y - 6, w: card.w + 12, h: card.h + 12 },
  390, 844, sheet);
ok('390x844 ring inside sheet clip',
  ring.x >= sheet.x && ring.y >= sheet.y &&
  ring.x + ring.w <= sheet.x + sheet.w &&
  ring.y + ring.h <= sheet.y + sheet.h, JSON.stringify(ring));
const spot = tut.tutorialCardPlacement({ vw: 390, vh: 844,
  card: { w: 374, h: 238 }, obstacles: [sheet], target: ring });
ok('390x844 zero overlap sheet', overlap(spot, sheet) === 0,
  JSON.stringify(spot));
ok('390x844 zero overlap card ring', overlap(spot, ring) === 0,
  JSON.stringify(spot));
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
