// V3.160 off-path alternative: trade kingdom + standing broker shop
// defers sustenance specialist founding (shop substitute/import
// alternative); craft specialist untouched; no shop -> signal returns;
// sustenance kingdom keeps its own specialist signal.
import { computeBusinessSignals } from '../src/game/businessSignals';
import { createFreshGameState } from '../src/game/gameState';
import { createSeededRng } from '../src/game/rng';
import { createEmptyChainState } from '../src/game/chains';
import { createZeroLastMonthStats } from '../src/game/spending';
let pass=0,fail=0;const check=(n:string,ok:boolean,d='')=>{ok?pass++:fail++;console.log(`${ok?'ok':'FAIL'} - ${n} ${ok?'':d}`);};
const s=createFreshGameState(1767225600000,11,createSeededRng(11));
const mk=(themes:string[])=>{const cubes=s.cubes.map(c=>({...c}));const empty=cubes.filter(c=>c.owner==='player'&&c.themeId!=='palace'&&c.themeId!=='mosque');themes.forEach((t,i)=>{if(empty[i])empty[i].themeId=t as never;});empty.forEach(c=>{c.secondThemeId=null as never;});return cubes;};
const citizens=s.citizens.map(c=>({...c,jobCubeId:0,cvFiled:false}));
const run=(cubes:any,pathShares:any)=>computeBusinessSignals({cubes,chains:createEmptyChainState(),warehouse:{...s.warehouse},citizens,totalMonths:6,staffedSlots:new Set<string>(),prices:s.prices,pathShares,lastMonthStats:{...createZeroLastMonthStats(),humanNeedUnmet:{honey:3,coal:4}}});
const trade=run(mk(['shop','hotel','flax_farm']),{sustenance:0.15,craft:0.15,trade:0.7});
check('trade+shop defers orchard/apiary (sustenance)',!trade.some(x=>x.themeId==='orchard'),trade.map(x=>x.themeId).join(','));
check('craft coal_mine untouched',trade.some(x=>x.themeId==='coal_mine'&&x.demandHouseholds===4));
const noShop=run(mk(['hotel','flax_farm']),{sustenance:0.15,craft:0.15,trade:0.7});
check('no shop -> orchard signal returns',noShop.some(x=>x.themeId==='orchard'));
const sust=run(mk(['shop','hotel']),{sustenance:0.7,craft:0.15,trade:0.15});
check('sustenance kingdom keeps orchard',sust.some(x=>x.themeId==='orchard'));
const balanced=run(mk(['shop','hotel']),{sustenance:1/3,craft:1/3,trade:1/3});
check('balanced path -> orchard returns',balanced.some(x=>x.themeId==='orchard'));
console.log(`v3160 ${pass}/${pass+fail}`);if(fail)process.exit(1);
