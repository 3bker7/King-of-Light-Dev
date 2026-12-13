// V3.154 cert speed: one-pass slot indexes, tick-static broker
// competitor count, effective usage without a temporary stock
// object, facilities reuse for storage-link resolution.
// Exact-preserving: seed11 welfare 12-month fingerprint 62391a86
// and no-tax 9a5f2c5e identical before/after; bundled cell
// 62.8s -> 58.0s. Poverty/employment/similarity unchanged:
// welfare poor 33.33% employed 80.95%, decision-private
// similarity 28.57% >15% FAIL, economy not certified.
import { advanceChainTick } from '../src/game/chains';
import { makeSlotKey } from '../src/game/production';
import { createFreshGameState } from '../src/game/gameState';
let pass=0,fail=0;const check=(n:string,ok:boolean,d='')=>{ok?pass++:fail++;console.log(`${ok?'ok':'FAIL'} - ${n} ${ok?'':d}`);};
const run=()=>{
  const s=createFreshGameState(1000000);
  const cubes=s.cubes.map(c=>({...c}));
  const empty=cubes.filter(c=>c.owner==='player'&&!c.themeId&&!c.secondThemeId);
  const shop=empty[0], wh=empty[1], farm=empty[2];
  shop.themeId='shop' as never; wh.themeId='warehouse_bldg' as never; farm.themeId='wheat_farm' as never;
  const shopKey=makeSlotKey(shop.id,0), whKey=makeSlotKey(wh.id,0), farmKey=makeSlotKey(farm.id,0);
  const chains={...s.chains,stores:{[shopKey]:{bread:20,wheat:2} as never,[whKey]:{bread:4} as never,[farmKey]:{wheat:8,seeds:4} as never},storageLinks:{[whKey]:[shopKey]}};
  const before=JSON.stringify(chains.stores);
  const res=advanceChainTick({cubes,warehouse:{...s.warehouse},chains,population:30,citizens:undefined});
  return {res,before,chains,shopKey,whKey};
};
const a=run(), b=run();
check('deterministic tick',JSON.stringify(a.res.chains.stores)===JSON.stringify(b.res.chains.stores)
  &&JSON.stringify(a.res.chains.jobs)===JSON.stringify(b.res.chains.jobs));
check('input stores not mutated',JSON.stringify(a.chains.stores)===a.before);
check('storage link preserved via reused facilities',
  JSON.stringify(a.res.chains.storageLinks?.[a.whKey])===JSON.stringify([a.shopKey]));
check('jobs are real legs with carriers or none in harness',
  a.res.chains.jobs.every(j=>j.amount>0&&j.fromKey&&j.toKey));
console.log(`v3154 ${pass}/${pass+fail}`);if(fail)process.exit(1);
