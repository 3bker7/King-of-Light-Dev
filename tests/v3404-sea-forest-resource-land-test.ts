import { readFileSync } from 'node:fs';
import { GAME_VERSION } from '../src/game/updateGuard';
import { evaluatePlacement } from '../src/game/placementValidity';
import { landOwnershipPricePurchaseView } from '../src/game/landView';
import { createFreshGameState, gameReducer } from '../src/game/gameState';
import { createSeededRng } from '../src/game/rng';
import {
  buildStreetGrid,
  isCellBlockedForTransit,
} from '../src/world3d/streetPathing';
import { cellToWorldCenter } from '../src/world3d/worldMath';

let pass = 0;
let fail = 0;
const ok = (cond: boolean, name: string, extra = '') => {
  if (cond) pass++;
  else { fail++; console.log('FAIL', name, extra); }
};

ok(/^V3\.\d+$/.test(GAME_VERSION), 'version stamp V3.404');

// Grid: sea column 6, forest at (3,3), rest owned empty.
const cubes: any[] = [];
for (let r = 0; r < 12; r++) for (let c = 0; c < 12; c++) {
  const sea = c === 6;
  const forest = r === 3 && c === 3;
  cubes.push({
    id: r * 12 + c, row: r, col: c, owner: 'player',
    themeId: sea ? 'sea' : forest ? 'forest' : null,
    secondThemeId: null,
    naturalFeature: sea ? 'sea' : forest ? 'forest' : null,
    isVillage: false, privateOwnerId: null, isRocky: false,
  });
}
const ctx = { cubes, level: 2 as const, farmObjectiveDone: true, seaObjectiveDone: true };

// House on sea water: refused, named as sea, bridge exception said.
const seaVerdict = evaluatePlacement(ctx, cubes[5 * 12 + 6], 'house');
ok(!seaVerdict.valid, 'house on sea refused');
ok((seaVerdict.messageAr ?? '').includes('ماء بحر'), 'refusal names sea water', seaVerdict.messageAr);
ok((seaVerdict.messageAr ?? '').includes('كوبري'), 'refusal names bridge exception');
ok(!(seaVerdict.messageAr ?? '').includes('مبنى آخر'), 'not generic other-building');

// House on bought forest: refused, named resource-only.
const forestVerdict = evaluatePlacement(ctx, cubes[3 * 12 + 3], 'house');
ok(!forestVerdict.valid, 'house on forest refused');
ok((forestVerdict.messageAr ?? '').includes('غابة مورد'), 'refusal names forest resource', forestVerdict.messageAr);

// Empty owned land still buildable (no over-blocking).
const emptyVerdict = evaluatePlacement(ctx, cubes[5 * 12 + 5], 'house');
ok(emptyVerdict.valid, 'house on empty owned land allowed', emptyVerdict.messageAr);

// Before paying: land view says resource-only vs buildable.
const T = Date.UTC(2026, 11, 16, 12);
const fresh: any = createFreshGameState(T, 11, createSeededRng(11));
const withCubes = { ...fresh, cubes };
const forestView = landOwnershipPricePurchaseView(withCubes, 3 * 12 + 3);
ok(forestView.resourceOnly, 'forest flagged resource-only before buying');
ok(forestView.buildableAr.includes('ما يتبنيش عليها'), 'forest face says not buildable');
const seaView = landOwnershipPricePurchaseView(withCubes, 5 * 12 + 6);
ok(seaView.resourceOnly && seaView.buildableAr.includes('كوبري'), 'sea face says resource-only, bridge only');
const emptyView = landOwnershipPricePurchaseView(withCubes, 5 * 12 + 5);
ok(!emptyView.resourceOnly && emptyView.buildableAr.includes('قابلة للبناء'), 'empty land face says buildable');

// Paths: sea cell blocked for transit; bridge deck opens only its cell.
ok(isCellBlockedForTransit(cubes[5 * 12 + 6]), 'sea blocked for citizen transit');
const seaCoords = cubes.filter((c) => c.themeId === 'sea')
  .map((c) => cellToWorldCenter(c.row, c.col));
const noBridge = buildStreetGrid(cubes, seaCoords, []);
ok(noBridge.blocked[5 * 12 + 6] === 1, 'no bridge: sea crossing blocked');
const withBridge = buildStreetGrid(cubes, seaCoords, [
  { id: 1, kind: 'wooden', row: 5, col: 6, dir: 'E' },
]);
ok(withBridge.blocked[5 * 12 + 6] === 0, 'bridge deck cell walkable');
ok(withBridge.blocked[4 * 12 + 6] === 1, 'sea beside bridge still blocked');

// Inspector face: coordinates row,column + buildable line before buy,
// land wall folded.
const inspector = readFileSync(
  new URL('../src/components/Inspector.tsx', import.meta.url), 'utf8');
ok(inspector.includes('أرض ({cube.row + 1}،{cube.col + 1})'), 'panel coords row,column');
ok(inspector.includes('landFunding.buildableAr'), 'buildable line on buy face');
ok(inspector.includes('تفاصيل الأرض'), 'land wall folded behind details');

// Boot hang (owner 20:11): fallback auto-retries once cache-busted
// after 8s, refresh navigates cache-busted, mount clears the flag.
const indexHtml = readFileSync(new URL('../index.html', import.meta.url), 'utf8');
ok(indexHtml.includes("sessionStorage.getItem('noor:boot-retry')"), 'boot watchdog one-retry guard');
ok(indexHtml.includes('}, 20000);'), 'boot watchdog 20s cap (V3.544 slow is not hung)');
ok(indexHtml.includes("u.searchParams.set('refresh'"), 'refresh cache-busts, not plain reload');
const mainTsx = readFileSync(new URL('../src/main.tsx', import.meta.url), 'utf8');
ok(mainTsx.includes("sessionStorage.removeItem('noor:boot-retry')"), 'mount clears retry flag');

// One-minute simulation clean.
let sim: any = createFreshGameState(T, 11, createSeededRng(11));
for (let i = 0; i < 60; i++)
  sim = gameReducer(sim, { type: 'TICK', now: T + i * 1000 } as any);
ok(Number.isFinite(sim.gold) && sim.citizens.length > 0, 'one-minute sim clean');

console.log(`v3404 sea/forest resource land: ${pass}/${pass + fail}`);
if (fail) process.exit(1);
