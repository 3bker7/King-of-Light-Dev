// V3.11 open world: identity-bound terrain seed, adjacent visible
// kingdoms (~50-plot border), visit, search by kingdom name or ID,
// own ID on map top + settings with copy, dynamic expansion,
// 50 width / 200 length / castle 100-100, 20 patterns repeating.
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { GAME_VERSION } from '../src/game/updateGuard';
import {
  OPEN_WORLD_BORDER_PLOTS, OPEN_WORLD_LENGTH_PLOTS,
  OPEN_WORLD_WIDTH_PLOTS, OPEN_WORLD_FRONT_PLOTS, OPEN_WORLD_BACK_PLOTS,
  kingdomIndexForPos, terrainPatternForKingdomIndex,
  terrainSeedForIdentity, neighbourPlacements, searchKingdoms,
  expandWorldSlots, localPlayerId,
} from '../src/game/openWorld';
import { pickSpawnCellBFS } from '../src/net/worldSpawn';
let checks = 0;
const ok = (c: boolean, m: string) => { assert.ok(c, m); checks += 1; };
ok(/^V3\.\d+$/.test(GAME_VERSION), `plain version V3.11 (got ${GAME_VERSION})`);
ok(OPEN_WORLD_WIDTH_PLOTS === 200 && OPEN_WORLD_LENGTH_PLOTS === 700, '200x700 V3.196');
ok(OPEN_WORLD_FRONT_PLOTS === 300 && OPEN_WORLD_BACK_PLOTS === 400, 'castle 300/400 V3.196');
ok(OPEN_WORLD_BORDER_PLOTS === 50, '~50 plot border');
// Identity -> stable seed; different identity -> different seed.
ok(terrainSeedForIdentity('uid-a') === terrainSeedForIdentity('uid-a'), 'seed stable');
ok(terrainSeedForIdentity('uid-a') !== terrainSeedForIdentity('uid-b'), 'seed per identity');
ok(terrainSeedForIdentity('') !== 0, 'guest identity still seeded');
// 20 patterns repeat every 20: 21=1, 37=17 (owner examples, 1-based).
ok(terrainPatternForKingdomIndex(21) === terrainPatternForKingdomIndex(1), '21=1');
ok(terrainPatternForKingdomIndex(37) === terrainPatternForKingdomIndex(17), '37=17');
ok(new Set(Array.from({length:20},(_,i)=>terrainPatternForKingdomIndex(i+1))).size === 20, '20 distinct');
// Spawn stays adjacent (brother beside, no search): BFS neighbour cell.
const spawn = pickSpawnCellBFS([{wx:0,wy:0}]);
ok(Math.max(Math.abs(spawn.wx), Math.abs(spawn.wy)) === 1, 'new player adjacent');
// Neighbour ground placement: border exactly 50 plots between strips.
const me = { uid:'me', nameAr:'مملكتي', rulerName:'أنا', wx:0, wy:0, reputation:50, population:12, provincesCount:1, goldBand:'mid' as const, updatedAt:1 };
const bro = { ...me, uid:'bro', nameAr:'مملكة أخي', wx:1, wy:0 };
const far = { ...me, uid:'far', nameAr:'بعيدة', wx:9, wy:9 };
const placed = neighbourPlacements(me, [me, bro, far]);
ok(placed.length === 1 && placed[0].uid === 'bro', 'only adjacent visible on ground');
ok(placed[0].borderPlots === 50, 'border 50 plots');
ok(placed[0].patternIndex === terrainPatternForKingdomIndex(kingdomIndexForPos(bro)), 'neighbour pattern by index');
// Dynamic expansion: slots keep growing, old slots unchanged.
const slots5 = expandWorldSlots(5), slots25 = expandWorldSlots(25);
ok(slots25.length === 25 && JSON.stringify(slots25.slice(0,5)) === JSON.stringify(slots5), 'expansion stable');
ok(new Set(slots25.map(s=>`${s.wx},${s.wy}`)).size === 25, 'slots unique');
// Search by kingdom name or ID (and ruler).
ok(searchKingdoms([me,bro,far], 'أخي')[0]?.uid === 'bro', 'search name');
ok(searchKingdoms([me,bro,far], 'far')[0]?.uid === 'far', 'search ID');
ok(searchKingdoms([me,bro], '  ', 'me')[0]?.uid === 'bro', 'empty search lists others');
// Local guest ID persists via storage shim.
const store = new Map<string,string>();
const shim = { getItem:(k:string)=>store.get(k) ?? null, setItem:(k:string,v:string)=>{store.set(k,v);} };
const id1 = localPlayerId(shim), id2 = localPlayerId(shim);
ok(id1.length >= 8 && id1 === id2, 'guest ID stable');
// UI wiring guards (visible behaviour, not just logic).
const map = readFileSync(new URL('../src/components/WorldMapOverlay.tsx', import.meta.url), 'utf8');
ok(map.includes('ابحث باسم المملكة أو ID') && map.includes('زيارة المملكة'), 'map search + visit');
ok(map.includes('نسخ') && map.includes('myPlayerId'), 'own ID top of map with copy');
const modals = readFileSync(new URL('../src/components/Modals.tsx', import.meta.url), 'utf8');
ok(modals.includes('playerId') && modals.includes('نسخ'), 'ID in settings with copy');
const app = readFileSync(new URL('../src/App.tsx', import.meta.url), 'utf8');
const canvas = readFileSync(new URL('../src/components/WorldCanvas.tsx', import.meta.url), 'utf8');
ok(canvas.includes('setKingdomTerrainSeed(terrainSeedForIdentity(playerIdentity))'), 'seed bound to identity before engine');
ok(app.includes('playerIdentity={myPlayerId}'), 'App passes identity');
ok(app.includes('neighbourKingdoms') && app.includes('onVisitKingdom'), 'neighbours + visit wired');
const engine = readFileSync(new URL('../src/world3d/WorldEngine.ts', import.meta.url), 'utf8');
ok(engine.includes('syncNeighbourKingdoms') && engine.includes('focusNeighbourKingdom'), 'ground neighbours + visit camera');
console.log(`v37-open-world ${checks}/${checks}`);
