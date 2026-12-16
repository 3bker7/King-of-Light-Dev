// V3.419 owner: miner digs at the mine, fisherman at the water,
// nobody flies or sinks. Anchors prove the standing places.
import { readFileSync } from 'node:fs';
import { getBuildingAnchors, isPointOverWater } from '../src/world3d/anchors';
import { cellToWorldCenter } from '../src/world3d/worldMath';
import { createFreshGameState, gameReducer } from '../src/game/gameState';
import { createSeededRng } from '../src/game/rng';
import { GAME_VERSION } from '../src/game/updateGuard';
let pass=0,fail=0;const ok=(c:boolean,n:string,d='')=>{c?pass++:(fail++,console.log('FAIL',n,d));};
ok(/^V3\.\d+$/.test(GAME_VERSION),'version stamp present',GAME_VERSION);
const T=Date.UTC(2026,11,16,12);const st:any=createFreshGameState(T,11,createSeededRng(11));
for(const theme of ['coal_mine','iron_mine','gold_mine','quarry'] as const){
  const cell=cellToWorldCenter(6,6);
  const a=getBuildingAnchors(theme,'full',0,cell,{cubes:st.cubes,seaCoords:[]});
  ok(a.workSpots.length>0&&a.workSpots.every(p=>Math.hypot(p.x-cell.x,p.z-cell.z)<8),`${theme} work spot at the mine front`);
}
const seaCell=cellToWorldCenter(6,6);
const sea=getBuildingAnchors('sea','full',0,seaCell,{cubes:st.cubes,seaCoords:[seaCell]});
ok(sea.workSpots.every(p=>!isPointOverWater(p.x,p.z,[seaCell])),'fisherman stands on dry shore');
ok(Math.hypot(sea.faceTarget.x-seaCell.x,sea.faceTarget.z-seaCell.z)<0.01,'fisherman faces the water');
const people=readFileSync('src/world3d/peopleAgents.ts','utf8');
ok(people.includes("a.role === 'miner'")&&people.includes('castingPivot.rotation.x'),'digging and casting poses wired');
ok((people.match(/groundY \+ bob/g)??[]).length>=2,'feet on ground height, small bob only');
let sim=st;for(let i=0;i<60;i++)sim=gameReducer(sim,{type:'TICK',now:T+i*1000} as never);
ok(Number.isFinite(sim.gold),'one-minute simulation clean');
console.log(`v3419 ${pass}/${pass+fail}`);if(fail)process.exit(1);
