import { readFileSync } from 'node:fs';
import { GAME_VERSION } from '../src/game/updateGuard';
import { createFreshGameState, gameReducer } from '../src/game/gameState';
import { advisorIdleProductionCube, advisorProductionOpportunity, advisorStaffedThemes } from '../src/game/advisor';
let pass=0,fail=0;const ok=(n:string,c:boolean,d='')=>{c?pass++:fail++;console.log(`${c?'PASS':'FAIL'} ${n}${c?'':' '+d}`)};
// V3.2536: one registered worker is not a running production slot.
// production.ts computeStaffing staffs a slot only when the eligible
// pool covers the theme's full crew (wheat_farm workers=2); the
// advisor must read that same truth, not "someone is registered".
const cube=(id:number,themeId:string,extra:any={})=>({id,owner:'player',themeId,secondThemeId:null,degraded:false,builtAt:id,...extra});
const worker=(id:number,cubeId:number,themeId:string)=>({id,jobCubeId:cubeId,jobThemeId:themeId,jobSlot:0,employerId:null,cvFiled:false,spouseId:null});
const mk=(cubes:any[],citizens:any[],warehouse:any={})=>{const st:any=createFreshGameState(1700000000000,4242);st.cubes=cubes;st.citizens=citizens;st.population=citizens.length;st.warehouse=warehouse;return st;};
ok('version at least V3.2536',
  Number(GAME_VERSION.replace('V3.', '')) >= 2536, GAME_VERSION);
ok('guard listed',readFileSync('scripts/run-tests.mjs','utf8').includes("'tests/v32536-advisor-partial-crew-test.ts'"));
const adv=readFileSync('src/game/advisor.ts','utf8');
const body=adv.slice(adv.indexOf('export function advisorStaffedThemes'),adv.indexOf('export function advisorIdleProductionCube'));
ok('staffed themes read engine staffing',body.includes('computeStaffing')&&body.includes('staffedSlots'),body.slice(0,200));
// Partial crew: 1 of 2 registered, nobody else eligible.
const partial=mk([cube(7,'wheat_farm')],[worker(1,7,'wheat_farm')]);
ok('partial crew not staffed',!advisorStaffedThemes(partial).includes('wheat_farm'),JSON.stringify(advisorStaffedThemes(partial)));
ok('partial crew cube is idle target',advisorIdleProductionCube(partial)?.cubeId===7,JSON.stringify(advisorIdleProductionCube(partial)));
ok('partial producer still opportunity',advisorProductionOpportunity({},advisorStaffedThemes(partial))?.themeId==='wheat_farm',JSON.stringify(advisorProductionOpportunity({},advisorStaffedThemes(partial))));
// Full crew: 2 of 2 registered.
const full=mk([cube(7,'wheat_farm')],[worker(1,7,'wheat_farm'),worker(2,7,'wheat_farm')]);
ok('full crew staffed',advisorStaffedThemes(full).includes('wheat_farm'));
ok('full crew no idle cube',advisorIdleProductionCube(full)===null,JSON.stringify(advisorIdleProductionCube(full)));
// Engine pool truth: 1 registered + 1 CV-filed eligible = slot runs.
const pooled=mk([cube(7,'wheat_farm')],[worker(1,7,'wheat_farm'),{id:2,jobCubeId:null,jobThemeId:null,jobSlot:null,employerId:null,cvFiled:true,spouseId:null}]);
ok('cv pool completes crew per engine',advisorStaffedThemes(pooled).includes('wheat_farm'),JSON.stringify(advisorStaffedThemes(pooled)));
// One full farm must not hide a second partial farm.
const two=mk([cube(7,'wheat_farm'),cube(8,'wheat_farm')],[worker(1,7,'wheat_farm'),worker(2,7,'wheat_farm'),worker(3,8,'wheat_farm')]);
ok('second partial farm is idle target',advisorIdleProductionCube(two)?.cubeId===8,JSON.stringify(advisorIdleProductionCube(two)));
// Degraded production building stays the open-it target (V3.2530).
const degraded=mk([cube(9,'mill',{degraded:true})],[],{wheat:30});
ok('degraded mill still idle target',advisorIdleProductionCube(degraded)?.cubeId===9,JSON.stringify(advisorIdleProductionCube(degraded)));
let sim:any=createFreshGameState(1700000000000,4242);for(let i=0;i<60;i++)sim=gameReducer(sim,{type:'TICK'} as any);
ok('60 tick',Number.isFinite(sim.gold)&&sim.population>=0);
console.log(`\n${pass} passed, ${fail} failed`);if(fail)process.exit(1);
