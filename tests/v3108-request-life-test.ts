// V3.108 request life: measured seed11 no-tax, 2-month expiry killed
// every request while the founder saved toward his live ask and the
// syndicate pooled (bakery never born 36mo, pop 35->25). At 6 months
// the bakery is born (m14) and population holds ~30. The ask is
// recomputed live at approval, so longer life never approves stale
// numbers; invalid requests still prune immediately.
import { LAND_REQUEST_EXPIRY_MONTHS, runMonthlyLandRequests } from '../src/game/privateLand';
import { createFreshGameState } from '../src/game/gameState';
let pass=0,fail=0;
const check=(n:string,c:boolean,d='')=>{c?pass++:fail++;console.log(`${c?'PASS':'FAIL'} ${n} ${c?'':d}`);};
check('expiry horizon is 6 months', LAND_REQUEST_EXPIRY_MONTHS===6, String(LAND_REQUEST_EXPIRY_MONTHS));
function run(month:number, reqMonth:number, citizenId?:number){
  const st:any=createFreshGameState(3);
  const cube=st.cubes.find((c:any)=>c.owner==='player'&&!c.themeId&&!c.secondThemeId&&!c.isRocky);
  const cit=st.citizens[0];
  const req:any={id:'r1',citizenId:citizenId??cit.id,cubeId:cube.id,price:15,month:reqMonth,
    businessThemeId:'bakery',signal:'food',source:'legacy',reasonAr:'اختبار',
    selfContribution:40,totalCost:80,crewNeeded:2,grantAsk:40};
  return runMonthlyLandRequests({cubes:st.cubes,citizens:st.citizens,landRequests:[req],
    totalMonths:month,population:st.population});
}
check('age 2 request survives (old expiry would kill it)', run(12,10).landRequests.length===1);
check('age 5 request survives while founder saves', run(12,7).landRequests.length===1);
const dead=run(12,6);
check('age 6 request expires', dead.landRequests.length===0 && dead.expiredCount===1);
const forged=run(12,11,999999);
check('request of nonexistent citizen prunes at once', forged.landRequests.length===0);
console.log(`\n${pass} pass, ${fail} fail`); process.exit(fail?1:0);
