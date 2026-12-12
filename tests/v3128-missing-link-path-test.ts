// V3.128: missing-link food signals were protected rank 0 in
// every kingdom -> same food chain first everywhere. Real
// starvation (unmet/stall/broker) stays protected; hypothetical
// missing link moves materially by path.
import { computeBusinessSignals } from '../src/game/businessSignals';
import { createFreshGameState } from '../src/game/gameState';
import { createSeededRng } from '../src/game/rng';
import { createEmptyChainState } from '../src/game/chains';
import { createZeroLastMonthStats } from '../src/game/spending';
let pass=0,fail=0;const check=(n:string,ok:boolean,d='')=>{ok?pass++:fail++;console.log(`${ok?'ok':'FAIL'} - ${n} ${ok?'':d}`);};
const s=createFreshGameState(1767225600000,11,createSeededRng(11));
// Stand shop + wheat farm so broker is gone and mill is a
// missing-link food signal.
const cubes=s.cubes.map((c,i)=>i===0?{...c,themeId:'shop' as const}:i===1?{...c,themeId:'wheat_farm' as const}:c);
const base={cubes,chains:createEmptyChainState(),warehouse:{...s.warehouse,wheat:50,flax:50,cotton:50},citizens:s.citizens,totalMonths:6,lastMonthStats:createZeroLastMonthStats(),staffedSlots:new Set<string>()};
const sust=computeBusinessSignals({...base,pathShares:{sustenance:0.8,craft:0.1,trade:0.1}});
const craft=computeBusinessSignals({...base,pathShares:{sustenance:0.1,craft:0.8,trade:0.1}});
console.log('sust',sust.map(x=>x.themeId+':'+x.source));
console.log('craft',craft.map(x=>x.themeId+':'+x.source));
const idx=(a:typeof sust,t:string)=>a.findIndex(x=>x.themeId===t);
// Mill signal may be margin-redirected upstream to wheat_farm;
// either way the food-chain link must rank earlier under
// sustenance than under craft.
const foodIdx=(a:typeof sust)=>Math.min(...['mill','wheat_farm','bakery'].map(t=>idx(a,t)).filter(i=>i>=0));
check('food-chain link present both',foodIdx(sust)>=0&&foodIdx(craft)>=0);
check('sustenance ranks food earlier than craft',foodIdx(sust)<foodIdx(craft),`${foodIdx(sust)} vs ${foodIdx(craft)}`);
check('order differs by path',JSON.stringify(sust.map(x=>x.themeId))!==JSON.stringify(craft.map(x=>x.themeId)));
const hungry=computeBusinessSignals({...base,lastMonthStats:{...createZeroLastMonthStats(),unmetFood:5},pathShares:{sustenance:0.05,craft:0.9,trade:0.05}});
check('unmet food still protected first',hungry[0]?.source==='unmet_demand',`${hungry.map(x=>x.themeId+':'+x.source)}`);
console.log(`v3128 ${pass}/${pass+fail}`);if(fail)process.exit(1);
