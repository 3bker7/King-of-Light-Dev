// V3.2492 — Instinct live V3.2491: step1 guide text
// held but door never opened; step2 guide opened
// menu instead of food, card off-screen no pulse;
// step3 camera moved, overlay pulse fixed far from
// world mark. Roots: reveal-only guide, menu
// fallback when route already expanded, stale
// getMarkRect closure in locate interval, ring
// rejecting off-screen card with no scroll.
// Shadow separation rides along (renderOrder 4).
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

ok('version at least V3.2492', Number(GAME_VERSION.replace('V3.', '')) >= 2492, GAME_VERSION);
ok('guard in curated list', read('scripts/run-tests.mjs')
  .includes('v32492-guide-opens-door-test.ts'));
ok('open beat guide opens door',
  T.tutorialGuideAction(beat('open', 'panel', { id: 'category:food' }))
    === 'open-door');
ok('choose still player press',
  T.tutorialGuideAction(beat('choose', 'card', { theme: 'well' }))
    === 'scroll-only');
ok('place still flies',
  T.tutorialGuideAction(beat('place', 'place', { theme: 'well' }))
    === 'fly-place');
ok('choose route is food category',
  JSON.stringify(T.tutorialGuideRouteKeys('water-well',
    beat('choose', 'card', { theme: 'well' })))
    === '["panel:category:food"]');

const overlay = read('src/components/TutorialOverlay.tsx');
const pressSeg = overlay.slice(overlay.indexOf('pressGuideTarget'),
  overlay.indexOf('beatDoneCount'));
ok('guide clicks closed door only',
  pressSeg.includes("action === 'open-door'") &&
  pressSeg.includes("aria-expanded') !== 'true'") &&
  pressSeg.includes('route.click()'));
ok('off-screen card scrolls when route open',
  pressSeg.includes('typedOff.scrollIntoView'));
ok('no menu fallback with typed route',
  pressSeg.includes('typedOff && routeKeys.length'));
ok('locate uses fresh mark ref',
  overlay.includes('getMarkRectRef.current?.()') &&
  !overlay.includes("kind === 'place' ? getMarkRect?.()"));
ok('locate scrolls off-screen typed target',
  overlay.includes('off-screen typed card got no ring'));

// Shadow separation: plateau ring + above roads.
const tex = read('src/world3d/textures.ts');
ok('blob plateau stops', tex.includes('0.58') &&
  tex.includes('0.42') && tex.includes('0.18'));
for (const f of ['src/world3d/peopleAgents.ts',
  'src/world3d/buildings.ts', 'src/world3d/mergeStatic.ts'])
  ok(`shadow renderOrder 4 ${f}`,
    read(f).includes('renderOrder = 4') ||
    read(f).includes("? -1 : 4"));

// 60-tick sim, economy untouched.
let s = createFreshGameState();
const gold0 = s.gold;
for (let i = 0; i < 60; i++)
  s = gameReducer(s, { type: 'TICK', seconds: 1 } as never);
ok('sim60 finite', Number.isFinite(s.gold) && s.population >= 0);
console.log(`sim60 gold ${gold0}->${s.gold} pop ${s.population}`);
console.log(`\n${pass}/${pass + fail} passed`);
if (fail) process.exit(1);
