// V3.415 Instinct/ChatGPT: save shape changed (bridges,
// systemNotices) while version stayed 2 — old saves accepted as
// current and sync mixed fields. v3 gate + explicit migration.
import { SAVE_VERSION, SAVE_KEY } from '../src/game/constants';
import { serializeGameState, loadPersistedSaveWithStatus } from '../src/game/save';
import { createFreshGameState, gameReducer } from '../src/game/gameState';
import { createSeededRng } from '../src/game/rng';
import { GAME_VERSION } from '../src/game/updateGuard';
let pass=0,fail=0;const ok=(c:boolean,n:string,d='')=>{c?pass++:(fail++,console.log('FAIL',n,d));};
ok(/^V3\.\d+$/.test(GAME_VERSION),'version stamp present',GAME_VERSION);
ok(SAVE_VERSION===3,'save version 3');
const store=new Map<string,string>();
(globalThis as any).localStorage={getItem:(k:string)=>store.get(k)??null,setItem:(k:string,v:string)=>store.set(k,v),removeItem:(k:string)=>store.delete(k)};
const T=Date.UTC(2026,11,16,12);const st:any=createFreshGameState(T,11,createSeededRng(11));
const save:any=serializeGameState(st,T);
ok(save.version===3&&Array.isArray(save.bridges)&&Array.isArray(save.systemNotices),'v3 save carries required keys');
// v2 save (public V0.08 shape, no bridges key) migrates up.
const v2={...save,version:2};delete v2.bridges;delete v2.systemNotices;delete v2.integrity;
store.set(SAVE_KEY,JSON.stringify(v2));
const loaded=loadPersistedSaveWithStatus();
ok(loaded.save?.version===3&&Array.isArray(loaded.save.bridges),'v2 migrates to v3 with defaults');
// Incomplete v3 is refused, never mixed.
const bad={...save};delete bad.bridges;delete bad.integrity;
store.set(SAVE_KEY,JSON.stringify(bad));
ok(loadPersistedSaveWithStatus().save===null,'incomplete v3 refused');
let sim=st;for(let i=0;i<60;i++)sim=gameReducer(sim,{type:'TICK',now:T+i*1000} as never);
ok(Number.isFinite(sim.gold)&&sim.citizens.length>0,'one-minute simulation clean');
console.log(`v3415 ${pass}/${pass+fail}`);if(fail)process.exit(1);
