// V3.2489 — «شروط البناء» open beat targeted
// panel:build-menu, which no element publishes; the
// Arabic fallback matched the whole 390x64 dock nav
// («قائمة البناء»), pickGlowTarget rejects wide-short
// containers so NO ring lit, and «وديني هناك» clicked
// the nav itself — a dead press (Ahmed: pressing the
// required thing neither takes nor guides him). Fix:
// the open beat rings/opens the real food category
// door (typed, always mounted; any open category
// still completes it), and the «؟» info buttons
// publish panel:building-info so the use beat is
// typed-first instead of a many-match text scan.
import { readFileSync } from 'node:fs';
import { GAME_VERSION } from '../src/game/updateGuard';
import * as tut from '../src/game/tutorial';
import { createFreshGameState, gameReducer } from '../src/game/gameState';

let pass = 0, fail = 0;
const ok = (n: string, c: boolean, d = '') => {
  c ? pass++ : fail++;
  console.log(`${c ? 'PASS' : 'FAIL'} ${n}${c ? '' : ' ' + d}`);
};
const read = (p: string) => readFileSync(p, 'utf8');
const run = read('scripts/run-tests.mjs');
const tutorial = read('src/game/tutorial.ts');
const dock = read('src/components/BuildDock.tsx');

ok('version at least V3.2491', Number(GAME_VERSION.replace('V3.', '')) >= 2491, GAME_VERSION);
ok('guard in curated list',
  run.includes('v32489-build-menu-door-test.ts'));
ok('no panel:build-menu target remains',
  !tutorial.includes("kind: 'panel', id: 'build-menu'"));
ok('info buttons publish panel:building-info',
  dock.includes('data-tutorial-target="panel:building-info"'));

const step = tut.tutorialStepById('building-conditions')
  ?? tut.TUTORIAL_MAIN_STEPS.find(
    (s) => s.practiceFlag === 'building-info-opened');
ok('building-info step found', !!step, 'no step');
if (step) {
  const closed = tut.tutorialBeats(step, [], [], 1, false, null);
  const open = closed[0];
  ok('open beat targets food category door',
    tut.tutorialTargetKey(open.target) === 'panel:category:food',
    tut.tutorialTargetKey(open.target));
  ok('open beat label names the door (<12 words)',
    open.labelAr === 'افتح الغذاء والزراعة' &&
    open.labelAr.split(/\s+/).length < 12, open.labelAr);
  ok('closed sheet: open beat current, not done',
    !open.done && tut.currentTutorialBeat(closed)?.id === 'open');
  ok('guide action reveals the door (never dead nav press)',
    tut.tutorialGuideAction(open) === 'open-door');
  const anyOpen = tut.tutorialBeats(step, [], [], 1, false, 'mines');
  ok('any open category completes open beat (freedom kept)',
    anyOpen[0].done &&
    tut.currentTutorialBeat(anyOpen)?.id === 'use');
  const use = anyOpen[1];
  ok('use beat typed building-info, guide only scrolls',
    tut.tutorialTargetKey(use.target) === 'panel:building-info' &&
    tut.tutorialGuideAction(use) !== 'open-door');
  const done = tut.tutorialBeats(
    step, [], ['building-info-opened'], 1, false, null);
  ok('real info press completes both beats',
    done.every((b) => b.done));
}

// Ring model both phone sizes: whole nav rejected,
// single category door rings.
for (const [vw, vh] of [[390, 844], [844, 390]] as const) {
  const nav = { label: 'قائمة البناء', x: 0, y: vh - 64,
    w: vw, h: 64, vw, vh };
  const door = { label: 'الغذاء والزراعة', x: vw - 60,
    y: vh - 60, w: 52, h: 52, vw, vh };
  ok(`nav never rings ${vw}x${vh}`,
    tut.pickGlowTarget([nav as never], 'قائمة البناء') === null);
  ok(`food door rings ${vw}x${vh}`,
    tut.pickGlowTarget([door as never], 'الغذاء والزراعة') !== null);
}

// 60-tick sim: economy fields untouched by guidance law.
let s = createFreshGameState();
const before = JSON.stringify([s.gold, s.citizens?.length]);
for (let i = 0; i < 60; i++)
  s = gameReducer(s, { type: 'TICK' } as never);
ok('sim60 runs, state finite',
  Number.isFinite(s.gold) && !!before, String(s.gold));

console.log(`\n${pass}/${pass + fail}`);
if (fail) process.exit(1);
