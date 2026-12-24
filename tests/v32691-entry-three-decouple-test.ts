// V3.2691 — entry performance: three.core must not
// ride the App/initializeGame entry closure.
// Instinct live V3.2687: cold entry-button median
// 9675ms, warm 4690ms. Source audit: worldMath was
// the bridge — App imports cellSlotToWorld/
// cellToWorldCenter from it, and it imported all of
// three for MathUtils.clamp/smoothstep plus three
// Shape/Vector3 builders only WorldEngine calls.
// three.core is 282,683 B raw, 10.4% of the
// 2,722,211 B entry closure V3.2687 preloaded.
// Fix smallest: identical local clamp/smoothstep
// in worldMath (same formulas, terrain values
// pinned below), Shape builders move to
// worldShape.ts on the lazy world side, and the
// entry preload drops three.core. No terrain,
// economy, save or player-face change.
import { readFileSync, existsSync } from 'node:fs';
import * as THREE from 'three';
import { createFreshGameState, gameReducer }
  from '../src/game/gameState';
import { GAME_VERSION } from '../src/game/updateGuard';
const wm: any = await import('../src/world3d/worldMath');
const { clamp, smoothstep, getTerrainHeightAt,
  getLandformWeightsAt, getSeaShoreDistAt } = wm;

let pass = 0, fail = 0;
const ok = (n: string, c: boolean, d = '') => {
  c ? pass++ : fail++;
  console.log(`${c ? 'PASS' : 'FAIL'} ${n}${c ? '' : ' ' + d}`);
};
const num = (v: string) => Number(v.replace('V3.', ''));

ok('version at least V3.2691', num(GAME_VERSION) >= 2691,
  GAME_VERSION);
ok('guard listed', readFileSync('scripts/run-tests.mjs', 'utf8')
  .includes("'tests/v32691-entry-three-decouple-test.ts'"));

const math = readFileSync('src/world3d/worldMath.ts', 'utf8');
ok('worldMath imports no three',
  !/from\s+['"]three['"]/.test(math));
ok('worldMath keeps no Shape builders',
  !/buildOrganicLoopShape|buildRoundedLoopShape|sampleRoundedLoopPoints3D/
    .test(math));

// Local formulas identical to THREE.MathUtils,
// edges included (below/above range, reversed
// bounds, NaN, infinities).
let clampSame = true, smoothSame = true;
for (const v of [-10, -0.18, 0, 0.34, 5, NaN, Infinity, -Infinity])
  for (const [lo, hi] of [[0, 1], [-0.18, 0.34], [5.5, 11.5], [3, 3], [10, -10]] as const)
    if (typeof clamp !== 'function' || !Object.is(clamp(v, lo, hi),
      THREE.MathUtils.clamp(v, lo, hi))) clampSame = false;
for (const x of [-10, -0.18, 0, 0.1, 0.34, 46, 125, NaN, Infinity, -Infinity])
  for (const [lo, hi] of [[-0.18, 0.34], [46, 125], [0, 6.5], [3, 3], [10, -10]] as const)
    if (typeof smoothstep !== 'function' || !Object.is(smoothstep(x, lo, hi),
      THREE.MathUtils.smoothstep(x, lo, hi))) smoothSame = false;
ok('local clamp identical to THREE.MathUtils', clampSame);
ok('local smoothstep identical to THREE.MathUtils', smoothSame);

// Terrain values pinned from V3.2690 before the
// change: decoupling must not move one height.
const sea = [{ x: 55, z: 55 }, { x: 65, z: 55 }];
const pinned: Array<[number, number, number, number]> = [
  [0, 0, 2.891019119851178, 0.8751474076560014],
  [45, 45, -0.026789388287881712, 0],
  [-30, 20, 0.2991587841153686, 0.02257664020975932],
  [80, -40, -2.2399999999999998, 0.666692290063195],
  [200, 200, 2.9972821291576563, 0.8284053867188811],
  [-120, 90, 0.33176688602891596, 0.006147753322170579],
];
ok('terrain heights/weights unchanged from V3.2690',
  pinned.every(([x, z, h, plateau]) =>
    getTerrainHeightAt(x, z, sea) === h &&
    getLandformWeightsAt(x, z).plateau === plateau &&
    Number.isFinite(getSeaShoreDistAt(x, z, sea))));

// Shape builders live on the lazy world side now.
ok('worldShape module exists',
  existsSync('src/world3d/worldShape.ts'));
if (existsSync('src/world3d/worldShape.ts')) {
  const shape: any = await import('../src/world3d/worldShape');
  const loop = [
    { x: -20, z: -20 }, { x: 20, z: -20 },
    { x: 20, z: 20 }, { x: -20, z: 20 },
  ];
  ok('organic shape builds a THREE.Shape',
    shape.buildOrganicLoopShape(loop) instanceof THREE.Shape);
  ok('rounded shape builds a THREE.Shape',
    shape.buildRoundedLoopShape(loop) instanceof THREE.Shape);
  const pts = shape.sampleRoundedLoopPoints3D(loop, sea, 0.24, 2.7);
  ok('rounded loop samples Vector3 points',
    pts.length > 40 && pts.every((p: any) =>
      p instanceof THREE.Vector3 && Number.isFinite(p.y)),
    `n=${pts.length}`);
}
const engine = readFileSync('src/world3d/WorldEngine.ts', 'utf8');
ok('WorldEngine takes shapes from worldShape',
  /from '\.\/worldShape'/.test(engine) &&
  !/buildOrganicLoopShape,\n/.test(
    engine.slice(engine.indexOf("from './worldMath'") - 2000,
      engine.indexOf("from './worldMath'"))));

// Entry preload: closure chunks, three.core never
// preloaded as its own chunk. (V3.2703: WorldCanvas
// preloads low/last — entry gate waits for it —
// three.core still absent from the list.)
const helper: any =
  await import('../scripts/entry-module-preload.mjs');
const links: string[] = helper.entryModulePreloadLinks([
  'assets/App-DQ1txCBH.js',
  'assets/initializeGame-DW37ZITI.js',
  'assets/citizens-P7dfjcG4.js',
  'assets/three.core-CnQ6YQPD.js',
  'assets/goldLedger-DShU5YGS.js',
  'assets/openWorld-myAtbeKr.js',
  'assets/WorldCanvas-Cbzc4pOX.js',
]);
ok('entry preload has no three.core, WorldCanvas low last',
  links.length === 6 &&
  !links.some((l) => l.includes('three.core')) &&
  links[5].includes('/assets/WorldCanvas-') &&
  links[5].includes('fetchpriority="low"'),
  JSON.stringify(links));

let sim: any = createFreshGameState(1_700_000_000_000, 4242);
for (let i = 0; i < 60; i++)
  sim = gameReducer(sim, { type: 'TICK' } as any);
ok('60 tick simulation sound',
  Number.isFinite(sim.gold) && sim.population >= 0,
  `gold=${sim.gold} pop=${sim.population}`);

console.log(`\nv32691: ${pass}/${pass + fail}`);
if (fail) process.exit(1);
