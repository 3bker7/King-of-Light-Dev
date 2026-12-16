import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { GAME_VERSION } from '../src/game/updateGuard';
import { WORLD_HORIZON, extendSeaLoopToHorizon, getSeaShoreDistAt, getTerrainHeightAt } from '../src/world3d/worldMath';
import { expandWorldSlots, neighbourPlacements, searchKingdoms } from '../src/game/openWorld';
let n=0; const ok=(c:boolean,m:string)=>{assert.ok(c,m);n++};
ok(/^V3\.\d+$/.test(GAME_VERSION),`V3.11 got ${GAME_VERSION}`);
ok(WORLD_HORIZON>=1200,'horizon far beyond pan/camera, no sandbox edge');
const ext=extendSeaLoopToHorizon([{x:60,z:0},{x:0,z:-60}]);
ok(ext[0].x===WORLD_HORIZON&&ext[1].z===-WORLD_HORIZON,'sea dissolves to horizon');
// One field all directions + purchased sea stays below water.
const sea=[{x:55,z:5}];
for(const [x,z] of [[80,5],[55,-80],[55,90],[30,5]] as const) ok(Number.isFinite(getSeaShoreDistAt(x,z,sea)),'shore field finite');
ok(getTerrainHeightAt(55,5,sea)<-0.32,'purchased sea basin below water');
// >50 kingdoms: 200 slots unique, prefix stable, adjacent/search still work.
const s60=expandWorldSlots(60),s200=expandWorldSlots(200);
ok(s200.length===200&&new Set(s200.map(p=>`${p.wx},${p.wy}`)).size===200,'200 unique');
ok(JSON.stringify(s200.slice(0,60))===JSON.stringify(s60),'prefix stable >50');
const mk=(i:number,p:{wx:number,wy:number})=>({uid:`k${i}`,nameAr:`مملكة ${i}`,rulerName:`ملك ${i}`,wx:p.wx,wy:p.wy,reputation:50,population:1,provincesCount:1,goldBand:'mid' as const,updatedAt:1});
const all=s200.map((p,i)=>mk(i+1,p));
ok(neighbourPlacements(all[0],all).length>=3,'neighbours among >50');
ok(searchKingdoms(all,'k199')[0]?.uid==='k199','search ID among >50');
const engine=readFileSync(new URL('../src/world3d/WorldEngine.ts',import.meta.url),'utf8');
ok(engine.includes('horizonTerrain'),'outer horizon terrain chunk');
ok(!engine.includes('CircleGeometry(34'),'no separate neighbour ground disc/border');
ok(engine.includes('WORLD_HORIZON'),'engine uses unified horizon');
console.log(`v38-seamless-world ${n}/${n}`);
