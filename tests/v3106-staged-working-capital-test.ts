// V3.106 staged working capital: financing covers the asset
// deficit only; two months of crew wages are a monthly obligation
// from sales/reserve, not demanded upfront (measured seed11
// no-tax bakery ask 87-91 vs syndicate pool 49-86, never born).
import { computeInvestmentPlan, sanitizePrivateLandOnHydrate } from '../src/game/privateLand';
import { createFreshGameState } from '../src/game/gameState';
let pass=0,fail=0;
const check=(n:string,c:boolean,d='')=>{c?pass++:fail++;console.log(`${c?'PASS':'FAIL'} ${n} ${c?'':d}`);};
const st:any=createFreshGameState(3);
const citizen={...st.citizens[0],wealth:58,wageSilver:0};
const plan=computeInvestmentPlan({citizen,landPrice:15,crownPlotPrice:60,themeId:'bakery',prices:st.prices} as any);
check('working capital still named in plan', plan.workingCapitalGold>0, JSON.stringify(plan));
check('grant ask is asset deficit only', plan.grantAsk===plan.assetFinancingGold, JSON.stringify(plan));
check('no upfront working-capital financing', plan.workingCapitalFinancingGold===0);
check('ask below old upfront ask', plan.grantAsk < plan.assetFinancingGold + plan.workingCapitalGold);
check('reserve still founder own', plan.reserveGold===30 && plan.reserveShortfallGold===0, JSON.stringify(plan));
check('plan total still honest', plan.planTotal===plan.landPrice+plan.projectCost+plan.workingCapitalGold+plan.reserveGold);
// sanitize keeps working-capital fields through save/hydrate
const cube=st.cubes.find((c:any)=>c.owner==='player'&&!c.themeId&&!c.secondThemeId&&c.privateOwnerId==null&&!c.isRocky);
const req:any={id:'lreq-wc',citizenId:citizen.id,cubeId:cube.id,price:15,month:0,businessThemeId:'bakery',signal:'food',source:'legacy',reasonAr:'t',selfContribution:58,totalCost:90,crewNeeded:2,grantAsk:plan.grantAsk,reserveGold:30,partnerReserveGold:30,workingCapitalGold:plan.workingCapitalGold,assetFinancingGold:plan.assetFinancingGold,workingCapitalFinancingGold:0,projectCost:plan.projectCost,planTotal:plan.planTotal};
const clean:any=sanitizePrivateLandOnHydrate(st.cubes,[citizen,...st.citizens.slice(1)],[req]);
const kept=clean.landRequests.find((r:any)=>r.id==='lreq-wc');
check('sanitize keeps workingCapitalGold', kept?.workingCapitalGold===plan.workingCapitalGold, JSON.stringify(kept));
check('sanitize keeps assetFinancingGold', kept?.assetFinancingGold===plan.assetFinancingGold);
console.log(`\n${pass} pass, ${fail} fail`); process.exit(fail?1:0);
