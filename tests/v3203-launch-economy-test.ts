// V3.203 launch economy: no silver mint per sale, producer founding,
// monopoly second shop. Public V0.07 untouched.
import { readFileSync } from 'node:fs';
import { transferCitizenToCitizenExact } from '../src/game/goldLedger';
import { createFreshGameState } from '../src/game/gameState';
import { createSeededRng } from '../src/game/rng';
import { createEmptyChainState } from '../src/game/chains';
import { createZeroLastMonthStats } from '../src/game/spending';
import { computeBusinessSignals } from '../src/game/businessSignals';
let pass=0,fail=0;const check=(n:string,ok:boolean,d='')=>{ok?pass++:fail++;console.log(`${ok?'ok':'FAIL'} - ${n} ${ok?'':d}`);};
const s=createFreshGameState(1767225600000,11,createSeededRng(11));
const citizens=s.citizens.map((c,i)=>({...c,wealth:i===0?0:i===1?0:10,wageSilver:0}));
const slice={gold:0,treasurySilver:0,citizenWealth:citizens.reduce((a,c)=>a+c.wealth,0),
  palaceOfPeople:{gold:0,heldEstates:0},peoplesBank:{gold:0,loans:[]},ledger:[],day:1,citizens} as never;
const empty=transferCitizenToCitizenExact(slice,citizens[0].id,citizens[1].id,5);
check('empty payer 5-silver sale mints nothing',empty.movedSilver===0&&!empty.ok
  &&(empty.state as never as {citizens:{wealth:number}[]}).citizens[1].wealth===0);
const part=transferCitizenToCitizenExact(slice,citizens[2].id,citizens[1].id,1500);
const pc=(part.state as never as {citizens:{wealth:number;wageSilver?:number}[]}).citizens;
check('partial payment moves only held silver, total invariant',part.movedSilver===1000
  &&pc[2].wealth===0&&pc[1].wealth===10
  &&pc.reduce((a,c)=>a+c.wealth*100+(c.wageSilver??0),0)
    ===citizens.reduce((a,c)=>a+c.wealth*100,0));
const spendSrc=readFileSync('src/game/spending.ts','utf8');
check('no raw citizen purseAdd pairs left in spending',!spendSrc.includes('purseAdd({ gold: c.wealth'));
function signalsWith(themes:string[],citizenCount=0,foodRevenue=0,wh:Record<string,number>={}){
  const st=createFreshGameState(1767225600000,11,createSeededRng(11));
  const emptyC=st.cubes.filter(c=>c.owner==='player'&&!c.themeId&&!c.secondThemeId);
  const cubes=st.cubes.map(c=>{const i=emptyC.findIndex(e=>e.id===c.id);return i>=0&&i<themes.length?{...c,themeId:themes[i] as never}:c;});
  const base=st.citizens;
  const many=Array.from({length:Math.max(base.length,citizenCount)},(_,i)=>({...base[i%base.length],id:1000+i,wealth:5}));
  return computeBusinessSignals({cubes,chains:createEmptyChainState(),warehouse:{...st.warehouse,...wh} as never,
    citizens:many,totalMonths:6,staffedSlots:new Set<string>(),prices:st.prices,
    lastMonthStats:{...createZeroLastMonthStats(),foodRevenue,humanNeedUnmet:{}}});
}
check('shop+bakery signals oil well even when coal substitute covers need',
  signalsWith(['shop','bakery']).some(x=>x.themeId==='oil_well'));
check('no bakery/blacksmith: oil well not signalled (beginning protected)',
  !signalsWith(['shop']).some(x=>x.themeId==='oil_well'));
check('shop+gold+gem signals jeweler even when clothes substitute covers need',
  signalsWith(['shop'],0,0,{goldOre:2,gem:2}).some(x=>x.themeId==='jeweler'));
check('one shop + 20 citizens + food revenue signals competing shop',
  signalsWith(['shop'],24,50).some(x=>x.themeId==='shop'&&x.source==='unemployment'));
check('one shop early kingdom: no competing shop yet',
  !signalsWith(['shop'],10,50).some(x=>x.themeId==='shop'&&x.source==='unemployment'));
console.log(`v3203-launch-economy ${pass}/${pass+fail}`);if(fail)process.exit(1);
