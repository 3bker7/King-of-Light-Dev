// V3.2100 — owner tutorial defect follow-up:
// «خريطة العالم» use beat ordered «اضغط مملكة على
// الخريطة», but the generic micro-use latch completed
// worldmap-used on ANY button after worldmap-opened —
// refresh, zoom, recenter, copy-id, any HUD button
// even after closing — with no kingdom pressed; the
// canvas and the search/adjacent rows carried no
// «اضغط مملكة» name for the glow, and the empty state
// (no kingdoms shown) was text only with no safe act,
// so the ordered press could not exist.
// Choice recorded (Ahmed choices rule, team
// research): real act kept instead of rewording
// away — canvas hit, search row and adjacent-
// neighbour press report the real other-kingdom uid,
// rows named «اضغط مملكة: …» so the glow rings them
// (canvas carries no per-kingdom aria; its hit
// callback is the proof, not a whole-canvas ring).
// No others shown: safe «اضغط مملكتي» act (pressing
// own kingdom literally, spends nothing). No
// kingdoms at all: refresh is a retry with NO latch
// — never a fake completion. No press finishes
// worldmap-used; App latches it only from that
// report while the map is open; worldmap-opened
// alone finishes only the door beat.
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
    "'tests/v32100-tutorial-worldmap-used-kingdom-only-test.ts'"));
const tut: any = await import('../src/game/tutorial');
const words = (s: string) => s.split(/\s+/).filter(Boolean).length;
const step = tut.tutorialStepById('world-map');
ok('step practice flag is worldmap-used',
  step?.practiceFlag === 'worldmap-used', step?.practiceFlag);
ok('use label orders pressing a kingdom',
  step?.useLabelAr === 'اضغط مملكة على الخريطة', step?.useLabelAr);
ok('use label under 12 words', words(step.useLabelAr) < 12);
ok('practice hint under 12 words',
  words(step.practiceHintAr) < 12, step?.practiceHintAr);
ok('step text under 12 words', words(step.textAr) < 12, step.textAr);
ok('use beat rings the real kingdom press',
  step?.useTargetAr === 'اضغط مملكة', step?.useTargetAr);
// No press completes worldmap-used — the real kingdom
// press report does.
const counts = (flag: string, name: string, disabled = false) =>
  tut.tutorialUsePressCounts?.(flag, name, disabled);
ok('kingdom press alone never counts generically',
  counts('worldmap-used', 'اضغط مملكة: نور') === false);
ok('refresh/zoom/copy/HUD never count',
  counts('worldmap-used', 'تحديث الخريطة') === false &&
  counts('worldmap-used', 'تكبير') === false &&
  counts('worldmap-used', 'العودة لمملكتي') === false &&
  counts('worldmap-used', 'نسخ') === false &&
  counts('worldmap-used', 'افتح البورصة') === false &&
  counts('worldmap-used', 'ذهب الخزينة') === false);
ok('close/back/cancel/skip never count',
  counts('worldmap-used', 'إغلاق') === false &&
  counts('worldmap-used', 'ارجع') === false);
// Only a really-listed kingdom (or the empty safe
// act) counts.
const act = (id: any, ids: any, mine: any = 'uid-me') =>
  tut.tutorialWorldMapKingdomCounts?.(id, ids, mine);
ok('real listed other kingdom counts',
  act('uid-a', ['uid-me', 'uid-a']) === true &&
  act('uid-b', ['uid-a', 'uid-b']) === true);
ok('own uid alone never counts',
  act('uid-me', ['uid-me', 'uid-a']) === false);
ok('no-others safe act counts',
  act(tut.TUTORIAL_WORLDMAP_EMPTY, ['uid-me']) === true &&
  tut.TUTORIAL_WORLDMAP_EMPTY === 'empty-mine');
ok('stale/unknown/empty/null never count',
  act('uid-gone', ['uid-a']) === false &&
  act('', ['uid-a']) === false &&
  act(null, ['uid-a']) === false &&
  act(undefined, undefined) === false &&
  act('uid-a', null) === false &&
  act('uid-a', []) === false);
// Earlier steps still press-proof.
ok('earlier steps still press-proof',
  counts('notifications-used', 'اضغط تنبيه: برقية') === false &&
  counts('advisor-used', 'اضغط خطوة المستشار') === false);
// Panel: canvas/rows named + reporting uid; empty act.
const panel = readFileSync(
  'src/components/WorldMapOverlay.tsx', 'utf8');
ok('canvas carries no fake whole-canvas glow name',
  !panel.includes("aria-label={visibleKingdoms.length") &&
  panel.includes('aria-label="خريطة العالم"'));
ok('canvas hit reports its real kingdom uid',
  panel.includes(': hit.uid)'));
ok('canvas miss/drag reports nothing',
  panel.indexOf('setSelectedUid(hit ? hit.uid : null)') <
    panel.indexOf('onTutorialKingdomUse?.(') &&
  panel.includes('if (hit) onTutorialKingdomUse?.('));
ok('own canvas hit counts only with no others',
  panel.includes("hit.uid === myUid && nearestOtherKingdoms.length === 0") &&
  panel.includes("? 'empty-mine' : hit.uid"));
ok('search row named for the glow',
  panel.includes('aria-label={`اضغط مملكة: ${k.nameAr}`}'));
ok('search row reports its real kingdom uid',
  panel.includes('onTutorialKingdomUse?.(k.uid)'));
ok('adjacent neighbour named for the glow',
  panel.split('aria-label={`اضغط مملكة: ${k.nameAr}`}').length - 1 >= 2);
ok('no-others state has safe own-kingdom act',
  panel.includes('aria-label="اضغط مملكة: مملكتي"') &&
  panel.includes("onTutorialKingdomUse?.('empty-mine')"));
ok('own act only when no others and mine listed',
  panel.includes('nearestOtherKingdoms.length === 0 && myUid') &&
  panel.includes('kingdomByUid.has(myUid)'));
ok('own act is a real 44px button',
  /اضغط مملكة: مملكتي"[\s\S]{0,300}min-h-11/.test(panel) ||
  /min-h-11[\s\S]{0,300}اضغط مملكة: مملكتي/.test(panel));
ok('empty state refresh is retry with no latch',
  panel.includes('visibleKingdoms.length === 0') &&
  panel.includes('aria-label="تحديث الخريطة"') &&
  !panel.includes('empty-refresh'));
ok('empty lines under 12 words',
  panel.includes('مفيش ممالك ظاهرة دلوقتي.') &&
  panel.includes('مفيش ممالك تانية ظاهرة دلوقتي.') &&
  words('مفيش ممالك تانية ظاهرة دلوقتي.') < 12);
const app = readFileSync('src/App.tsx', 'utf8');
ok('App latches worldmap-used from real kingdom only',
  app.includes('tutorialWorldMapKingdomCounts(kingdomUid,') &&
  app.includes("'worldmap-used'"));
ok('latch only while world map open',
  app.includes('if (worldMapOpen &&') &&
  app.indexOf('if (worldMapOpen &&') <
    app.indexOf('tutorialWorldMapKingdomCounts(kingdomUid,'));
ok('latch checks the live kingdom list',
  app.includes('worldKingdoms.map((k) => k.uid)') &&
  app.includes('worldUser?.uid ?? null'));
ok('worldmap-opened door stays separate',
  app.includes("[worldMapOpen, 'worldmap-opened']"));
const overlay = readFileSync(
  'src/components/TutorialOverlay.tsx', 'utf8');
ok('overlay applies press classifier',
  overlay.includes('tutorialUsePressCounts(flag, name'));
// Beats: door alone leaves use current; real act
// finishes every beat, even done directly.
const opened = tut.tutorialBeats(step, [],
  ['worldmap-opened'], 2);
ok('worldmap-opened alone leaves use beat current',
  tut.currentTutorialBeat(opened)?.id === 'use',
  JSON.stringify(opened));
const used = tut.tutorialBeats(step, [],
  ['worldmap-opened', 'worldmap-used'], 2);
ok('worldmap-used finishes every beat',
  tut.currentTutorialBeat(used) === null, JSON.stringify(used));
const direct = tut.tutorialBeats(step, [],
  ['worldmap-used'], 2);
ok('direct real act finishes every beat',
  tut.currentTutorialBeat(direct) === null, JSON.stringify(direct));
// 390x844: world map panel w-full max-w-700 inside
// p-3 => x=12 w=366, max-h 88dvh=743 centered
// y~50..793; header ~68, search ~60, canvas h-340
// approx y=190..530 x=12..378; empty-act button in
// bottom prompt approx x=24 y=700 w=150 h=44; a
// search row approx x=28 y=250 w=334 h=44. While
// waiting the tutorial card is compact ~96px. Card
// inside screen, zero overlap with either target.
const panelBox = { x: 12, y: 50, w: 366, h: 743 };
const canvasBox = { x: 12, y: 190, w: 366, h: 340 };
const emptyButton = { x: 24, y: 700, w: 150, h: 44 };
const searchRow = { x: 28, y: 250, w: 334, h: 44 };
const overlap = (a: any, b: any) =>
  Math.max(0, Math.min(a.x + a.w, b.x + b.w) - Math.max(a.x, b.x)) *
  Math.max(0, Math.min(a.y + a.h, b.y + b.h) - Math.max(a.y, b.y));
for (const [name, target] of [
  ['canvas', canvasBox],
  ['empty-act button', emptyButton],
  ['search row', searchRow],
] as const) {
  const spot = tut.tutorialCardPlacement({ vw: 390, vh: 844,
    card: { w: 374, h: 96 }, obstacles: [panelBox],
    target });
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
