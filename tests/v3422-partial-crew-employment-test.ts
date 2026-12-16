// V3.422: partial crew seats remainder workers; production gate unchanged.
import { computeStaffing, makeSlotKey } from '../src/game/production';
import { getStaffedWorkplaceSlots, runLaborMatching } from '../src/game/laborOffice';
import { createFreshGameState, gameReducer } from '../src/game/gameState';
import { createSeededRng } from '../src/game/rng';
import { GAME_VERSION } from '../src/game/updateGuard';
let pass=0,fail=0;const ok=(c:boolean,n:string,d='')=>{c?pass++:(fail++,console.log('FAIL',n,d));};
ok(/^V3\.\d+$/.test(GAME_VERSION),'version stamp present',GAME_VERSION);
const T=Date.UTC(2026,11,16,12);
const st:any=createFreshGameState(T,11,createSeededRng(11));
// one 3-worker mine, only 2 eligible citizens
const cubes=st.cubes.map((c:any)=>({...c,themeId:null,secondThemeId:null,privateOwnerId:null}));
const mine=cubes.find((c:any)=>c.owner==='player');
mine.themeId='coal_mine'; mine.builtAt=T;
const citizens=st.citizens.slice(0,2).map((c:any)=>({...c,cvFiled:true,jobCubeId:null,employerId:null}));
const staffing=computeStaffing(cubes,2,citizens);
ok(staffing.totalWorkersNeeded===3,'mine needs 3',String(staffing.totalWorkersNeeded));
ok(!staffing.staffedSlots.has(makeSlotKey(mine.id,0)),'production gate: not fully staffed');
ok(staffing.partialSlots?.get(makeSlotKey(mine.id,0))===2,'partial crew of 2 seated');
ok(staffing.totalWorkersEmployed===2,'both employed, none idle');
const slots=getStaffedWorkplaceSlots(cubes,2,citizens);
ok(slots.length===1&&slots[0].crewSize===2,'labor office sees partial slot');
const matched=runLaborMatching(citizens,cubes,2,st.totalMonths);
ok(matched.citizens.every((c:any)=>c.jobCubeId===mine.id),'both citizens actually seated at mine');
let sim=st;for(let i=0;i<60;i++)sim=gameReducer(sim,{type:'TICK',now:T+i*1000} as never);
ok(Number.isFinite(sim.gold),'one-minute simulation clean');
console.log(`v3422 ${pass}/${pass+fail}`);if(fail)process.exit(1);
