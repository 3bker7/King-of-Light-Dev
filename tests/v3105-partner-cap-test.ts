// V3.105 wage-cover cap guards treasury money only; partner
// musharaka (treasury zero) must not be blocked by it.
// Measured root: bakery ask 87-91, syndicate covered, cap blocked.
import { createFreshGameState } from '../src/game/gameState';
import { resolveLandRequest, grantCapGold } from '../src/game/privateLand';
let pass=0,fail=0;
const check=(n:string,c:boolean,d='')=>{c?pass++:fail++;console.log(`${c?'PASS':'FAIL'} ${n} ${c?'':d}`);};
function scenario(financeKind?: string){
  const st:any=createFreshGameState(3);
  const cube=st.cubes.find((c:any)=>c.owner==='player'&&!c.themeId&&!c.secondThemeId&&c.privateOwnerId==null&&!c.isRocky)??st.cubes[20];
  const founder={...st.citizens[0],wealth:110};
  const partners=st.citizens.slice(1,5).map((c:any)=>({...c,wealth:200}));
  const citizens=[founder,...partners,...st.citizens.slice(5)];
  const req:any={id:'lreq-cap',citizenId:founder.id,cubeId:cube.id,price:60,month:0,businessThemeId:'bakery',signal:'food',source:'legacy',reasonAr:'test',selfContribution:110,totalCost:200,crewNeeded:2,grantAsk:100,reserveGold:20,partnerReserveGold:20,workingCapitalGold:50,projectCost:140,planTotal:270};
  return resolveLandRequest({cubes:st.cubes,citizens,landRequests:[req],policeRecords:[],gold:400,totalMonths:0,requestId:'lreq-cap',approve:true,prices:st.prices,payrollDueGold:100,financeKind} as any) as any;
}
check('cap is 25', grantCapGold({treasuryGold:400,payrollDueGold:100})===25);
const treasury=scenario();
check('treasury finance still cap-blocked', treasury.approved===false && typeof treasury.blockedReasonAr==='string', JSON.stringify(treasury.blockedReasonAr));
const partner=scenario('rich_musharaka');
check('partner finance bypasses treasury cap', partner.approved===true, JSON.stringify({approved:partner.approved,blocked:partner.blockedReasonAr,grantPaid:partner.grantPaid}));
check('partner contract created', partner.contract?.kind==='rich_musharaka');
console.log(`\n${pass} pass, ${fail} fail`); process.exit(fail?1:0);
