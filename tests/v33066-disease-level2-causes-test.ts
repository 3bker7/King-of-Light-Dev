
import { GAME_VERSION } from '../src/game/updateGuard';
import { readFileSync } from 'node:fs';
import { createFreshGameState } from '../src/game/gameState';
import { createEmptyHealthState, runHealthPass } from '../src/game/health';
let pass=0,fail=0; const ok=(n:string,c:boolean,d='')=>{c?pass++:fail++;console.log(`${c?'PASS':'FAIL'} ${n}${c?'':' '+d}`);};
ok('version at least V3.3066', Number(GAME_VERSION.replace('V3.',''))>=3066, GAME_VERSION);
ok('guard in curated', readFileSync('scripts/run-tests.mjs','utf8').includes("'tests/v33066-disease-level2-causes-test.ts'"));
const TM=200; const fresh:any=createFreshGameState(21); const t=fresh.citizens[0];
const house={...fresh.cubes[0],id:0,owner:'player',themeId:'house',secondThemeId:null,degraded:false};
const mk=(id:number,over:any={})=>({...t,id,spouseId:null,jobCubeId:null,jobThemeId:null,employerId:null,householdId:id,homeCubeId:0,hotelCubeId:null,wealth:50,memories:[],needHistory7:[80,80,80,80,80,80,80],attrs:{...t.attrs,health:80},birthMonth:TM-360,illness:null,...over});
const slice=(citizens:any[],level:number)=>({citizens,cubes:[house],population:citizens.length,gold:1000,citizenWealth:citizens.length*50,palaceOfPeople:{...fresh.palaceOfPeople,gold:0},peoplesBank:fresh.peoplesBank,ledger:[],day:1,health:createEmptyHealthState(),level});
const zero=()=>0;
// Level 1: worst recorded causes + favourable dice => no disease appears at all.
{
 const citizens=Array.from({length:10},(_,i)=>mk(i+1,{needHistory7:[10,10,10,10,10,10,10],attrs:{...t.attrs,health:10}}));
 const res=runHealthPass(slice(citizens,1) as any,TM,new Set(),zero);
 ok('level1 no onset despite causes', res.stats.newCases===0 && res.stats.sickAtEnd===0, JSON.stringify(res.stats));
 ok('level1 no illness shown', res.state.citizens.every((c:any)=>!c.illness));
}
// Level 1 existing illness does not appear.
{
 const citizens=[mk(1,{illness:{diseaseId:'flu',contractedMonth:TM-1,monthsSick:1,stage:2,treatedMonths:0,origin:'environment'}})];
 const res=runHealthPass(slice(citizens,1) as any,TM,new Set(),zero);
 ok('level1 existing illness cleared from face', res.stats.sickAtEnd===0 && !res.state.citizens[0].illness);
}
// Level 2: recorded deprivation cause starts disease, origin named.
{
 const citizens=Array.from({length:5},(_,i)=>mk(i+1,{needHistory7:[10,10,10,10,10,10,10]}));
 const res=runHealthPass(slice(citizens,2) as any,TM,new Set(),zero);
 ok('level2 deprivation onset', res.stats.newCases>0, JSON.stringify(res.stats));
 ok('origin is recorded cause', res.state.citizens.some((c:any)=>c.illness?.origin==='deprivation'));
}
// Level 2 no recorded cause: no random spark even with favourable dice.
{
 const citizens=Array.from({length:10},(_,i)=>mk(i+1));
 const res=runHealthPass(slice(citizens,2) as any,TM,new Set(),zero);
 ok('level2 no cause no disease', res.stats.newCases===0 && res.stats.sickAtEnd===0, JSON.stringify(res.stats));
}
console.log(`\n${pass} pass, ${fail} FAIL`); if(fail)process.exit(1);
