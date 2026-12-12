// V3.110 chain order + flood cap. Measured seed11 no-tax (V3.109):
// weaver born m9 on genesis fiber (50 flax+50 cotton), ate it in a
// month, closed no-sale m13 — no fiber farm signalled in time;
// second wheat farm born m10 before any mill, wheat flooded to
// 1309, price pinned at 1 silver, owner illiquid/died; flour
// overflowed the central reserve to 1323 units. Fixes: stock-cover
// gate (150 cycles) before a downstream link is born from stock,
// duplicate intermediate producer redirects to its missing
// downstream, stalled standing business outranks new links, and
// central-reserve overflow capped per good so producers stall
// honestly instead of flooding.
import { chainBalanceGate, computeBusinessSignals, STOCK_COVER_CYCLES } from '../src/game/businessSignals';
import { CENTRAL_OVERFLOW_CAP_PER_GOOD, createEmptyChainState } from '../src/game/chains';
import { createFreshGameState } from '../src/game/gameState';
import { createZeroLastMonthStats } from '../src/game/spending';
let pass=0,fail=0;
const check=(n:string,c:boolean,d='')=>{c?pass++:fail++;console.log(`${c?'PASS':'FAIL'} ${n} ${c?'':d}`);};
function fixture(themes:string[], wh:any={}){
  const st:any=createFreshGameState(3);
  const free=st.cubes.filter((c:any)=>c.owner==='player'&&!c.themeId&&!c.secondThemeId);
  themes.forEach((t,i)=>{free[i].themeId=t;});
  const warehouse={...st.warehouse,...wh};
  return {st,warehouse,
    signals:()=>computeBusinessSignals({cubes:st.cubes,chains:createEmptyChainState(),
      warehouse,citizens:st.citizens,totalMonths:12,
      lastMonthStats:createZeroLastMonthStats(),staffedSlots:new Set(),prices:st.prices})};
}
// 1. Weaver on thin genesis fiber: bottleneck is the fiber farm.
{
  const f=fixture(['shop'],{flax:50,cotton:50,cloth:0});
  const gate=chainBalanceGate('weaver',f.st.cubes,f.warehouse);
  check('thin fiber stock gates weaver to fiber farm', !gate.ok && (gate.bottleneckTheme==='flax_farm'||gate.bottleneckTheme==='cotton_farm'), JSON.stringify(gate));
  const sig=f.signals();
  check('no weaver signal before fiber farm', !sig.some(s=>s.themeId==='weaver'), JSON.stringify(sig.map(s=>s.themeId)));
}
// 2. Deep fiber stock (>=150 cycles = 300 units) may birth weaver.
{
  const f=fixture(['shop'],{flax:200,cotton:200,cloth:0});
  const gate=chainBalanceGate('weaver',f.st.cubes,f.warehouse);
  check('deep fiber stock passes cover gate', gate.ok, JSON.stringify(gate));
  check('cover constant is 150 cycles', STOCK_COVER_CYCLES===150);
}
// 3. Duplicate wheat farm before any mill redirects to mill.
{
  const f=fixture(['shop','wheat_farm'],{wheat:0,flour:0});
  const sig=f.signals();
  check('mill signalled, not second wheat farm first',
    sig[0]?.themeId==='mill' && !sig.some(s=>s.themeId==='wheat_farm'),
    JSON.stringify(sig.map(s=>s.themeId)));
}
// 4. Overflow cap is a real finite buffer.
check('central overflow cap finite 240', CENTRAL_OVERFLOW_CAP_PER_GOOD===240);
console.log(`\n${pass} pass, ${fail} fail`); process.exit(fail?1:0);
