// V3.136 wheat-flood pipeline + deferral extension. Seed11 welfare
// m12: wheat x4, warehouse wheat at 240 cap, standing supply 2.5x
// mill demand — pending duplicate intermediate requests generated in
// earlier months kept founding after the need was already covered.
// Experiments A/B (first-of-family breadth) worsened decision
// similarity (51.11%/44.44%) and no-tax poverty (4->5/17); C/D/F/I
// were seed11-identical. Shared core left is essential broker+food.
import { intermediateOversupplied } from '../src/game/businessSignals';
import { runMonthlyLandRequests } from '../src/game/privateLand';
import { createFreshGameState } from '../src/game/gameState';
import { createSeededRng } from '../src/game/rng';
let pass=0,fail=0;const check=(n:string,ok:boolean,d='')=>{ok?pass++:fail++;console.log(`${ok?'ok':'FAIL'} - ${n} ${ok?'':d}`);};
const s=createFreshGameState(1767225600000,11,createSeededRng(11));
const cubes=s.cubes.map((c)=>({...c}));
const empty=cubes.filter((c)=>c.owner==='player'&&c.themeId!=='palace'&&c.themeId!=='mosque');
empty.forEach((c)=>{c.secondThemeId=null as never;});
['wheat_farm','wheat_farm','mill','mill','bakery','shop'].forEach((t,i)=>{if(empty[i])empty[i].themeId=t as never;});
check('wheat x2 supply exceeds mill x2 demand', intermediateOversupplied(cubes,'wheat_farm'));
check('final goods never oversupplied', !intermediateOversupplied(cubes,'bakery') && !intermediateOversupplied(cubes,'shop'));
const one=cubes.map((c)=>({...c})); const w=one.filter((c)=>c.themeId==='wheat_farm'); if(w[1])w[1].themeId=null as never;
check('wheat x1 does not exceed mill x2 demand', !intermediateOversupplied(one,'wheat_farm'));
// Pending duplicate wheat request is pruned, not founded.
const target=cubes.find((c)=>c.owner==='neutral'&&!c.themeId&&!c.isVillage&&!c.isRocky)!;
const adult=s.citizens[0]!;
const req={id:'lreq-test',citizenId:adult.id,cubeId:target.id,price:10,month:5,businessThemeId:'wheat_farm',signal:'work',source:'unemployment',reasonAr:'x',selfContribution:5,totalCost:20,crewNeeded:2,grantAsk:0} as never;
const res=runMonthlyLandRequests({cubes,citizens:s.citizens,landRequests:[req],totalMonths:6,population:s.population});
check('pending oversupplied wheat request pruned', res.landRequests.length===0 && res.expiredCount===1, JSON.stringify(res));
console.log(`v3136 ${pass}/${pass+fail}`);if(fail)process.exit(1);
