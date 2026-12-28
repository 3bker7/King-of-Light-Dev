// V3.2478 — Instinct live 13:56 on V3.2477:
// choosing well again: camera did not fly
// (shift 0,0), blue marks zero, place beat ✓
// before placing, three ✓, glow 386px whole
// dock after guide. Roots: (1) BuildDock
// re-pick of the ARMED theme toggled it OFF
// (placement kept armed after choose/place),
// so the press disarmed instead of flying;
// (2) session practice flags latch forever, so
// guide replay inherits theme-chosen/build-
// placed and beats start pre-✓; (3) glow ring
// accepted the 386px dock nav strip. Fix:
// re-pick keeps armed + re-flies, replay pick
// clears build practice flags + disarms, glow
// rejects wide-short container strips. Behavior
// model below mirrors the three paths.
import { readFileSync } from 'node:fs';
import { createFreshGameState, gameReducer } from '../src/game/gameState';
import { GAME_VERSION } from '../src/game/updateGuard';
import { pickGlowTarget, tutorialBeats, TUTORIAL_MAIN_STEPS } from '../src/game/tutorial';

let pass = 0, fail = 0;
const ok = (n: string, c: boolean, d = '') => {
  c ? pass++ : fail++;
  console.log(`${c ? 'PASS' : 'FAIL'} ${n}${c ? '' : ' ' + d}`);
};
const dock = readFileSync('src/components/BuildDock.tsx', 'utf8');
const app = readFileSync('src/App.tsx', 'utf8');
const run = readFileSync('scripts/run-tests.mjs', 'utf8');

ok('version at least V3.2478', Number(GAME_VERSION.replace('V3.', '')) >= 2478, GAME_VERSION);
ok('guard in curated list',
  run.includes('v32478-repick-replay-blue-test.ts'));
// 1) Re-pick armed card re-flies, never disarms.
ok('repick keeps theme armed',
  !dock.includes('const next = activeBuildTheme === id ? null : id') &&
  dock.includes('onSelectTheme(id, true)'));
ok('cancel path still exists',
  app.includes('onCancelBuild'));
// 2) Replay clears stale build practice + disarms.
ok('replay pick clears build flags',
  app.includes("f !== 'build-placed'") &&
  app.includes("!f.startsWith('theme-chosen:')"));
ok('replay pick disarms theme',
  app.includes('setActiveBuildTheme(null);'));
// Behavior: beats with stale flags pre-✓ (old),
// cleared flags honest (new).
const step = TUTORIAL_MAIN_STEPS.find((s) => s.id === 'build-menu')!;
const stale = tutorialBeats(step, [],
  ['build-opened:food', 'theme-chosen:well', 'build-used', 'build-placed']);
ok('stale flags pre-check all beats (root)',
  stale.every((b) => b.done));
const fresh = tutorialBeats(step, [], []);
ok('cleared flags start honest',
  fresh.every((b) => !b.done) &&
  fresh[2].labelAr.includes('علامة زرقاء'));
// 3) Glow never rings the whole dock strip.
const nav = { label: 'قائمة البناء', x: 2, y: 766, w: 386, h: 76,
  vw: 390, vh: 844 };
const btn = { label: 'الغذاء والزراعة', x: 218, y: 777, w: 48, h: 52,
  vw: 390, vh: 844 };
ok('dock strip rejected as glow target',
  pickGlowTarget([nav as never], 'قائمة البناء') === null);
ok('real button still glows',
  pickGlowTarget([nav as never, btn as never],
    'الغذاء والزراعة') === (btn as never));
// Landscape strip also rejected.
const navL = { ...nav, w: 830, vw: 844, vh: 390 };
ok('landscape strip rejected',
  pickGlowTarget([navL as never], 'قائمة البناء') === null);

let sim: any = createFreshGameState(7);
const t0 = Date.now();
for (let i = 0; i < 60; i++)
  sim = gameReducer(sim, { type: 'TICK', now: t0 + i * 1000 } as never);
ok('60 ticks bounded', sim.satisfaction >= 0 &&
  sim.satisfaction <= 100 && Number.isFinite(sim.gold));
console.log(`sim60 tickInDay=${sim.tickInDay} gold=${sim.gold} ` +
  `pop=${sim.population} sat=${sim.satisfaction}`);

console.log(`\n${pass}/${pass + fail} passed`);
if (fail) process.exit(1);
