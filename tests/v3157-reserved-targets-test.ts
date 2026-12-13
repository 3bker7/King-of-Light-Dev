// V3.157 seat integration: generation named several founders a
// month but target choice read a static eligible list, so signals
// could pick the same cheapest cube (or a neighbour the free-space
// law refuses once the first build stands); approvals lapsed
// silently and exactly one project founded a month beside jobless
// adults (seed11 welfare seats 17, jobless 4). Targets are now
// reserved as requests name them. Measured seed11 12mo in
// checkpoint v3157: welfare seats 17->22, jobless 4->3; no-tax
// seats 13->14, jobless 4->3; poverty unchanged; decision-private
// similarity worsened (shared core founded faster), declared.
import { createFreshGameState } from '../src/game/gameState';
import { runMonthlyLandRequests, getPrivatePlotCap, countPrivatePlots } from '../src/game/privateLand';
import { computeStaffing } from '../src/game/production';
import { createZeroLastMonthStats } from '../src/game/spending';
import { validateFreeSpaceForCandidate } from '../src/world3d/freeSpace';
let pass=0,fail=0;const check=(n:string,ok:boolean,d='')=>{ok?pass++:fail++;console.log(`${ok?'ok':'FAIL'} - ${n} ${ok?'':d}`);};
const s:any=createFreshGameState(3);
const citizens=s.citizens.map((c:any,i:number)=>({...c,wealth:i<6?100000:c.wealth,traits:{...c.traits,ambition:'driven'}}));
const stats:any={...createZeroLastMonthStats(),unmetFood:10,stalledChainSlots:[],leisureRevenue:50};
const staffing=computeStaffing(s.cubes,s.population,citizens);
const res=runMonthlyLandRequests({cubes:s.cubes,citizens,landRequests:[],totalMonths:60,population:s.population,chains:s.chains,warehouse:{...s.warehouse,flour:50,wheat:50,cotton:50,cloth:50,clothes:50},lastMonthStats:stats,staffedSlots:staffing.staffedSlots,treasuryGold:5000,payrollDueGold:100} as any);
check('batch generates at least two requests',res.generated.length>=2,JSON.stringify(res.generated.map((r:any)=>r.businessThemeId)));
const cubeIds=res.generated.map((r:any)=>r.cubeId);
check('no two requests name the same cube',new Set(cubeIds).size===cubeIds.length,JSON.stringify(cubeIds));
const citizenIds=res.generated.map((r:any)=>r.citizenId);
check('no founder named twice',new Set(citizenIds).size===citizenIds.length);
// Every generated plot is lawful against the others standing.
let allLawful=true;
for(const r of res.generated as any[]){
  const others=new Map((res.generated as any[]).filter((x:any)=>x!==r).map((x:any)=>[x.cubeId,x.businessThemeId]));
  const cubes=s.cubes.map((c:any)=>others.has(c.id)&&c.themeId===null?{...c,owner:'player',themeId:others.get(c.id)}:c);
  const cube=cubes.find((c:any)=>c.id===r.cubeId);
  if(!validateFreeSpaceForCandidate(cubes,cube,r.businessThemeId,0).ok) allLawful=false;
}
check('each target lawful with the rest of the batch standing',allLawful);
check('batch never exceeds the private plot cap',
  countPrivatePlots(s.cubes)+res.generated.length<=getPrivatePlotCap(s.cubes),
  `${countPrivatePlots(s.cubes)}+${res.generated.length} vs ${getPrivatePlotCap(s.cubes)}`);
console.log(`v3157 ${pass}/${pass+fail}`);if(fail)process.exit(1);
