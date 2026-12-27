// V3.2755 — night lamp pool band truth (dev only).
// Proven at head V3.2754 (6fad853b): legacy v14-night-lamps failed
// 'pools visible at night' demanding pool opacity >= 0.5, while
// later deliberate law set the pool softer and natural:
// V3.1058 clearly visible >= 0.4, V3.1256 softer <= 0.45, live
// constant 0.42. The pool exists, is visible at 21:00 full night
// and off at noon — no player defect; the stale >= 0.5 threshold
// contradicted the later band and is healed to measure the band.
// No lamp/economy/Firebase behaviour change. Public V0.08
// untouched; Ahmed device proof owed.
import { readFileSync } from 'node:fs';
import { evaluateSkyState } from '../src/world3d/skyCycle';
import { GAME_VERSION } from '../src/game/updateGuard';
import {
  StreetLampsManager,
  STREET_LAMP_POOL_NIGHT_OPACITY,
} from '../src/world3d/streetLamps';

let pass = 0, fail = 0;
const ok = (n: string, c: boolean, d = '') => {
  c ? pass++ : fail++;
  console.log(`${c ? 'PASS' : 'FAIL'} ${n}${c ? '' : ' ' + d}`);
};

ok('version at least V3.2755',
  Number(GAME_VERSION.replace('V3.', '')) >= 2755, GAME_VERSION);
ok('guard in curated list',
  readFileSync('scripts/run-tests.mjs', 'utf8')
    .includes("'tests/v32755-night-lamp-pool-band-test.ts'"));
const v14 = readFileSync('tests/v14-night-lamps-test.ts', 'utf8');
ok('v14 no longer demands stale >= 0.5 pool',
  !/opacity >= 0\.5/.test(v14));
ok('v14 measures deliberate 0.4..0.45 band',
  /opacity >= 0\.4/.test(v14) && /opacity <= 0\.45/.test(v14));
ok('pool constant inside deliberate band',
  STREET_LAMP_POOL_NIGHT_OPACITY >= 0.4 &&
  STREET_LAMP_POOL_NIGHT_OPACITY <= 0.45,
  String(STREET_LAMP_POOL_NIGHT_OPACITY));

// Runtime scene truth on the fresh 3x3 kingdom (1 lamp per 6 lands).
const lamps: any = new (StreetLampsManager as any)(true);
const cubes: any[] = [];
for (let i = 0; i < 9; i++) {
  cubes.push({
    id: i, row: Math.floor(i / 3), col: i % 3,
    owner: 'player', isRocky: false, themeId: null, secondThemeId: null,
  });
}
lamps.sync(cubes, [], 45, 45);
ok('one lamp on 9 lands', lamps.getLampCount() === 1);
const meshes: any[] = [];
lamps.group.traverse((o: any) => { if (o.isMesh) meshes.push(o); });
const pools = meshes.filter((m) => m.name === 'lamp-pool-instances');
ok('one warm pool disc', pools.length === 1);

const night21 = evaluateSkyState(21 * 3600);
ok('21:00 full night, lamps full, no masked daylight',
  night21.darkness === 1 && night21.lampGlow === 1 &&
  night21.phase === 'night');
lamps.updateGlow(night21.lampGlow);
ok('pool visible at 21:00 inside band',
  pools[0].visible && pools[0].material.opacity >= 0.4 &&
  pools[0].material.opacity <= 0.45,
  `visible=${pools[0].visible} opacity=${pools[0].material.opacity}`);
ok('visible point light at night', lamps.getVisiblePointLightCount() === 1);

const noon = evaluateSkyState(12 * 3600);
lamps.updateGlow(noon.lampGlow);
ok('pool off at noon', !pools[0].visible && pools[0].material.opacity === 0);

// 60-tick simulation: one minute of glow steps noon -> night,
// opacity stays bounded in [0, band] and ends lit.
let bounded = true;
for (let tick = 1; tick <= 60; tick++) {
  lamps.updateGlow(tick / 60);
  const op = pools[0].material.opacity;
  if (!(op >= 0 && op <= 0.45)) bounded = false;
}
ok('60 ticks bounded, ends lit',
  bounded && pools[0].visible && pools[0].material.opacity >= 0.4);
lamps.dispose();

console.log(`\n${pass} pass, ${fail} FAIL`);
if (fail > 0) process.exit(1);
