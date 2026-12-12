// V3.109 desert carrier: measured seed11 no-tax, a citizen frontier
// plot touches the kingdom only at a corner, so the owned-only transit
// law gave palace->shop path null forever — genesis seeds never left
// the warehouse, wheat farms starved no_seeds, and every chain project
// died no-sale at age 2 months with cash still in the owner's pocket.
// A goods carrier walks open desert: neutral EMPTY land is walkable
// wilderness; village/sea/buildings/natural/rock/other owners block.
import { findChainPathCells, isCellBlockedForChainTransit } from '../src/game/chains';
import { createFreshGameState } from '../src/game/gameState';
import { createSeededRng } from '../src/game/rng';
import { findPalaceCube } from '../src/game/production';
let pass=0,fail=0;
const check=(n:string,c:boolean,d='')=>{c?pass++:fail++;console.log(`${c?'PASS':'FAIL'} ${n} ${c?'':d}`);};
const base:any={id:1,row:0,col:0,owner:'neutral',themeId:null,secondThemeId:null,isRocky:false,isVillage:false,naturalFeature:null,privateOwnerId:null};
check('neutral empty desert is walkable', !isCellBlockedForChainTransit({...base}));
check('neutral village blocks', isCellBlockedForChainTransit({...base,isVillage:true}));
check('neutral sea feature blocks', isCellBlockedForChainTransit({...base,naturalFeature:'sea'}));
check('neutral forest is crossed on foot', !isCellBlockedForChainTransit({...base,naturalFeature:'forest'}));
check('neutral rocky desert is crossed on foot', !isCellBlockedForChainTransit({...base,isRocky:true}));
check('neutral themed cell blocks', isCellBlockedForChainTransit({...base,themeId:'house'}));
check('bank land blocks', isCellBlockedForChainTransit({...base,owner:'bank'}));
check('owned sea blocks', isCellBlockedForChainTransit({...base,owner:'player',themeId:'sea'}));
check('owned empty street walkable', !isCellBlockedForChainTransit({...base,owner:'player'}));
// The measured genesis geometry: palace to a corner-touching frontier
// shop plot must have a real carrier route across the open sand.
const s:any=createFreshGameState(1767225600000,11,createSeededRng(11));
const palace=findPalaceCube(s.cubes)!;
const frontier=s.cubes.find((c:any)=>c.col===8&&c.row===7);
const granted={...frontier,owner:'player',privateOwnerId:7,themeId:'shop'};
const cubes=s.cubes.map((c:any)=>c.id===frontier.id?granted:c);
const path=findChainPathCells(cubes,palace,granted,s.bridges);
check('palace -> corner frontier shop has a carrier path', path!==null&&path>0,String(path));
// Price formation bound (same measured run): seeds 6->400, flax
// 12->400, treasury drained buying at the ceiling. Persistent chain
// demand must hold a scarcity premium, never the anti-forgery ceiling.
import { applyInstantTrades, netInstantTrades } from '../src/game/liveBourse';
import { createInitialPrices } from '../src/game/constants';
{
  let prices:any=createInitialPrices(); let pressure:any={};
  for(let i=0;i<4000;i++){const r=applyInstantTrades(prices,pressure,[{resource:'seeds',qty:24,side:'demand',stock:10,coverFactorOverride:0.25}]);prices=r.prices;pressure=r.pressure;}
  check('persistent seed demand bounded below 6x anchor', prices.seeds<36, String(prices.seeds));
  check('persistent seed demand still holds a premium', prices.seeds>6, String(prices.seeds));
  let p2:any=createInitialPrices(); let pr2:any={};
  for(let i=0;i<4000;i++){const r=applyInstantTrades(p2,pr2,[{resource:'flax',qty:24,side:'supply',stock:600,coverFactorOverride:0.25}]);p2=r.prices;pr2=r.pressure;}
  check('persistent flax surplus eases price, floor kept', p2.flax<12&&p2.flax>=0.5, String(p2.flax));
  const netted=netInstantTrades([{resource:'seeds',qty:10,side:'demand',stock:40},{resource:'seeds',qty:4,side:'supply',stock:100}]);
  check('netted legs carry weighted real stock', netted.length===1&&netted[0].qty===6&&netted[0].stock===57, JSON.stringify(netted));
}
console.log(`\n${pass} pass, ${fail} fail`); process.exit(fail?1:0);
