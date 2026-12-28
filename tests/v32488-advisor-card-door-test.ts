// V3.2488 — two holes: (1) switching the Pharaonic
// package rebuilt the advisor as a plain manager body
// (cloak/staff/1.12 scale only added at first spawn,
// ensureAdvisorFigure early-returns afterwards);
// (2) the «اختر بطاقة» beat stayed current with the
// build sheet closed (open flag latched), its card
// absent from the DOM, so no ring lit and «وديني
// هناك» pressed nothing. Fix: one idempotent
// decorateAdvisor for spawn + rebuild; beats take
// the live open category — closed/wrong sheet sends
// the beat back to «افتح الفئة» ringing its door,
// chosen/placed never regress.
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
const people = read('src/world3d/peopleAgents.ts');
const overlay = read('src/components/TutorialOverlay.tsx');
const dock = read('src/components/BuildDock.tsx');

ok('version at least V3.2491', Number(GAME_VERSION.replace('V3.', '')) >= 2491, GAME_VERSION);
ok('guard in curated list',
  run.includes('v32488-advisor-card-door-test.ts'));

// --- Root 1: advisor decoration survives package switch ---
const decorate = people.indexOf('private decorateAdvisor');
ok('one decorateAdvisor helper', decorate > 0 &&
  people.split('decorateAdvisor(').length - 1 === 3,
  `${people.split('decorateAdvisor(').length - 1} refs`);
const helper = decorate > 0 ? people.slice(decorate, decorate + 1400) : '';
ok('helper scales 1.12 + cloak + staff + knob, keepWithModel',
  helper.includes('scale.multiplyScalar(1.12)') &&
  helper.includes('advisorCloakGeo') &&
  helper.includes('advisorStaffGeo') &&
  helper.includes('goldTrimMat') &&
  (helper.match(/keepWithModel = true/g) ?? []).length === 3 &&
  helper.includes('advisorDecorated'));
const pharaonic = people.slice(
  people.indexOf('public setPharaonicOutfits'),
  people.indexOf('public sync('));
ok('package-switch rebuild decorates advisor before swap',
  pharaonic.includes('this.decorateAdvisor(built)') &&
  pharaonic.indexOf('this.decorateAdvisor(built)') <
    pharaonic.lastIndexOf('swapBody(this.advisorAgent, built)'));
const ensure = people.slice(
  people.indexOf('private ensureAdvisorFigure'));
ok('spawn uses same helper (no second copy)',
  ensure.includes('this.decorateAdvisor(built)') &&
  !ensure.slice(0, 6000).includes('advisorCloakGeo'));

// --- Root 2: choose-card beat with sheet closed ---
const app = read('src/App.tsx');
const beatsAt = (id: string, flags: string[],
  live?: string | null, themes: string[] = []) => {
  const step = tut.TUTORIAL_STEPS.find((x) => x.id === id)!;
  return (tut.tutorialBeats as (...a: unknown[]) =>
    tut.TutorialBeat[])(step, themes, flags, 1, false, live);
};
const curAt = (...a: Parameters<typeof beatsAt>) =>
  tut.currentTutorialBeat(beatsAt(...a));
// Latched flag + sheet closed: back to open, door target.
let cur = curAt('build-menu', ['build-opened:food'], null);
ok('closed sheet: beat returns to open-food door',
  cur?.id === 'open' &&
  tut.tutorialTargetKey(cur.target) === 'panel:category:food' &&
  cur.labelAr === 'افتح الغذاء والزراعة', `${cur?.id}`);
// Sheet open on the right category: choose the card.
cur = curAt('build-menu', ['build-opened:food'], 'food');
ok('open food sheet: choose well card',
  cur?.id === 'choose' &&
  tut.tutorialTargetKey(cur.target) === 'card:well', `${cur?.id}`);
// Wrong category open: still the food door, no absent card.
cur = curAt('build-menu', ['build-opened:food'], 'trade');
ok('wrong category open: beat stays on food door',
  cur?.id === 'open', `${cur?.id}`);
// No live value (legacy callers): latched-flag law kept.
cur = curAt('build-menu', ['build-opened:food'], undefined);
ok('undefined live: flag law unchanged (choose)',
  cur?.id === 'choose', `${cur?.id}`);
// Chosen/placed never regress when the sheet closes.
cur = curAt('build-menu',
  ['build-opened:food', 'theme-chosen:well'], null);
ok('chosen + closed sheet: place, no regress',
  cur?.id === 'place', `${cur?.id}`);
const placedBeats = beatsAt('build-menu',
  ['build-placed'], null, ['well']);
ok('placed + closed sheet: all beats done',
  placedBeats.every((b) => b.done));
// Theme + chain steps walk the same live law.
cur = curAt('water-well', ['build-opened:food'], null);
ok('water-well closed sheet: open beat', cur?.id === 'open');
cur = curAt('chain-build', ['build-opened:food'], null);
ok('chain-build closed sheet: open beat', cur?.id === 'open');
cur = curAt('chain-build', ['build-opened:food'], 'food');
ok('chain-build open sheet: choose card', cur?.id === 'choose');
// Build-conditions «؟» lives in the sheet too.
cur = curAt('build-conditions', ['build-opened'], null);
ok('build-conditions closed sheet: open beat',
  cur?.id === 'open', `${cur?.id}`);
cur = curAt('build-conditions', ['build-opened'], 'food');
ok('build-conditions open sheet: use beat',
  cur?.id === 'use', `${cur?.id}`);
ok('category door published in both layouts (always mounted)',
  (dock.match(/data-tutorial-target=\{`panel:category:\$\{cat\}`\}/g)
    ?? []).length === 2);
ok('card only inside open sheet/panel (absent when closed)',
  dock.includes('isNarrow && openCategory') &&
  dock.includes('!isNarrow && openCategory'));
ok('overlay takes live open category into tutorialBeats',
  overlay.includes('openBuildCategory') &&
  /tutorialBeats\(step, buildingThemes, practiceFlags, playerLevel, replay, openBuildCategory,/
    .test(overlay));
ok('App passes raw openBuildCategory (not narrow-gated)',
  app.includes('openBuildCategory={openBuildCategory}'));

// 390x844 + 844x390 models (both isNarrow <=1023.5):
// bottom bar 64px, category door 48x52 inside it,
// sheet capped 45dvh, guide/ring pressables >=44px.
for (const [w, h] of [[390, 844], [844, 390]] as const) {
  const doorW = 48, doorH = 52, barH = 64;
  const sheetCap = Math.floor(h * 0.45);
  ok(`${w}x${h} door fits bar, sheet cap sane`,
    doorW <= w && doorH <= barH && doorH >= 44 &&
    sheetCap > 100 && sheetCap < h,
    `sheetCap=${sheetCap}`);
}
ok('dock door/sheet classes match model',
  dock.includes('w-12 h-[52px]') &&
  dock.includes('max-h-[45dvh]') &&
  dock.includes('h-[64px]'));

// --- Instinct live V3.2486: guide must open/fly for
// real and never advance by itself; only the player's
// own press on the real control advances a beat. ---
const guideAction = (tut as Record<string, unknown>)
  .tutorialGuideAction as ((b: unknown) => string) | undefined;
const useDoorKey = (tut as Record<string, unknown>)
  .tutorialUseDoorKey as ((id: string) => string | null) | undefined;
ok('tutorialGuideAction exported', typeof guideAction === 'function');
const beatOf = (id: string, flags: string[], live?: string | null) =>
  tut.currentTutorialBeat(beatsAt(id, flags, live));
ok('guide on open beat reveals the door',
  guideAction?.(beatOf('build-menu', [], null)) === 'open-door');
ok('guide on choose beat scrolls only, never chooses',
  guideAction?.(beatOf('build-menu', ['build-opened:food'], 'food'))
    === 'scroll-only');
ok('guide on use beat opens the place, never uses it',
  guideAction?.(beatOf('advisor-goals', ['advisor-opened']))
    === 'open-place');
ok('guide on place beat flies to the mark',
  guideAction?.(beatOf('build-menu',
    ['build-opened:food', 'theme-chosen:well'], null)) === 'fly-place');
ok('guide on locked/none does nothing',
  guideAction?.(beatOf('bourse-trade', [])) === 'none' &&
  guideAction?.(null) === 'none');
ok('use-door keys for typed places',
  useDoorKey?.('advisor-goals') === 'panel:advisor-goals' &&
  useDoorKey?.('satisfaction') === 'panel:satisfaction' &&
  useDoorKey?.('goals-claim') === 'panel:goals-claim' &&
  useDoorKey?.('level-growth') === 'panel:level-badge' &&
  useDoorKey?.('no-such-step') === null);
// Player path, both sizes share the same beat law:
// guide reveals -> player opens -> choose waits for the player's card
// press -> place waits for real placement.
let path = beatOf('build-menu', [], null);
ok('path1 guide reveals, beat still open until player press',
  path?.id === 'open' && guideAction?.(path) === 'open-door');
path = beatOf('build-menu', ['build-opened:food'], 'food');
ok('path2 sheet live: choose, guide cannot choose',
  path?.id === 'choose' && guideAction?.(path) === 'scroll-only');
path = beatOf('build-menu',
  ['build-opened:food', 'theme-chosen:well'], null);
ok('path3 player chose: place, guide flies only',
  path?.id === 'place' && guideAction?.(path) === 'fly-place');
const pressSrc = overlay.slice(
  overlay.indexOf('const pressGuideTarget'),
  overlay.indexOf('const beatDoneCount'));
ok('press clicks only route doors, never target',
  pressSrc.includes("action === 'open-door'") &&
  pressSrc.includes('tutorialGuideRouteKeys') &&
  pressSrc.includes("aria-expanded"));
ok('ring never blocks the real press under it',
  overlay.includes('data-tutorial-guide-ring') &&
  overlay.includes('pointer-events-none fixed rounded-2xl border-4') &&
  !overlay.includes('<button type="button" data-tutorial-guide-ring'));
ok('guide button text never cut (nowrap, shrink-0)',
  /whitespace-nowrap[^"]*وديني|وديني هناك/.test(overlay) &&
  overlay.includes('shrink-0 whitespace-nowrap'));
for (const [w, h] of [[390, 844], [844, 390]] as const) {
  const bar = Math.min(360, w - 16);
  const guide = 119, close = 44, counter = 30, gaps = 16, pad = 22;
  const label = bar - guide - close - counter - gaps - pad;
  ok(`${w}x${h} bar: guide full, label >=100px`,
    bar === 360 && label >= 100, `label=${label}`);
}
ok('place fly recomputes mark, never flies to 0,0',
  app.includes('pickTutorialFlyMark') &&
  read('src/world3d/WorldEngine.ts')
    .includes('x === 0 && z === 0'));
// Readable character / advisor / contact shadow.
const modelSrc = read('src/world3d/citizenModel.ts');
const peopleSrc = people;
ok('model silhouette widened 1.18, height law kept',
  modelSrc.includes('CITIZEN_MODEL_WIDTH_SCALE = 1.18') &&
  modelSrc.includes('CITIZEN_MODEL_HEIGHT = 2.13'));
ok('shemagh plain white tint, advisor gold kept',
  peopleSrc.includes('0xf8f4ea') &&
  peopleSrc.includes('0xd4af37'));
ok('advisor spot capped near palace doorstep',
  peopleSrc.includes('for (const sideDist of [1.1, 1.9])'));
const textures = read('src/world3d/textures.ts');
const shadowFn = textures.slice(
  textures.indexOf('createBuildingContactShadowTexture'));
const stops = [...shadowFn.matchAll(
  /addColorStop\(([0-9.]+), 'rgba\(26, 18, 10, ([0-9.]+)\)'\)/g)]
  .map((m) => [parseFloat(m[1]), parseFloat(m[2])] as const);
const alphaAt = (t: number) => {
  for (let i = 1; i < stops.length; i++) {
    if (t <= stops[i][0]) {
      const [x0, y0] = stops[i - 1], [x1, y1] = stops[i];
      return (y0 + (y1 - y0) * (t - x0) / (x1 - x0)) * 0.96;
    }
  }
  return 0;
};
const edgeAlpha = alphaAt(5.3 / 6.3 / (62 / 64));
console.log(`building shadow edge alpha=${edgeAlpha.toFixed(3)}`);
ok('contact shadow plainly dark at foundation edge (>0.45)',
  edgeAlpha > 0.45, `${edgeAlpha}`);
ok('contact shadow raised above foundation',
  read('src/world3d/buildings.ts')
    .includes('blobShadow.position.y = 0.09'));

let sim: any = createFreshGameState(7);
const t0 = Date.now();
for (let i = 0; i < 60; i++)
  sim = gameReducer(sim, { type: 'TICK', now: t0 + i * 1000 } as never);
ok('60 ticks bounded', sim.satisfaction >= 0 &&
  sim.satisfaction <= 100 && Number.isFinite(sim.gold));
console.log(`sim60 gold=${sim.gold} pop=${sim.population} sat=${sim.satisfaction}`);
console.log(`\n${pass}/${pass + fail} passed`);
if (fail) process.exit(1);
