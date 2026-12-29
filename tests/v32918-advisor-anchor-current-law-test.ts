// V3.2918 — advisor/mizan anchors healed to current law:
// fresh satisfaction 95 (v32774), tax mood delta -25 -> 70,
// non-tax decrees get measured month-end outcome (v32911).
import { readFileSync } from 'node:fs';
import { createFreshGameState, gameReducer } from '../src/game/gameState';
import { logDecree, measureDecreeActuals } from '../src/game/decrees';
import { GAME_VERSION } from '../src/game/updateGuard';
let pass=0,fail=0;
const ok=(n:string,c:boolean,d='')=>{c?pass++:fail++;console.log(`${c?'PASS':'FAIL'} ${n}${c?'':' '+d}`);};
ok('version at least V3.2918',Number(GAME_VERSION.replace('V3.',''))>=2918,GAME_VERSION);
ok('guard in curated list',readFileSync('scripts/run-tests.mjs','utf8').includes("'tests/v32918-advisor-anchor-current-law-test.ts'"));
const s0:any=createFreshGameState();
ok('fresh satisfaction 95',s0.satisfaction===95,String(s0.satisfaction));
const s1=gameReducer(s0,{type:'SET_TAX_POLICY',mode:'take',percent:500} as never);
const s2:any=gameReducer(s1,{type:'TICK'} as never);
ok('tax mood delta drops 95 to 70',s2.satisfaction===70,String(s2.satisfaction));
let other:any=logDecree([],{month:2,kind:'loan_taken',labelAr:'تمويل',projectedAr:'سيولة',projectedValue:500} as never);
other=measureDecreeActuals(other,2,{taxWithheld:100,grantsPaid:0} as never,73);
ok('non-tax decree measured outcome',other[0].actualValue===73 && other[0].actualAr.includes('رضا الشعب 73'),JSON.stringify(other[0]));
for(const f of ['tests/advisor-test.ts','tests/mizan-panel-test.ts']){
  const src=readFileSync(f,'utf8');
  ok(`${f} no stale 85 anchor`,!/satisfaction === 85|satisfaction is exactly 85|= 85 with/.test(src));
}
let sim:any=createFreshGameState(1_700_000_000_000,4242);
for(let i=0;i<60;i++)sim=gameReducer(sim,{type:'TICK'} as never);
ok('60 ticks bounded',Number.isFinite(sim.gold)&&sim.citizens.length>0);
console.log(`\n${pass} pass, ${fail} FAIL`);
if(fail)process.exit(1);
