// V3.132: trade depth was silently barred — shop/hotel have no
// recipe, chainMarginSilver=0, old >0 gate excluded them; sustenance
// and craft could deepen, trade could not (asymmetry, reconvergence
// seed11 month12 decision similarity 82.86%). Also seat-capture
// measurement: top owner slots, not total private slots.
import { computeBusinessSignals, chainMarginSilver } from '../src/game/businessSignals';
import { createFreshGameState } from '../src/game/gameState';
import { createSeededRng } from '../src/game/rng';
import { createEmptyChainState } from '../src/game/chains';
import { createZeroLastMonthStats } from '../src/game/spending';
import { privateEvidence } from '../src/game/kingdomIdentity';
let pass=0,fail=0;const check=(n:string,ok:boolean,d='')=>{ok?pass++:fail++;console.log(`${ok?'ok':'FAIL'} - ${n} ${ok?'':d}`);};
check('shop margin is 0 (no recipe, broker spread)', chainMarginSilver('shop')===0);
const s=createFreshGameState(1767225600000,11,createSeededRng(11));
const cubes=s.cubes.map((c)=>({...c}));
const empty=cubes.filter((c)=>c.owner==='player'&&c.themeId!=='palace'&&c.themeId!=='mosque');
const themes=['shop','wheat_farm','mill','bakery','flax_farm','weaver'];
themes.forEach((t,i)=>{ if(empty[i]) empty[i].themeId=t as never; });
empty.forEach((c)=>{ c.secondThemeId='wheat_farm' as never; });
const citizens=s.citizens.map((c,i)=>i<3?{...c,jobCubeId:null,cvFiled:true,cvFiledMonth:0}:c);
const base={cubes,chains:createEmptyChainState(),warehouse:{...s.warehouse,wheat:50,flax:50,cotton:50},citizens,totalMonths:6,lastMonthStats:createZeroLastMonthStats(),staffedSlots:new Set<string>(),prices:{bread:40,flour:5,wheat:3,cloth:30,flax:4,cotton:4,clothes:40} as never};
const trade=computeBusinessSignals({...base,pathShares:{sustenance:0.15,craft:0.15,trade:0.7}});
console.log('trade',trade.map(x=>x.themeId+':'+x.source));
check('trade kingdom can deepen shop (second broker)', trade.some((x)=>x.themeId==='shop'), trade.map(x=>x.themeId).join(','));
const sust=computeBusinessSignals({...base,pathShares:{sustenance:0.7,craft:0.15,trade:0.15}});
check('sustenance still deepens food family', sust.some((x)=>['bakery','mill','wheat_farm'].includes(x.themeId)), sust.map(x=>x.themeId).join(','));
check('founding order differs trade vs sustenance', JSON.stringify(trade.map(x=>x.themeId))!==JSON.stringify(sust.map(x=>x.themeId)));
// Seat capture: 7 owners x 1 slot -> top share 1/7, not 7/10.
const ev=privateEvidence(Array.from({length:7},(_,i)=>({themeId:'shop',secondThemeId:null,privateOwnerId:i+1})) as never);
check('7 owners x1: topOwnerShare 1/7', Math.abs(ev.topOwnerShare-1/7)<1e-9, String(ev.topOwnerShare));
check('seat capture vs 10 seats = 0.1 not 0.7', Math.abs(ev.topOwnerShare*ev.privateSlots/10-0.1)<1e-9);
const ev2=privateEvidence(Array.from({length:7},()=>({themeId:'shop',secondThemeId:null,privateOwnerId:1})) as never);
check('one owner x7: capture 0.7 of 10 seats (real capture still caught)', Math.abs(ev2.topOwnerShare*ev2.privateSlots/10-0.7)<1e-9);
console.log(`v3132 ${pass}/${pass+fail}`);if(fail)process.exit(1);
