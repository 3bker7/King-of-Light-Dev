// V3.107 broker-first: measured seed11 no-tax, mill born month8 with
// no shop to sell flour through -> liquidated month12; bakery request
// expired. Missing-shop signal must outrank downstream chain links;
// once a shop stands, food priority resumes (bakery next).
import { computeBusinessSignals } from '../src/game/businessSignals';
import { createEmptyChainState } from '../src/game/chains';
import { createFreshGameState } from '../src/game/gameState';
import { createZeroLastMonthStats } from '../src/game/spending';
let pass=0,fail=0;
const check=(n:string,c:boolean,d='')=>{c?pass++:fail++;console.log(`${c?'PASS':'FAIL'} ${n} ${c?'':d}`);};
function signals(themes:string[]){
  const st:any=createFreshGameState(3);
  const free=st.cubes.filter((c:any)=>c.owner==='player'&&!c.themeId&&!c.secondThemeId);
  themes.forEach((t,i)=>{free[i].themeId=t;});
  return computeBusinessSignals({cubes:st.cubes,chains:createEmptyChainState(),
    warehouse:st.warehouse,citizens:st.citizens,totalMonths:12,
    lastMonthStats:createZeroLastMonthStats(),staffedSlots:new Set(),prices:st.prices});
}
const noShop=signals(['wheat_farm','mill']);
check('shop signal exists without shop', noShop.some(s=>s.themeId==='shop'), JSON.stringify(noShop.map(s=>s.themeId)));
check('bakery signal exists (chain continuation)', noShop.some(s=>s.themeId==='bakery'));
check('broker shop outranks bakery', noShop[0]?.themeId==='shop', JSON.stringify(noShop.map(s=>s.themeId)));
const withShop=signals(['wheat_farm','mill','shop']);
check('no shop signal when shop stands', !withShop.some(s=>s.themeId==='shop'));
check('bakery first once broker stands', withShop[0]?.themeId==='bakery', JSON.stringify(withShop.map(s=>s.themeId)));
console.log(`\n${pass} pass, ${fail} fail`); process.exit(fail?1:0);
