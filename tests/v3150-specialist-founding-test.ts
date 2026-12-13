// V3.150 recorded unmet household demand outranks hypothetical
// links/depth duplicates so a specialist can actually found in
// the measurement cell (seed11 welfare: coal_mine founded and
// survived to month 12; no-tax identical). Capital/grant/path
// gates still bind; starvation/broker/stall stay above.
import { computeBusinessSignals } from '../src/game/businessSignals';
import { createFreshGameState } from '../src/game/gameState';
import { createSeededRng } from '../src/game/rng';
import { createEmptyChainState } from '../src/game/chains';
import { createZeroLastMonthStats } from '../src/game/spending';
import { everyResourceWheelCoverage } from '../src/game/humanNeeds';
let pass=0,fail=0;const check=(n:string,ok:boolean,d='')=>{ok?pass++:fail++;console.log(`${ok?'ok':'FAIL'} - ${n} ${ok?'':d}`);};
const s=createFreshGameState(1767225600000,11,createSeededRng(11));
const cubes=s.cubes.map(c=>({...c}));
const empty=cubes.filter(c=>c.owner==='player'&&c.themeId!=='palace'&&c.themeId!=='mosque');
['shop','hotel','cotton_farm','flax_farm'].forEach((t,i)=>{if(empty[i])empty[i].themeId=t as never;});
empty.forEach(c=>{c.secondThemeId=null as never;});
const citizens=s.citizens.map((c,i)=>i<8?{...c,jobCubeId:null,cvFiled:true,cvFiledMonth:0}:{...c,jobCubeId:0,cvFiled:false});
const signals=computeBusinessSignals({cubes,chains:createEmptyChainState(),warehouse:{...s.warehouse},citizens,totalMonths:6,staffedSlots:new Set<string>(),prices:s.prices,pathShares:{sustenance:0.15,craft:0.15,trade:0.7},lastMonthStats:{...createZeroLastMonthStats(),humanNeedUnmet:{coal:4,tea:2}}});
const firstSpecialist=signals.findIndex(x=>x.source==='unmet_demand');
const firstHypothetical=signals.findIndex(x=>x.source==='missing_link'||x.source==='unemployment');
check('recorded unmet demand before hypothetical/depth',firstSpecialist>=0&&(firstHypothetical<0||firstSpecialist<firstHypothetical),signals.map(x=>x.themeId+':'+x.source).join(','));
check('coal specialist named with households',signals.some(x=>x.themeId==='coal_mine'&&x.demandHouseholds===4));
check('every resource reciprocal wheel >70%',everyResourceWheelCoverage().share>0.7);
console.log(`v3150 ${pass}/${pass+fail}`);if(fail)process.exit(1);
