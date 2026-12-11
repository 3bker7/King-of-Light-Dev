// V3.4: (1) green loading page hung >35s with no version — the
// pre-React fallback in index.html had no watchdog/exit if the
// bundle never mounts. (2) V3.3 live: sandy mass north of the bay
// ends in a sharp tongue pointing SW east of «أرض 40», south
// shore a long straight diagonal (shoreline x jumped 3.2u per 1u z
// at the staircase corner z=-10).
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { GAME_VERSION } from '../src/game/updateGuard';
import { SEEDED_SEA_COORDS } from '../src/game/constants';
import { cellToWorldCenter, getSeaShoreDistAt } from '../src/world3d/worldMath';

let checks = 0;
const ok = (c: boolean, m: string) => { assert.ok(c, m); checks += 1; };
ok(GAME_VERSION === 'V3.14', `plain version V3.14 (got ${GAME_VERSION})`);

const index = readFileSync(new URL('../index.html', import.meta.url), 'utf8');
ok(index.includes('id="boot-fallback"'), 'fallback identifiable');
ok(index.includes('V3.14'), 'version visible on green page');
ok(/bootWatchdog|BOOT_CAP_MS/.test(index), 'inline boot watchdog independent of bundle');
// V3.14 supersedes the 6s delayed exit: static button from moment one.
ok(index.includes('id="boot-refresh"'), 'immediate refresh exit on green page (supersedes 6s cap)');
ok(index.includes('ريفريش'), 'safe exit retry shown on hang');
ok(index.includes('boot-fallback') && index.includes('getElementById'),
  'watchdog checks React actually mounted');

const sea = SEEDED_SEA_COORDS.map(([r, c]) => cellToWorldCenter(r, c));
// No sharp tongue: west shoreline x(z) never jumps.
let prev: number | null = null;
let maxJump = 0;
for (let z = -30; z <= 10; z += 1) {
  let cross: number | null = null;
  for (let x = 10; x <= 70; x += 0.1)
    if (getSeaShoreDistAt(x, z, sea) < 0) { cross = x; break; }
  if (prev !== null && cross !== null)
    maxJump = Math.max(maxJump, Math.abs(cross - prev));
  prev = cross;
}
ok(maxJump < 1.5, `no pointed tongue: shoreline jump ${maxJump.toFixed(2)}u/1z < 1.5`);
// South shore of the northern mass curves: slope changes sign/magnitude.
const shoreX = (z: number) => {
  for (let x = 10; x <= 70; x += 0.1)
    if (getSeaShoreDistAt(x, z, sea) < 0) return x;
  return NaN;
};
const s1 = shoreX(-20) - shoreX(-30);
const s2 = shoreX(-5) - shoreX(-15);
ok(Math.abs(s1 - s2) > 1, `south shore curves, not one straight diagonal (${s1.toFixed(1)} vs ${s2.toFixed(1)})`);

console.log(`v34-green-hang-coast ${checks}/${checks}`);
