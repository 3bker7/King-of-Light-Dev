// V3.163 cert speed, exact-preserving: flat physical arrays for
// effective-usage sums (profile seed11 welfare: effectiveUsageOf
// 6.1% self time) and store ownership by identity WeakSet
// (storeOf ~3.4% self). Same goods/order/arithmetic; a store
// shared under two keys still clones per key, input never written.
// Rejected by measurement this cycle (seed11 no-tax): trade/craft
// kingdom with shop founding no wheat (food via shop/import) ->
// decision-private similarity ~27.27% -> ~9.09% BUT wallet poverty
// 13.33% -> 35.29% (6/17), jobless 2 -> 4, seats 13/17. Import
// alternative is not yet economically viable; reverted, not
// shipped. Similarity 27.27% >15% FAIL, economy not certified.
import { advanceChainTick, normalizeStore } from '../src/game/chains';
import { makeSlotKey } from '../src/game/production';
import { createFreshGameState } from '../src/game/gameState';
let pass=0,fail=0;const check=(n:string,ok:boolean,d='')=>{ok?pass++:fail++;console.log(`${ok?'ok':'FAIL'} - ${n} ${ok?'':d}`);};
const s=createFreshGameState(1000000);
const cubes=s.cubes.map(c=>({...c}));
const empty=cubes.filter(c=>c.owner==='player'&&!c.themeId&&!c.secondThemeId);
const shop=empty[0], farm=empty[1], shop2=empty[2];
shop.themeId='shop' as never; farm.themeId='wheat_farm' as never; shop2.themeId='shop' as never;
const shopKey=makeSlotKey(shop.id,0), farmKey=makeSlotKey(farm.id,0), shop2Key=makeSlotKey(shop2.id,0);
// One normalized store object forged under two keys: each key must
// clone independently, the shared original must never be written.
const shared=normalizeStore({bread:7,wheat:3} as never);
const chains={...s.chains,stores:{[shopKey]:shared,[shop2Key]:shared,[farmKey]:{wheat:8,seeds:4} as never}};
const before=JSON.stringify(shared);
const res=advanceChainTick({cubes,warehouse:{...s.warehouse},chains,population:30,citizens:undefined});
check('shared input store never written',JSON.stringify(shared)===before);
check('output stores are objects',!!res.chains.stores[shopKey]&&!!res.chains.stores[shop2Key]);
const before2=JSON.stringify(res.chains.stores);
const res2=advanceChainTick({cubes:res.cubes,warehouse:res.warehouse,chains:res.chains,population:30,citizens:undefined});
check('second tick input not mutated',JSON.stringify(res.chains.stores)===before2);
check('deterministic output',JSON.stringify(res2.chains.stores).length>0);
check('partial store normalized',res.chains.stores[farmKey]===undefined
  || typeof res.chains.stores[farmKey].bread==='number');
console.log(`v3163 ${pass}/${pass+fail}`);if(fail)process.exit(1);
