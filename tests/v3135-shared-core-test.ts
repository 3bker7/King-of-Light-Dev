// V3.135 shared-core root: rank deferral never stopped founding
// (privateLand iterates every signal), so every kingdom completed
// every chain (seed11 m12 decision similarity 53.33%). While the
// dominant family has real depth demand, hypothetical off-path
// missing-link completion waits; real need never waits.
import { computeBusinessSignals } from '../src/game/businessSignals';
import { createFreshGameState } from '../src/game/gameState';
import { createSeededRng } from '../src/game/rng';
import { createEmptyChainState } from '../src/game/chains';
import { createZeroLastMonthStats } from '../src/game/spending';
let pass=0,fail=0;const check=(n:string,ok:boolean,d='')=>{ok?pass++:fail++;console.log(`${ok?'ok':'FAIL'} - ${n} ${ok?'':d}`);};
const s=createFreshGameState(1767225600000,11,createSeededRng(11));
const cubes=s.cubes.map((c)=>({...c}));
const empty=cubes.filter((c)=>c.owner==='player'&&c.themeId!=='palace'&&c.themeId!=='mosque');
// sustenance stands (wheat/mill/bakery) + shop broker; flax stocked,
// no weaver -> hypothetical craft missing_link.
const themes=['wheat_farm','mill','bakery','shop'];
themes.forEach((t,i)=>{ if(empty[i]) empty[i].themeId=t as never; });
empty.forEach((c)=>{ c.secondThemeId=null as never; });
const citizens=s.citizens.map((c,i)=>i<8?{...c,jobCubeId:null,cvFiled:true,cvFiledMonth:0}:{...c,jobCubeId:0,cvFiled:false});
const base={cubes,chains:createEmptyChainState(),warehouse:{...s.warehouse,wheat:50,flax:50,cotton:50,flour:50},citizens,totalMonths:6,staffedSlots:new Set<string>(),prices:{bread:40,flour:5,wheat:3,cloth:30,flax:4,cotton:4,clothes:40} as never,pathShares:{sustenance:0.7,craft:0.15,trade:0.15}};
const withDepth=computeBusinessSignals({...base,lastMonthStats:createZeroLastMonthStats()});
console.log('withDepth',withDepth.map(x=>x.themeId+':'+x.source));
check('depth named inside dominant family', withDepth.some(x=>x.source==='unemployment'&&['bakery','restaurant','cafe','mill','wheat_farm','pasture'].includes(x.themeId)));
check('off-path hypothetical weaver waits while depth demand stands', !withDepth.some(x=>x.themeId==='weaver'), withDepth.map(x=>x.themeId).join(','));
// No waiting adults -> no depth demand -> missing link returns.
const employed=s.citizens.map((c)=>({...c,jobCubeId:0,cvFiled:false}));
const noDepth=computeBusinessSignals({...base,citizens:employed,pathShares:{sustenance:1/3,craft:1/3,trade:1/3},lastMonthStats:createZeroLastMonthStats()});
console.log('noDepth',noDepth.map(x=>x.themeId+':'+x.source));
check('missing link returns when path balanced', noDepth.some(x=>x.source==='missing_link'&&(x.themeId==='weaver'||x.themeId==='flax_farm')));
// Real hunger never waits, even with depth demand.
const hungry=computeBusinessSignals({...base,lastMonthStats:{...createZeroLastMonthStats(),unmetFood:5}});
check('unmet food protected beside depth', hungry.some(x=>x.source==='unmet_demand'));
console.log(`v3135 ${pass}/${pass+fail}`);if(fail)process.exit(1);
