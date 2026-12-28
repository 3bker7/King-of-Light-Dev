// V3.2104 — owner tutorial defect follow-up (team
// research): «أهلًا بك يا ملك» is the only beatless
// step, and tutorialIdleHint fell back to step.textAr
// when no current beat exists — so at 40s it ordered
// «اضغط دلوقتي: دي خزنتك، ذهبك هنا يبني مملكتك.»,
// pressing the explanation text itself, while the
// real finish is «فهمت، التالي». Same root hit any
// step whose beats were all done before it showed
// (pre-existing practice, no live finish): «اضغط
// دلوقتي: ابنِ بئرًا شغالًا…» for a standing well.
// Choice recorded (Ahmed choices rule, team research
// changed the design): honest hint naming the real
// فهمت button instead of inventing a treasury-ledger
// practice for the zero-reward welcome (long ledger
// panel in minute one, covering the next step) and
// instead of silencing the hint (V3.2066 no-silence
// law). Completion/reward laws unchanged.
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
    "'tests/v32104-tutorial-welcome-idle-hint-test.ts'"));
const tut: any = await import('../src/game/tutorial');
const words = (s: string) =>
  (s ?? '').split(/\s+/).filter(Boolean).length;
const step = tut.tutorialStepById('welcome-treasury');
// V3.2747: welcome stays zero-reward; practice is the
// real treasury opening, not فهمت alone.
ok('welcome zero-reward, treasury practice',
  step?.rewardGold === 0 &&
  step?.practiceFlag === 'treasury-opened' &&
  !step?.practiceTheme, JSON.stringify(step));
const beats = tut.tutorialBeats(step, [], [], 1);
ok('welcome has one open beat', beats.length === 1 && beats[0].id === 'open');
ok('finish is the real opening, then celebrate',
  tut.practiceDone(step, [], []) === false &&
  tut.practiceDone(step, [], ['treasury-opened']) === true &&
  tut.tutorialPressOutcome(true, false) === 'celebrate');
// Idle hints name the real button, never the text.
const idle8 = tut.tutorialIdleHint(step, beats, 8000);
ok('8s hint points at the lit treasury (true)',
  idle8?.textAr === 'بص على المكان المضيء، أنا معاك.',
  idle8?.textAr);
const idle20 = tut.tutorialIdleHint(step, beats, 20000);
// V3.2747: hint names the real beat press.
ok('20s hint names the treasury press',
  idle20?.textAr === 'لسه معاك: اضغط ذهب الخزينة فوق', idle20?.textAr);
const idle40 = tut.tutorialIdleHint(step, beats, 40000);
ok('40s hint orders the treasury press, not the text',
  idle40?.textAr === 'اضغط دلوقتي: اضغط ذهب الخزينة فوق' &&
  !idle40.textAr.includes('دي خزنتك'), idle40?.textAr);
ok('hints under 12 words',
  words(idle20.textAr) < 12 && words(idle40.textAr) < 12);
// Same root: all beats done before the step showed.
const well = tut.tutorialStepById('water-well');
const wellBeats = tut.tutorialBeats(well, ['well'],
  ['build-opened:food', 'theme-chosen:well'], 1);
ok('standing well: every beat done',
  tut.currentTutorialBeat(wellBeats) === null,
  JSON.stringify(wellBeats));
const well40 = tut.tutorialIdleHint(well, wellBeats, 40000);
ok('all-done 40s hint names فهمت, not rebuilding',
  well40?.textAr === 'اضغط دلوقتي: زر فهمت تحت',
  well40?.textAr);
// Unfinished beats keep their exact orders.
const freshWell = tut.tutorialBeats(well, [], [], 1);
const fresh40 = tut.tutorialIdleHint(well, freshWell, 40000);
ok('unfinished beat order unchanged',
  fresh40?.textAr ===
    `اضغط دلوقتي: ${freshWell[0].labelAr}`, fresh40?.textAr);
const placeBeats = tut.tutorialBeats(well, [],
  ['build-opened:food', 'theme-chosen:well'], 1);
const place40 = tut.tutorialIdleHint(well, placeBeats, 40000);
ok('placement order still never says اضغط',
  place40?.textAr === 'يلا دلوقتي: حطه على علامة زرقاء',
  place40?.textAr);
const locked = tut.tutorialStepById('services-faith');
const lockedBeats = tut.tutorialBeats(locked, [], [], 1);
const locked40 = tut.tutorialIdleHint(locked, lockedBeats, 40000);
ok('locked hint stays calm, no press order',
  locked40?.level === 1 &&
  !locked40.textAr.includes('اضغط دلوقتي'), locked40?.textAr);
// Invariant: no step's 40s hint ever orders its own
// explanation text, at either level, fresh or done.
let bad: string[] = [];
for (const s of tut.TUTORIAL_STEPS) {
  for (const lvl of [1, 2]) {
    const b = tut.tutorialBeats(s, [], [], lvl);
    const h = tut.tutorialIdleHint(s, b, 40000);
    if (h?.textAr.includes(s.textAr)) bad.push(`${s.id}@${lvl}`);
    const doneBeats = b.map((x: any) => ({ ...x, done: true }));
    const h2 = tut.tutorialIdleHint(s, doneBeats, 40000);
    if (h2?.textAr !== 'اضغط دلوقتي: زر فهمت تحت')
      bad.push(`${s.id}@${lvl}-done:${h2?.textAr}`);
  }
}
ok('no 40s hint orders the explanation text',
  bad.length === 0, JSON.stringify(bad));
// 390x844: top HUD obstacle, treasury chip target;
// compact card zero overlap, inside screen.
const overlap = (a: any, b: any) =>
  Math.max(0, Math.min(a.x + a.w, b.x + b.w) - Math.max(a.x, b.x)) *
  Math.max(0, Math.min(a.y + a.h, b.y + b.h) - Math.max(a.y, b.y));
for (const [name, obstacles, target] of [
  ['treasury chip', [{ x: 0, y: 0, w: 390, h: 56 }],
    { x: 300, y: 6, w: 82, h: 44 }],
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
