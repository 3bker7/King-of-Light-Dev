// V3.2491 — Instinct live V3.2488: «وديني هناك»
// opened the panel and the text advanced (step 1),
// step 2 matched, step 3 camera fly measured (0,0).
// Law: guide only reveals/opens the route; progress
// is the player's own press on the target itself.
// Mark fly recomputes a real valid mark and moves.
// Remainder: typed ring twin visibility, bank door
// two jumps, route-request aria-expanded.
import { readFileSync } from 'node:fs';
import { GAME_VERSION } from '../src/game/updateGuard';
import * as T from '../src/game/tutorial';
import { createFreshGameState, gameReducer } from '../src/game/gameState';

let pass = 0, fail = 0;
const ok = (n: string, c: boolean, d = '') => {
  c ? pass++ : fail++;
  console.log(`${c ? 'PASS' : 'FAIL'} ${n}${c ? '' : ' ' + d}`);
};
const read = (p: string) => readFileSync(p, 'utf8');
const beat = (id: string, kind: string, extra: object = {}) =>
  ({ id, labelAr: '', targetAr: '', done: false,
    target: { kind, ...extra } }) as never;

ok('version at least V3.2491', Number(GAME_VERSION.replace('V3.', '')) >= 2491, GAME_VERSION);
ok('guard in curated list', read('scripts/run-tests.mjs')
  .includes('v32491-guide-player-press-test.ts'));

// Guide law: open reveals, never presses the target.
ok('open beat reveals door only',
  T.tutorialGuideAction(beat('open', 'panel', { id: 'category:food' }))
    === 'open-door');
ok('choose scrolls only',
  T.tutorialGuideAction(beat('choose', 'card', { theme: 'well' }))
    === 'scroll-only');
ok('use opens place route',
  T.tutorialGuideAction(beat('use', 'panel', { id: 'x:use' }))
    === 'open-place');
ok('place flies',
  T.tutorialGuideAction(beat('place', 'place', { theme: 'well' }))
    === 'fly-place');
const overlay = read('src/components/TutorialOverlay.tsx');
const pressSeg = overlay.slice(overlay.indexOf('pressGuideTarget'),
  overlay.indexOf('beatDoneCount'));
ok('guide never clicks target element',
  pressSeg.includes("action === 'open-door'") &&
  pressSeg.includes('route.click()'));
ok('guide passes place theme to fly',
  pressSeg.includes('beat.target.theme'));

// Typed ring: clipped/covered twin loses to shown twin,
// both phone sizes; wide-short and <quarter rejected.
const pickTyped = (T as Record<string, unknown>)
  .pickTypedGlowTarget as
  ((c: object[]) => { label: string } | null) | undefined;
for (const [vw, vh] of [[390, 844], [844, 390]]) {
  const clipped = { label: 'clipped', typed: true, w: 64, h: 52,
    x: vw - 16, y: 100, vw, vh, insideTutorial: false };
  const shown = { label: 'shown', typed: true, w: 64, h: 52,
    x: 40, y: 100, vw, vh, insideTutorial: false };
  ok(`typed shown twin wins ${vw}x${vh}`,
    pickTyped?.([clipped, shown])?.label === 'shown');
  const covered = { ...shown, label: 'covered', cover: 0.9 };
  ok(`typed covered twin loses ${vw}x${vh}`,
    pickTyped?.([covered, shown])?.label === 'shown');
}
ok('typed wide-short rejected', pickTyped?.([
  { label: 'bar', typed: true, w: 386, h: 76, x: 2, y: 766,
    vw: 390, vh: 844, insideTutorial: false }]) === null);
ok('guide reveals shown twin, route checks aria-expanded',
  pressSeg.includes('visibleFraction') &&
  pressSeg.includes("getAttribute('aria-expanded') !== 'true'"));
ok('overlay uses typed picker',
  overlay.includes('pickTypedGlowTarget(candidates)'));

// Bank: one guide press chains palace -> bank door;
// player presses bank door, then section.
ok('bank door id is bank door',
  T.tutorialDoorId('bank-wages') === 'bank-wages');
ok('inspector publishes bank door',
  read('src/components/Inspector.tsx')
    .includes('data-tutorial-target="panel:bank-wages"'));
const routeKeys = (T as Record<string, unknown>)
  .tutorialGuideRouteKeys as
  ((s: string, b: never) => string[]) | undefined;
ok('bank open route is palace only',
  JSON.stringify(routeKeys?.('bank-wages',
    beat('open', 'panel', { id: 'bank-wages' })))
    === '["panel:palace"]');
ok('bank use route chains palace+bank',
  JSON.stringify(routeKeys?.('bank-wages',
    beat('use', 'panel', { id: 'bank-wages:use' })))
    === '["panel:palace","panel:bank-wages"]');
ok('choose route opens its category',
  JSON.stringify(routeKeys?.('build-menu',
    beat('choose', 'card', { theme: 'well' })))
    === '["panel:category:food"]');

// Route request expands a sub-panel: aria truth.
const inspector = read('src/components/Inspector.tsx');
ok('route request aria-expanded',
  inspector.includes("route.id === 'request'") &&
  inspector.includes('aria-expanded={route.id === \'request\'') &&
  inspector.includes('aria-controls={route.id === \'request\''));

// Fly: recompute, distinct from camera when possible.
const pickFly = (T as Record<string, unknown>)
  .pickTutorialFlyMark as
  ((m: object[], c: object) => { pos: { x: number } } | null)
  | undefined;
const marks = [{ pos: { x: 45, z: 45 } }, { pos: { x: 55, z: 45 } },
  { pos: { x: 75, z: 45 } }];
ok('fly moves to distinct valid mark',
  pickFly?.(marks, { x: 45, z: 45 })?.pos.x === 55);
ok('fly nearest when camera away',
  pickFly?.(marks, { x: 90, z: 45 })?.pos.x === 75);
ok('fly none when no mark',
  pickFly?.([], { x: 45, z: 45 }) === null);
const app = read('src/App.tsx');
const flySeg = app.slice(app.indexOf('onGuidePlace='));
ok('app guide fly recomputes valid marks',
  flySeg.slice(0, 1800).includes('pickTutorialFlyMark') &&
  flySeg.slice(0, 1800).includes('validPlacementPlots'));

// Sim: 60 ticks finite, no economy drift claim.
let s = createFreshGameState();
for (let i = 0; i < 60; i++) s = gameReducer(s, { type: 'TICK' } as never);
ok('sim60 finite', Number.isFinite(s.gold), String(s.gold));

console.log(`v32491: ${pass}/${pass + fail}`);
if (fail) process.exit(1);
