// V3.134: depth breadth not monoculture (seed11 welfare wheat x3,
// decision similarity 53.33%). Least-duplicated proven family theme
// deepens first; gates unchanged.
import { computeBusinessSignals } from '../src/game/businessSignals';
import { createFreshGameState } from '../src/game/gameState';
import { createSeededRng } from '../src/game/rng';
import { createEmptyChainState } from '../src/game/chains';
import { createZeroLastMonthStats } from '../src/game/spending';
let pass=0,fail=0;const check=(n:string,ok:boolean,d='')=>{ok?pass++:fail++;console.log(`${ok?'ok':'FAIL'} - ${n} ${ok?'':d}`);};
const s=createFreshGameState(1767225600000,11,createSeededRng(11));
const cubes=s.cubes.map((c)=>({...c}));
const empty=cubes.filter((c)=>c.owner==='player'&&c.themeId!=='palace'&&c.themeId!=='mosque');
// sustenance monoculture shape: wheat x3, mill x1, bakery x1 (+ shop/weaver/flax common)
const themes=['wheat_farm','wheat_farm','wheat_farm','mill','bakery','shop','weaver','flax_farm'];
themes.forEach((t,i)=>{ if(empty[i]) empty[i].themeId=t as never; });
empty.forEach((c)=>{ c.secondThemeId=null as never; });
const citizens=s.citizens.map((c,i)=>i<8?{...c,jobCubeId:null,cvFiled:true,cvFiledMonth:0}:{...c,jobCubeId:0,cvFiled:false});
const sig=computeBusinessSignals({cubes,chains:createEmptyChainState(),warehouse:{...s.warehouse,wheat:50,flax:50,cotton:50,flour:50},citizens,totalMonths:6,lastMonthStats:createZeroLastMonthStats(),staffedSlots:new Set<string>(),prices:{bread:40,flour:5,wheat:3,cloth:30,flax:4,cotton:4,clothes:40} as never,pathShares:{sustenance:0.7,craft:0.15,trade:0.15}});
const depth=sig.filter(x=>x.source==='unemployment').map(x=>x.themeId);
console.log('sustenance depth order',depth);
check('least-duplicated family theme before wheat x3', depth.length>0 && depth[0]!=='wheat_farm' && !depth.includes('wheat_farm'), depth.join(','));
check('depth stays inside dominant family', depth.every(t=>['bakery','restaurant','cafe','mill','wheat_farm','pasture'].includes(t)), depth.join(','));
check('no duplicate themes', new Set(sig.map(x=>x.themeId)).size===sig.length);
console.log(`v3134 ${pass}/${pass+fail}`);if(fail)process.exit(1);
