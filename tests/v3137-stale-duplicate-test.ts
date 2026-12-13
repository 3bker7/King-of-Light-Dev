// V3.137 stale duplicate intermediate + partner grant-slot.
// Measured seed11 no-tax: pending second wheat (month8, ask48)
// blocked the grant slot/founder through month12 after the first
// wheat founded month10 with no mill standing, while the live
// signal already named mill. Pruning the stale duplicate frees
// the named downstream link: decision-private similarity
// 31.11% -> 27.78% (still >15% FAIL), no-tax private 5 -> 6,
// employment 13/17 -> 14/17, wallet poverty 4/17 -> 6/17 declared
// worse. Seed42 identical. Rejected measured: wage protection
// 1mo identical; partner reserve land/2 sim 61.90% poverty 5/15;
// partner reserve crown/3 sim 48.61% (economy better, wheat
// convergence); margin-redirect oversupply skip welfare wheat
// 4->3 bakery 2->3 employment 15->14 bread 240; dominant-depth
// partner reserve sim 36.11% private 4. Partner-financed
// requests no longer consume the treasury grant rhythm
// (seed11 identical, principled no-repeat).
import { duplicateIntermediateWithoutDownstream } from '../src/game/businessSignals';
import { runMonthlyLandRequests } from '../src/game/privateLand';
import { createFreshGameState } from '../src/game/gameState';
import { createSeededRng } from '../src/game/rng';
let pass=0,fail=0;const check=(n:string,ok:boolean,d='')=>{ok?pass++:fail++;console.log(`${ok?'ok':'FAIL'} - ${n} ${ok?'':d}`);};
const s=createFreshGameState(1767225600000,11,createSeededRng(11));
const cubes=s.cubes.map((c)=>({...c}));
const empty=cubes.filter((c)=>c.owner==='player'&&c.themeId!=='palace'&&c.themeId!=='mosque');
empty.forEach((c)=>{c.secondThemeId=null as never;});
if(empty[0])empty[0].themeId='wheat_farm' as never;
check('duplicate wheat without mill is stale', duplicateIntermediateWithoutDownstream(cubes,'wheat_farm'));
check('final goods never stale-duplicate', !duplicateIntermediateWithoutDownstream(cubes,'bakery') && !duplicateIntermediateWithoutDownstream(cubes,'shop'));
const withMill=cubes.map((c)=>({...c}));const e2=withMill.filter((c)=>c.owner==='player'&&!c.themeId);
if(e2[0])e2[0].themeId='mill' as never;
check('wheat with standing mill is not stale', !duplicateIntermediateWithoutDownstream(withMill,'wheat_farm'));
const none=cubes.map((c)=>({...c}));none.forEach((c)=>{if(c.themeId==='wheat_farm')c.themeId=null as never;});
check('first wheat is never stale', !duplicateIntermediateWithoutDownstream(none,'wheat_farm'));
// Pending duplicate wheat request is pruned, not founded.
const target=cubes.find((c)=>c.owner==='neutral'&&!c.themeId&&!c.isVillage&&!c.isRocky)!;
const adult=s.citizens[0]!;
const req={id:'lreq-test',citizenId:adult.id,cubeId:target.id,price:15,month:8,businessThemeId:'wheat_farm',signal:'food',source:'unmet_demand',reasonAr:'x',selfContribution:30,totalCost:48,crewNeeded:2,grantAsk:48,reserveGold:30,partnerReserveGold:30} as never;
const res=runMonthlyLandRequests({cubes,citizens:s.citizens,landRequests:[req],totalMonths:11,population:s.population});
check('pending stale duplicate wheat pruned', res.landRequests.length===0 && res.expiredCount===1, JSON.stringify(res));
console.log(`v3137 ${pass}/${pass+fail}`);if(fail)process.exit(1);
