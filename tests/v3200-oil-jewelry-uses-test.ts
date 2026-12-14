// V3.200 (احمد): petroleum/gas + jewelry get REAL consumers —
// household cooking/heating gas from the shop shelf, bakery oven
// fuel, blacksmith forge fuel, jewelry occasion/mahr purchase.
// Optional comfort only: no basic gate, beginning unharmed.
import { readFileSync } from 'node:fs';
import { HUMAN_NEEDS, chooseNeedGood, everyResourceWheelCoverage, householdNeedThisMonth } from '../src/game/humanNeeds';
import { createFreshGameState } from '../src/game/gameState';
import { createSeededRng } from '../src/game/rng';
import { createEmptyChainState, normalizeStore, sanitizeChainStateOnHydrate } from '../src/game/chains';
import { runCitizenSpending, createZeroLastMonthStats } from '../src/game/spending';
import { computeBusinessSignals } from '../src/game/businessSignals';
import { makeSlotKey } from '../src/game/production';
import { THEMES } from '../src/game/constants';
let pass=0,fail=0;const check=(n:string,ok:boolean,d='')=>{ok?pass++:fail++;console.log(`${ok?'ok':'FAIL'} - ${n} ${ok?'':d}`);};

const oil=HUMAN_NEEDS.find(n=>n.good==='oil')!;
const jew=HUMAN_NEEDS.find(n=>n.good==='jewelry')!;
check('oil gas need: all-year, coal substitute, oil_well producer',!!oil&&oil.months.length===0&&oil.substitute==='coal'&&oil.producerTheme==='oil_well');
check('jewelry occasion need: seasonal, clothes substitute, jeweler producer',!!jew&&jew.months.length===2&&jew.substitute==='clothes'&&jew.producerTheme==='jeweler');
check('gas bought only stocked+above reserve',chooseNeedGood(oil,g=>g==='oil'?3:0,g=>g==='oil'?20:12,500,200)?.good==='oil'
  &&chooseNeedGood(oil,g=>g==='oil'?3:0,g=>g==='oil'?20:12,210,200)?.good!=='oil');
check('jewelry only for households with means (220+reserve)',chooseNeedGood(jew,g=>g==='jewelry'?1:0,g=>g==='jewelry'?220:20,300,200)?.good!=='jewelry'
  &&chooseNeedGood(jew,g=>g==='jewelry'?1:0,g=>g==='jewelry'?220:20,1000,200)?.good==='jewelry');
check('goldOre+gem consumed by jeweler whose jewelry now sells',THEMES.jeweler.inputs?.some(i=>i.resource==='goldOre')===true&&THEMES.jeweler.inputs?.some(i=>i.resource==='gem')===true);
check('every resource named wheel consumer',everyResourceWheelCoverage().share===1);
check('shelf store keeps oil+jewelry (normalize+hydrate)',normalizeStore({oil:4,jewelry:2} as never).oil===4&&normalizeStore({oil:4,jewelry:2} as never).jewelry===2);
const chainsSrc=readFileSync('src/game/chains.ts','utf8');
check('warehouse->shop restock legs carry oil+jewelry',chainsSrc.includes("'oil', 'jewelry'")&&chainsSrc.includes("oil: sanitizeAmount(s.oil)"));
check('some household really needs gas in a year',Array.from({length:12},(_,m)=>m).some(m=>[1,2,3,4,5,6,7,8].some(h=>householdNeedThisMonth(h,m).good==='oil')));

// ── Integration: staffed bakery + blacksmith buy oven/forge fuel
// from a PRIVATE shop shelf; the shop owner is really paid.
function fuelRun(oilOnShelf:number, prices?:never){
  const s=createFreshGameState(1767225600000,11,createSeededRng(11));
  const empty=s.cubes.filter(c=>c.owner==='player'&&!c.themeId&&!c.secondThemeId);
  const [shopC,bakeryC,smithC]=empty;
  const owner=s.citizens[0];
  const cubes=s.cubes.map(c=>{
    if(c.id===shopC.id)return{...c,themeId:'shop' as const,privateOwnerId:owner.id};
    if(c.id===bakeryC.id)return{...c,themeId:'bakery' as const,privateOwnerId:null};
    if(c.id===smithC.id)return{...c,themeId:'blacksmith' as const,privateOwnerId:null};
    return c;});
  const citizens=s.citizens.map(c=>({...c,wealth:60,wageSilver:0}));
  const chains={...createEmptyChainState(),stores:{[makeSlotKey(shopC.id,0)]:normalizeStore({crops:600,bread:100,oil:oilOnShelf,jewelry:2,coal:20,clothes:20} as never)}};
  const staffed=new Set([makeSlotKey(shopC.id,0),makeSlotKey(bakeryC.id,0),makeSlotKey(smithC.id,0)]);
  const res=runCitizenSpending({cubes,warehouse:{...s.warehouse},gold:500,treasurySilver:0,population:citizens.length,
    inflationIndex:100,citizens,totalMonths:5,lastSpentMonth:4,prices:prices??s.prices,
    palaceOfPeople:{gold:0,heldEstates:0},staffedSlots:staffed,rng:createSeededRng(7),chains});
  return{res,owner,shopC};
}
const a=fuelRun(10);
check('bakery oven burns 1 oil/month from shelf',a.res.lastMonthStats.oilOvenFuelUnits===1,JSON.stringify(a.res.lastMonthStats.oilOvenFuelUnits));
check('blacksmith forge burns 1 oil/month from shelf',a.res.lastMonthStats.oilForgeFuelUnits===1);
const shelfAfter=(a.res.chains!.stores[makeSlotKey(a.shopC.id,0)] as never as {oil:number}).oil;
check('shelf oil really consumed (fuel+household gas)',shelfAfter<10,`shelf=${shelfAfter}`);
const ownerAfter=a.res.citizens.find(c=>c.id===a.owner.id)!;
check('private shop owner really paid for fuel/goods',ownerAfter.wealth*100+(ownerAfter.wageSilver??0)>6000-30*9*1,`${ownerAfter.wealth}`);
const b=fuelRun(0);
check('no oil on shelf: fuel optional, nothing breaks, 0 burned',b.res.lastMonthStats.oilOvenFuelUnits===0&&b.res.lastMonthStats.oilForgeFuelUnits===0);
const s0=createFreshGameState(1767225600000,11,createSeededRng(11));
const dear=fuelRun(10,{...s0.prices,oil:100,coal:12} as never);
check('oil dearer than 2x coal: ovens/forges burn coal instead',dear.res.lastMonthStats.oilOvenFuelUnits===0&&dear.res.lastMonthStats.oilForgeFuelUnits===0);

// ── Founding gates: no producer signal before real consumers stand.
function signalsWith(themes:string[],unmet:Record<string,number>,wh:Record<string,number>={}){
  const s=createFreshGameState(1767225600000,11,createSeededRng(11));
  const empty=s.cubes.filter(c=>c.owner==='player'&&!c.themeId&&!c.secondThemeId);
  const cubes=s.cubes.map(c=>{const i=empty.findIndex(e=>e.id===c.id);return i>=0&&i<themes.length?{...c,themeId:themes[i] as never}:c;});
  return computeBusinessSignals({cubes,chains:createEmptyChainState(),warehouse:{...s.warehouse,...wh} as never,
    citizens:s.citizens,totalMonths:6,staffedSlots:new Set<string>(),prices:s.prices,
    lastMonthStats:{...createZeroLastMonthStats(),humanNeedUnmet:unmet}});
}
check('early kingdom: unmet gas does NOT divert founding to oil well',!signalsWith([],{oil:5}).some(x=>x.themeId==='oil_well'));
check('shop+bakery standing: unmet gas signals oil well',signalsWith(['shop','bakery'],{oil:5}).some(x=>x.themeId==='oil_well'));
check('jeweler not signalled without gold+gem stock',!signalsWith(['shop'],{jewelry:3}).some(x=>x.themeId==='jeweler'));
check('shop+gold+gem stocked: unmet jewelry signals jeweler',signalsWith(['shop'],{jewelry:3},{goldOre:2,gem:2}).some(x=>x.themeId==='jeweler'));
check('hydrate keeps shelf oil/jewelry, drops forged negatives',(()=>{
  const s=createFreshGameState(1767225600000,11,createSeededRng(11));
  const shop=s.cubes.find(c=>c.owner==='player')!;
  const cubes=s.cubes.map(c=>c.id===shop.id?{...c,themeId:'shop' as const}:c);
  const h=sanitizeChainStateOnHydrate({stores:{[makeSlotKey(shop.id,0)]:{oil:3,jewelry:-5}}},cubes);
  const st=h.stores[makeSlotKey(shop.id,0)] as never as {oil:number;jewelry:number}|undefined;
  return !!st&&st.oil===3&&st.jewelry===0;})());
console.log(`v3200-oil-jewelry-uses ${pass}/${pass+fail}`);if(fail)process.exit(1);
