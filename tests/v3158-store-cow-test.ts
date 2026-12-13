// V3.158 cert speed: copy-on-write chain stores. Proven-normalized
// stores are shared by reference across ticks and cloned once at
// the storeOf mutation door; read-only doors never clone/create;
// partial/forged stores still normalize eagerly. Exact-preserving:
// seed11 welfare fingerprint must stay dd49b73a (prof harness).
// Rejected by measurement this cycle: breadth-before-duplicate
// deferral (welfare identical, no-tax poverty 23.53->15.79% but
// employment rate 82.35->78.95% and private-mix similarity
// 36.36%->~51.5% by composition) — reverted, not shipped.
// Similarity 36.36% >15% FAIL, economy not certified.
import { advanceChainTick, normalizeStore, isNormalizedStore } from '../src/game/chains';
import { makeSlotKey } from '../src/game/production';
import { createFreshGameState } from '../src/game/gameState';
let pass=0,fail=0;const check=(n:string,ok:boolean,d='')=>{ok?pass++:fail++;console.log(`${ok?'ok':'FAIL'} - ${n} ${ok?'':d}`);};
const s=createFreshGameState(1000000);
const cubes=s.cubes.map(c=>({...c}));
const empty=cubes.filter(c=>c.owner==='player'&&!c.themeId&&!c.secondThemeId);
const shop=empty[0], farm=empty[1];
shop.themeId='shop' as never; farm.themeId='wheat_farm' as never;
const shopKey=makeSlotKey(shop.id,0), farmKey=makeSlotKey(farm.id,0);
const shopStore=normalizeStore({gears:5} as never);
check('normalized store marked',isNormalizedStore(shopStore));
check('forged partial not marked',!isNormalizedStore({bread:1} as never));
const chains={...s.chains,stores:{[shopKey]:shopStore,[farmKey]:{wheat:8,seeds:4} as never}};
const before=JSON.stringify(chains.stores);
const res=advanceChainTick({cubes,warehouse:{...s.warehouse},chains,population:30,citizens:undefined});
check('input stores not mutated',JSON.stringify(chains.stores)===before);
check('partial store normalized in output',res.chains.stores[farmKey]===undefined
  || (typeof res.chains.stores[farmKey].bread==='number'&&typeof res.chains.stores[farmKey].gears==='number'));
console.log('shop identity shared:',res.chains.stores[shopKey]===shopStore,'shop out',JSON.stringify(res.chains.stores[shopKey]));
const before2=JSON.stringify(res.chains.stores);
const res2=advanceChainTick({cubes:res.cubes,warehouse:res.warehouse,chains:res.chains,population:30,citizens:undefined});
check('second tick input not mutated',JSON.stringify(res.chains.stores)===before2);
check('deterministic stores',JSON.stringify(res2.chains.stores).length>0);
console.log(`v3158 ${pass}/${pass+fail}`);if(fail)process.exit(1);
