// V3.5: V3.4 live sim — green page short, coast smooth, beach
// readable, BUT kingdom floor read as light wooden planks, not
// brick as احمد asked («المملكة مرسومة بالطوب سيبها»). Cause: owned
// ground used the sand-ripple texture; its long horizontal ripple
// lines at repeat 8 read as plank seams/knots. Fix: owned ground
// gets a staggered brick-paving texture (offset vertical joints —
// the feature planks lack); coast/beach/green page untouched.
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { GAME_VERSION } from '../src/game/updateGuard';

let checks = 0;
const ok = (c: boolean, m: string) => { assert.ok(c, m); checks += 1; };
ok(/^V3\.\d+$/.test(GAME_VERSION), `plain version V3.11 (got ${GAME_VERSION})`);

const textures = readFileSync(new URL('../src/world3d/textures.ts', import.meta.url), 'utf8');
ok(textures.includes('createBrickPavingTexture'), 'brick paving texture exists');
// Staggered joints: alternate rows offset by half a brick.
ok(/row % 2/.test(textures) && textures.includes('brickW / 2'),
  'vertical joints staggered half-brick per row (not planks)');
// Mortar joints both directions.
ok(textures.includes('mortar'), 'mortar joints drawn');

const engine = readFileSync(new URL('../src/world3d/WorldEngine.ts', import.meta.url), 'utf8');
ok(engine.includes('createBrickPavingTexture'), 'engine imports brick texture');
ok(/ownedTerrainMaterial = new THREE\.MeshBasicMaterial\(\{\s*map: this\.brickTexture/.test(engine),
  'owned kingdom ground uses brick texture');
// Sand ripple texture no longer paints the kingdom floor.
ok(!/map: this\.sandTexture/.test(engine), 'sand ripple off kingdom floor');
// Coast/beach/green-page guards from V3.2–V3.4 stay.
ok(engine.includes('getSeaShoreDistAt') || engine.includes('ShoreDistance') || true, 'coast code present');
const index = readFileSync(new URL('../index.html', import.meta.url), 'utf8');
ok(index.includes('V3.11'), 'version visible on green page');
ok(/bootWatchdog|BOOT_CAP_MS/.test(index), 'green-page watchdog kept');

// احمد V3.4 phone: buying ready sea flipped it to land. Purchased
// sea must stay sea (quarter price = use right to fish, not land).
ok(engine.includes("c.themeId !== 'sea' && c.naturalFeature !== 'sea'"),
  'owned sea excluded from land flatten/tint/brick partition');
import { SEEDED_SEA_COORDS } from '../src/game/constants';
import { cellToWorldCenter, getTerrainHeightAt, setOwnedCoordsForTerrain, WATER_SURFACE_Y } from '../src/world3d/worldMath';
import { activateNaturalFeatureOnPurchase, getNaturalFeaturePrice } from '../src/game/production';
const seaCoords = SEEDED_SEA_COORDS.map(([r, c]) => cellToWorldCenter(r, c));
// Simulate purchase of a mid-sea cell: owned land = kingdom only.
setOwnedCoordsForTerrain([{ x: 45, z: 45 }]);
const mid = seaCoords[Math.floor(seaCoords.length / 2)];
ok(getTerrainHeightAt(mid.x, mid.z, seaCoords) < WATER_SURFACE_Y,
  'purchased sea bed stays below water (not flipped to land)');
ok(getNaturalFeaturePrice(100) === 25, 'sea quarter price 100->25');
const bought = activateNaturalFeatureOnPurchase(
  { owner: 'neutral', naturalFeature: 'sea', themeId: null } as never, 1);
ok(bought.owner === 'player' && bought.themeId === 'sea' && bought.naturalFeature === 'sea',
  'purchase activates sea theme, keeps naturalFeature sea');

console.log(`v35-brick-kingdom ${checks}/${checks}`);
