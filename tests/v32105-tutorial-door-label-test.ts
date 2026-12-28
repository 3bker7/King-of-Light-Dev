// V3.2105 — owner tutorial defect follow-up (team
// research): the open beat of 17 of the 18 *-used
// steps was the generic «افتح المكان المضيء» — the
// chip, the 20s hint and the 40s press order never
// named the place, so a stuck player was ordered to
// press an unnamed "lit place" (level-growth alone
// named its badge since V3.2102). Every *-used step
// now carries a hand-written doorLabelAr naming its
// real door as the player sees it; glow target,
// completion and reward laws unchanged.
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
    "'tests/v32105-tutorial-door-label-test.ts'"));
const tut: any = await import('../src/game/tutorial');
const words = (s: string) =>
  (s ?? '').split(/\s+/).filter(Boolean).length;
// Hand-written door names, as the player sees the door.
const DOORS: Record<string, string> = {
  'build-menu': 'افتح الغذاء والزراعة',
  'advisor-goals': 'افتح المستشار',
  'satisfaction': 'افتح رضا الناس',
  'goals-claim': 'افتح أهداف اليوم',
  'bourse-trade': 'افتح البورصة',
  'market-players': 'افتح السوق العالمي',
  'visit-kingdoms': 'افتح خريطة العالم وزور مملكة',
  'settings-restart': 'افتح الإعدادات',
  'bank-wages': 'افتح القصر ثم بنك الشعب',
  'stock-warehouse': 'افتح المخزون',
  'search-place': 'افتح بحث في كل شيء',
  'embassy-ally': 'افتح السفارات الثنائية',
  'land-expansion': 'افتح الولايات',
  'diamond-referral': 'افتح صندوق الماس',
  'palace-offices': 'افتح القصر ثم مكاتب المملكة',
  'alerts-guide': 'افتح إشعارات',
  'world-map': 'افتح خريطة العالم',
};
const used = tut.TUTORIAL_STEPS.filter((s: any) =>
  s.practiceFlag?.endsWith('-used'));
ok('17 -used steps', used.length === 17, String(used.length));
ok('17 hand-written doors', Object.keys(DOORS).length === 17);
for (const [id, label] of Object.entries(DOORS)) {
  const step = tut.tutorialStepById(id);
  // V3.2106: bourse door absent before level 2 —
  // its door beat is the level-2 truth.
  const beats = tut.tutorialBeats(step, [], [],
    id === 'bourse-trade' ? 2 : 1);
  ok(`${id} door names its place`,
    step?.doorLabelAr === label &&
    beats[0]?.id === 'open' && beats[0]?.labelAr === label &&
    beats[0]?.targetAr === (step.doorTargetAr ?? step.targetAr) &&
    words(label) < 12,
    JSON.stringify({ door: step?.doorLabelAr, beats }));
  const idle20 = tut.tutorialIdleHint(step, beats, 20000);
  const idle40 = tut.tutorialIdleHint(step, beats, 40000);
  ok(`${id} idle hints name the place`,
    idle20?.textAr === `لسه معاك: ${label}` &&
    idle40?.textAr === `اضغط دلوقتي: ${label}` &&
    words(idle40.textAr) < 12,
    JSON.stringify({ idle20, idle40 }));
}
// Route steps ring the first real press, not a
// place that only exists after opening.
for (const [id, target] of [
  ['visit-kingdoms', 'خريطة العالم'],
  ['bank-wages', 'قصر الحاكم'],
  ['palace-offices', 'قصر الحاكم'],
] as const) {
  const step = tut.tutorialStepById(id);
  ok(`${id} door rings first press`,
    step?.doorTargetAr === target &&
    tut.tutorialBeats(step, [], [], 1)[0]?.targetAr === target,
    JSON.stringify(step));
}
// Doors that carried title only now carry the
// aria-label the glow searches, so the named door
// actually rings before it opens.
const topBar = readFileSync('src/components/TopBar.tsx', 'utf8');
for (const label of ['السوق العالمي', 'السفارات الثنائية',
  'خريطة العالم', 'صندوق الماس', 'المخزون'])
  ok(`TopBar door aria ${label}`,
    topBar.includes(`aria-label="${label}"`));
const inspector = readFileSync(
  'src/components/Inspector.tsx', 'utf8');
ok('bank door aria in palace panel',
  inspector.includes('aria-label="قصر الشعب وبنك الشعب"'));
// Level step keeps its own named badge beat (V3.2102).
const level = tut.tutorialStepById('level-growth');
const levelBeats = tut.tutorialBeats(level, [], [], 1);
ok('level door unchanged',
  levelBeats[0]?.labelAr === 'اضغط شارة المستوى فوق',
  JSON.stringify(levelBeats));
// Invariant: no beat of any step, either level, is
// the generic unnamed door ever again.
let generic: string[] = [];
for (const s of tut.TUTORIAL_STEPS) {
  for (const lvl of [1, 2]) {
    for (const b of tut.tutorialBeats(s, [], [], lvl))
      if (b.labelAr === 'افتح المكان المضيء')
        generic.push(`${s.id}@${lvl}`);
  }
}
ok('no generic door beat anywhere', generic.length === 0,
  JSON.stringify(generic));
// Use beats and rewards untouched.
let useBad: string[] = [];
for (const s of used) {
  const beats = tut.tutorialBeats(s, [], [],
    s.id === 'bourse-trade' ? 2 : 1);
  const use = beats.find((b: any) => b.id === 'use');
  if (!use || use.labelAr !== s.useLabelAr ||
      use.targetAr !== (s.useTargetAr ?? ''))
    useBad.push(s.id);
}
ok('use beats unchanged', useBad.length === 0,
  JSON.stringify(useBad));
// 390x844: compact card zero overlap with the door
// target and the open panel, inside screen.
const overlap = (a: any, b: any) =>
  Math.max(0, Math.min(a.x + a.w, b.x + b.w) - Math.max(a.x, b.x)) *
  Math.max(0, Math.min(a.y + a.h, b.y + b.h) - Math.max(a.y, b.y));
for (const [name, obstacles, target] of [
  ['door button', [{ x: 0, y: 788, w: 390, h: 56 }],
    { x: 8, y: 792, w: 64, h: 48 }],
  ['build sheet', [{ x: 0, y: 464, w: 390, h: 380 }],
    { x: 300, y: 6, w: 82, h: 44 }],
] as const) {
  const spot = tut.tutorialCardPlacement({ vw: 390, vh: 844,
    card: { w: 374, h: 110 }, obstacles: [...obstacles], target });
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
