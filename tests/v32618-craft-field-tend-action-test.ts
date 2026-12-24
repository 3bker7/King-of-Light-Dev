// V3.2618 — craft and animal/tree hands performed the
// wrong visible work. Weaver, clothing-factory and
// tannery crews wear shopkeeper for seat/uniform, so
// actionForRole made them serve goods at the workshop
// door; pasture, sheep-pasture and orchard hands wear
// farmer, so they hoed soil beside animals/trees.
// Owner law 2026-12-23: real animation for the real
// action. These six tend loom, sewing, hides, animals
// and trees. Real shops still serve; real crop fields
// still hoe; shoe/blacksmith still hammer.
import { readFileSync } from 'node:fs';
import { actionForRole, actionPose }
  from '../src/world3d/actionPose';
import { clipForCitizen } from '../src/world3d/citizenModel';
import { professionForTheme } from '../src/game/citizenLook';
import { millAnchorCap, millRadii,
  rotatesBetweenWorkSpots }
  from '../src/world3d/peopleAgents';
import { createFreshGameState, gameReducer }
  from '../src/game/gameState';
import { GAME_VERSION } from '../src/game/updateGuard';

let pass = 0, fail = 0;
const ok = (n: string, c: boolean, d = '') => {
  c ? pass++ : fail++;
  console.log(`${c ? 'PASS' : 'FAIL'} ${n}${c ? '' : ' ' + d}`);
};
const num = (v: string) => Number(v.replace('V3.', ''));
ok('version at least V3.2618', num(GAME_VERSION) >= 2618,
  GAME_VERSION);
ok('guard listed', readFileSync('scripts/run-tests.mjs', 'utf8')
  .includes(
    "'tests/v32618-craft-field-tend-action-test.ts'"));

for (const theme of ['weaver', 'clothing_factory',
  'tannery'] as const) {
  const role = professionForTheme(theme);
  ok(`${theme} keeps shopkeeper seat/uniform`,
    role === 'shopkeeper', String(role));
  const action = actionForRole(role ?? '', theme);
  ok(`${theme} tends craft, never serves`, action === 'tend',
    action);
  ok(`${theme} rig plays tend overlay`,
    clipForCitizen({ speed: 0, state: 'WORKING',
      role: role ?? '', themeId: theme }) === 'tend');
  ok(`${theme} station mill unchanged 0.45u`,
    millAnchorCap('WORKING', false, action, theme) === 0.45 &&
    millRadii('WORKING', false, action, theme)
      .join(',') === '0.2,0.35,0.45');
}

for (const theme of ['pasture', 'sheep_pasture',
  'orchard'] as const) {
  const role = professionForTheme(theme);
  ok(`${theme} keeps farmer seat/uniform`, role === 'farmer',
    String(role));
  const action = actionForRole(role ?? '', theme);
  ok(`${theme} tends animals/trees, never hoes`,
    action === 'tend', action);
  ok(`${theme} rig plays tend overlay`,
    clipForCitizen({ speed: 0, state: 'WORKING',
      role: role ?? '', themeId: theme }) === 'tend');
  ok(`${theme} field rotation unchanged`,
    rotatesBetweenWorkSpots(theme, 2));
  // Single surviving spot: mill stays inside the plot.
  ok(`${theme} single-spot mill 0.45u inside plot`,
    millAnchorCap('WORKING', false, action, theme) === 0.45);
}

const poses = [0, 1.1, 2.2, 3.3].map((p) =>
  actionPose('tend', p));
ok('tend pose moves arms and torso',
  new Set(poses.map((p) => p.armR.toFixed(3))).size > 2 &&
  new Set(poses.map((p) => p.bodyX.toFixed(3))).size > 2);

for (const theme of ['shop', 'clothing_shop',
  'grand_market'] as const) {
  ok(`${theme} still serves`,
    actionForRole(professionForTheme(theme) ?? '', theme)
      === 'serve');
}
for (const theme of ['farm', 'wheat_farm', 'cotton_farm',
  'flax_farm', 'tea_farm'] as const) {
  ok(`${theme} still hoes`,
    actionForRole(professionForTheme(theme) ?? '', theme)
      === 'hoe');
}
for (const theme of ['shoe_workshop', 'blacksmith',
  'gear_workshop'] as const) {
  ok(`${theme} still hammers`,
    actionForRole(professionForTheme(theme) ?? '', theme)
      === 'hammer');
}
ok('brick_kiln still tends fire',
  actionForRole(professionForTheme('brick_kiln') ?? '',
    'brick_kiln') === 'tend');
ok('jeweler still serves',
  actionForRole(professionForTheme('jeweler') ?? '',
    'jeweler') === 'serve');
ok('workshop still hammers',
  actionForRole(professionForTheme('workshop') ?? '',
    'workshop') === 'hammer');
ok('carpenter still saws',
  actionForRole(professionForTheme('carpenter') ?? '',
    'carpenter') === 'saw');
ok('bakery still kneads',
  actionForRole(professionForTheme('bakery') ?? '',
    'bakery') === 'knead');
ok('sea still fishes',
  actionForRole(professionForTheme('sea') ?? '', 'sea')
    === 'fish');

let sim: any = createFreshGameState(1_700_000_000_000, 4242);
for (let i = 0; i < 60; i++)
  sim = gameReducer(sim, { type: 'TICK' } as any);
ok('60 tick simulation sound',
  Number.isFinite(sim.gold) && sim.population >= 0,
  `gold=${sim.gold} pop=${sim.population}`);

console.log(`\n${pass} passed, ${fail} failed`);
if (fail) process.exit(1);
