// V3.159 cert speed, exact-preserving: proven-normalized stores
// clone by spread without key revalidation; the cycle-loss law
// memoizes by prices identity (custom brokerPrice bypasses);
// isChainTheme is Set membership (keys identical to CHAIN_RECIPES).
// Rejected by measurement this cycle: PATH-SPECIFIC breadth
// (first-of-theme inside the dominant family before duplicate
// depth, waiting-crew sized, broker/family/margin/balance gated).
// Welfare identical (dd49b73a); no-tax poverty 23.53->15.79%
// (3/19), seats 14->16, employment 82.35->84.21% — but decision
// similarity worsened 36.36->51.52%: palm_grove+mill founded in
// the trade kingdom (recorded dates need + food chain), shared
// wheat/palm/shop/mill weight rose. Reverted, not shipped.
// Lesson: breadth must pair with an off-path alternative
// (shop/import satisfies the need) or similarity pays.
// Similarity 36.36% >15% FAIL, economy not certified.
import { normalizeStore, isNormalizedStore, chainCycleLossMaking, isChainTheme, CHAIN_RECIPES, CHAIN_THEME_IDS } from '../src/game/chains';
import { BASE_BUY_PRICES } from '../src/game/constants';
let pass=0,fail=0;const check=(n:string,ok:boolean,d='')=>{ok?pass++:fail++;console.log(`${ok?'ok':'FAIL'} - ${n} ${ok?'':d}`);};
const marked=normalizeStore({gears:5} as never);
const clone=normalizeStore(marked);
check('marked store clones equal',JSON.stringify(clone)===JSON.stringify(marked)&&clone!==marked);
check('clone marked normalized',isNormalizedStore(clone));
clone.gears=9;
check('clone mutation does not touch source',marked.gears===5);
const forged=normalizeStore({bread:-3,gears:2.7} as never);
check('forged store still rebuilt exact',forged.bread===0&&forged.gears===2&&forged.wheat===0);
check('isChainTheme matches recipe keys',
  CHAIN_THEME_IDS.every(t=>isChainTheme(t))
  && Object.keys(CHAIN_RECIPES).every(t=>isChainTheme(t as never))
  && !isChainTheme('shop' as never) && !isChainTheme(null));
const prices={...BASE_BUY_PRICES} as never;
const a=chainCycleLossMaking('wheat_farm',prices);
const b=chainCycleLossMaking('wheat_farm',prices);
check('loss memo stable verdict',a===b);
const cheap={...(BASE_BUY_PRICES as object),wheat:1,seeds:50} as never;
check('loss verdict follows prices identity',chainCycleLossMaking('wheat_farm',cheap)===true);
check('custom brokerPrice bypasses memo',
  chainCycleLossMaking('wheat_farm',prices,'broker',()=>1000)===false
  && chainCycleLossMaking('wheat_farm',prices,'broker',()=>0)===false);
console.log(`v3159 ${pass}/${pass+fail}`);if(fail)process.exit(1);
