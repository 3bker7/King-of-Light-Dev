// V3.161 owner liquidity: later payroll settles old creditor once
// owner covers debt+current wage. Refill gates were measured and
// rejected (employment/poverty worsened); no mint.
import { createFreshGameState } from '../src/game/gameState';
import { createSeededRng } from '../src/game/rng';
import { runPrivateLaborMatching, runPrivatePayroll } from '../src/game/privateJobs';
let pass=0,fail=0;const check=(n:string,ok:boolean,d='')=>{ok?pass++:fail++;console.log(`${ok?'ok':'FAIL'} - ${n} ${ok?'':d}`);};
const s=createFreshGameState(1767225600000,11,createSeededRng(11));
const cube=s.cubes.find(c=>c.owner==='player'&&!c.themeId&&c.col>10)!;
const mk=(ownerWealth:number,ownerSilver=0)=>{
 const cubes=s.cubes.map(c=>c.id===cube.id?{...c,themeId:'shop' as never,privateOwnerId:2}:c);
 const citizens=s.citizens.slice(0,4).map((c,i)=>({...c,id:[2,7,8,9][i],wealth:i===0?ownerWealth:0,wageSilver:i===0?ownerSilver:0,jobCubeId:null,jobSlot:null,jobThemeId:null,employerId:null,cvFiled:i>0,spouseId:null,birthMonth:-360}));
 const ads=[{id:`pad-${cube.id}-0-1`,ownerId:2,cubeId:cube.id,themeId:'shop' as never,wage:14,filledBy:null,unpaidWage:14,unpaidWorkerId:7}];
 return {cubes,citizens,ads};
};
{
 const {cubes,citizens,ads}=mk(13);
 const r=runPrivateLaborMatching({cubes,citizens,privateAds:ads as never,totalMonths:12});
 check('indebted ad refill not blocked (measured gate rejected)',r.filledCount===1,JSON.stringify(r.privateAds));
}
{
 const {cubes,citizens,ads}=mk(14);
 const r=runPrivateLaborMatching({cubes,citizens,privateAds:ads as never,totalMonths:12});
 check('indebted ad refills at next-wage purse',r.filledCount===1&&r.privateAds[0].filledBy!==null,JSON.stringify(r.privateAds));
}
{
 const {citizens,ads}=mk(28);
 const filled=citizens.map(c=>c.id===8?{...c,jobCubeId:cube.id,employerId:2,jobThemeId:'shop' as never}:c);
 const r=runPrivatePayroll({citizens:filled,privateAds:[{...ads[0],filledBy:8}] as never,totalMonths:12});
 const byId=new Map(r.citizens.map(c=>[c.id,c]));
 check('old creditor settled before current wage',byId.get(7)!.wealth===14&&byId.get(8)!.wealth===14&&byId.get(2)!.wealth===0,JSON.stringify(r.citizens));
 check('debt cleared and wages booked',r.privateAds[0].unpaidWage===0&&r.privateWagesPaid===28&&r.wagesByCube[cube.id]===28,JSON.stringify(r));
}
{
 const {citizens,ads}=mk(20);
 const r=runPrivatePayroll({citizens,privateAds:ads as never,totalMonths:12});
 check('unfilled debt settles when owner covers it',r.citizens.find(c=>c.id===7)!.wealth===14&&r.privateAds[0].unpaidWage===0,JSON.stringify(r.citizens));
}
{
 const {citizens,ads}=mk(13);
 const r=runPrivatePayroll({citizens,privateAds:ads as never,totalMonths:12});
 // V3.190 partial settlement supersedes all-or-nothing: owner 13
 // against debt 14 (unfilled, no current reserve) pays 13, remainder 1.
 check('short owner pays partial, remainder preserved',r.privateWagesPaid===13&&r.privateAds[0].unpaidWage===1&&r.privateAds[0].unpaidWorkerId===7,JSON.stringify(r.privateAds));
}
console.log(`v3161 ${pass}/${pass+fail}`);if(fail)process.exit(1);
