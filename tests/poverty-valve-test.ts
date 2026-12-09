// Preventive gate (2026-12-09): population must not triple into 6 job
// seats; allowance basket/cap measured honestly; founder purse counts
// silver. Seed 11, 12 months: pop<=12, adult employment>=50%,
// adult poor (wealth<min wage)<=50%. Full 36mo measured: pop9,
// employed 66.7%, poor 11.1% (was pop35, 19.35%, 96.77%).
import { createFreshGameState, gameReducer, hydrateGameState } from '../src/game/gameState';
import { serializeGameState, simulateOfflineProgress } from '../src/game/save';
import { createSeededRng } from '../src/game/rng';
import { ageYears } from '../src/game/citizens';
const BASE=1767225600000,STEP=30*3600*1000;
let s=createFreshGameState(BASE,11,createSeededRng(11));
const at=(st:any,c:number,r:number)=>st.cubes.find((x:any)=>x.col===c&&x.row===r);
s=gameReducer(s,{type:'BUY_MATERIALS',items:{wood:10,stone:5}} as any);
for(const [c,r,t] of [[9,9,'well'],[9,10,'sea'],[9,11,'farm'],[11,11,'house']] as const)
 s=gameReducer(s,{type:'PLACE_THEME',cubeId:at(s,c,r).id,themeId:t,now:BASE} as any);
let savedAt=BASE,persisted=serializeGameState(s,savedAt);
for(let m=1;m<=12;m++){const {restored}=simulateOfflineProgress(persisted,savedAt+STEP);s=hydrateGameState(restored);savedAt+=STEP;persisted=serializeGameState(s,savedAt);
 if(m%12===0){const ad=s.citizens.filter(c=>ageYears(c,s.totalMonths)>=18);const emp=ad.filter(c=>c.jobCubeId!==null||typeof c.employerId==='number').length;const poor=ad.filter(c=>c.wealth<s.minimumWageGold).length;
 console.log(`m${m} pop=${s.population} adults=${ad.length} employed=${emp} (${(100*emp/ad.length).toFixed(1)}%) poor=${poor} (${(100*poor/ad.length).toFixed(1)}%) gold=${s.gold} citizenWealth=${s.citizens.reduce((a,c)=>a+c.wealth,0)} sat=${s.satisfaction}`);}}
const ad=s.citizens.filter(c=>ageYears(c,s.totalMonths)>=18);
const emp=ad.filter(c=>c.jobCubeId!==null||typeof c.employerId==='number').length;
const poor=ad.filter(c=>c.wealth<s.minimumWageGold).length;
const ok=s.population<=12&&emp/ad.length>=0.5&&poor/ad.length<=0.5;
console.log(`poverty-valve: ${ok?'PASS':'FAIL'}`); if(!ok)process.exit(1);
