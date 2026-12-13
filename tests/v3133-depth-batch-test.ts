// V3.133: depth batch scales with real waiting adults (seats lagged
// population, welfare wallet poverty 36.84% m12; decision similarity
// 62.86%). Multiple dominant-family depth themes, crew-gated.
import { computeBusinessSignals } from '../src/game/businessSignals';
import { createFreshGameState } from '../src/game/gameState';
import { createSeededRng } from '../src/game/rng';
import { createEmptyChainState } from '../src/game/chains';
import { createZeroLastMonthStats } from '../src/game/spending';
let pass=0,fail=0;const check=(n:string,ok:boolean,d='')=>{ok?pass++:fail++;console.log(`${ok?'ok':'FAIL'} - ${n} ${ok?'':d}`);};
const s=createFreshGameState(1767225600000,11,createSeededRng(11));
const cubes=s.cubes.map((c)=>({...c}));
const empty=cubes.filter((c)=>c.owner==='player'&&c.themeId!=='palace'&&c.themeId!=='mosque');
const themes=['shop','hotel','cotton_farm','flax_farm','mill','bakery','weaver'];
themes.forEach((t,i)=>{ if(empty[i]) empty[i].themeId=t as never; });
empty.forEach((c)=>{ c.secondThemeId='wheat_farm' as never; });
const mk=(n:number)=>s.citizens.map((c,i)=>i<n?{...c,jobCubeId:null,cvFiled:true,cvFiledMonth:0}:{...c,jobCubeId:0,cvFiled:false});
const base={cubes,chains:createEmptyChainState(),warehouse:{...s.warehouse,wheat:50,flax:50,cotton:50},totalMonths:6,lastMonthStats:createZeroLastMonthStats(),staffedSlots:new Set<string>(),prices:{bread:40,flour:5,wheat:3,cloth:30,flax:4,cotton:4,clothes:40} as never};
const many=computeBusinessSignals({...base,citizens:mk(8),pathShares:{sustenance:0.15,craft:0.15,trade:0.7}});
const depth=many.filter(x=>x.source==='unemployment').map(x=>x.themeId);
console.log('trade depth',depth);
check('many waiting: >=2 trade depth themes', depth.filter(t=>['shop','hotel','cotton_farm','flax_farm'].includes(t)).length>=2, depth.join(','));
const one=computeBusinessSignals({...base,citizens:mk(1),pathShares:{sustenance:0.15,craft:0.15,trade:0.7}});
const d1=one.filter(x=>x.source==='unemployment').map(x=>x.themeId);
console.log('one waiting depth',d1);
check('one waiting: depth batch does not exceed crew reality', d1.length<=2, d1.join(','));
const sust=computeBusinessSignals({...base,citizens:mk(8),pathShares:{sustenance:0.7,craft:0.15,trade:0.15}});
const ds=sust.filter(x=>x.source==='unemployment').map(x=>x.themeId);
console.log('sust depth',ds);
check('sustenance batch differs from trade batch', JSON.stringify(ds)!==JSON.stringify(depth));
check('no duplicate themes', new Set(many.map(x=>x.themeId)).size===many.length);
console.log(`v3133 ${pass}/${pass+fail}`);if(fail)process.exit(1);
