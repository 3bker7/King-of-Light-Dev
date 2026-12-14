// V3.204 Ahmed: why rich 0 despite salary/goal money/king support?
// Measured seed11 12mo: top net worth 138 no-tax / 411 welfare vs old
// rich enter 420 (35 months of 12-gold wage) — stale gold-price scale.
// Bands recalibrated to wage scale; welfare rich+investor emerges
// under Ahmed's 30% cap, no-tax honestly slower.
import { CLASS_BANDS, deriveClassFromInputs } from '../src/game/classes';
let pass=0,fail=0; const check=(n:string,ok:boolean)=>{ok?pass++:fail++;console.log(`${ok?'ok':'FAIL'} - ${n}`);};
const inp=(score:number,biz=0,liq=score)=>({wealth:liq,monthlyIncome:12,employed:true,ownedBusinesses:biz,capitalGold:0,netWorthGold:score,liquidityGold:liq,realizableAssetsGold:score,debtGold:0,partnerCapitalGold:0,outfitBand:null,score} as any);
check('rich enter = 15 months wage (180), not 35 (420)',CLASS_BANDS.rich.enter===180);
check('investor enter = 25 months wage (300)',CLASS_BANDS.investor.enter===300);
check('successful owner 411+biz = investor',deriveClassFromInputs(inp(411,1,296),null)==='investor');
check('owner 157 liq71 = rich (hysteresis enter via prev rich)',deriveClassFromInputs(inp(157,1,71),'rich')==='rich');
check('worker savings 62 = working, no fake rich',deriveClassFromInputs(inp(62),null)==='working');
check('rich needs liquidity floor',deriveClassFromInputs(inp(400,1,5),null)!=='rich');
console.log(`${pass} pass, ${fail} fail`); if(fail)process.exit(1);
