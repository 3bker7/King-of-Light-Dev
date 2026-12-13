// V3.144 brick+glass: kiln stone+water->brick, furnace stone+wood
// fuel->glass, carried to broker shop/warehouse, house materials
// citizens live in; import substitute = chosen dependence.
import { CHAIN_RECIPES, CHAIN_THEME_IDS, chainCycleLossMaking } from '../src/game/chains';
import { getRequestableBusinessThemes, THEME_PATH, RESOURCE_SPECIALIZATION_PROFILES } from '../src/game/businessSignals';
import { BASE_BUY_PRICES, TRADED_RESOURCES, THEMES } from '../src/game/constants';
import { GOOD_PHYSICAL } from '../src/game/storageDistribution';
let pass=0,fail=0; const check=(n:string,ok:boolean,d='')=>{ok?pass++:fail++;console.log(`${ok?'ok':'FAIL'} - ${n} ${ok?'':d}`);};
check('brick kiln 2 stone + water -> 3 brick', CHAIN_RECIPES.brick_kiln?.warehouseInputs?.[0]?.resource==='stone' && CHAIN_RECIPES.brick_kiln?.warehouseInputs?.[0]?.amount===2 && CHAIN_RECIPES.brick_kiln?.usesWarehouseWater===1 && CHAIN_RECIPES.brick_kiln?.outputAmount===3);
check('glass furnace stone + 2 wood -> 2 glass', CHAIN_RECIPES.glass_furnace?.warehouseInputs?.length===2 && CHAIN_RECIPES.glass_furnace?.warehouseInputs?.[1]?.resource==='wood' && CHAIN_RECIPES.glass_furnace?.outputAmount===2);
check('house uses brick+glass', THEMES.house.materialCosts?.brick===1 && THEMES.house.materialCosts?.glass===1);
check('cycles/difficulty time', THEMES.brick_kiln.cycleSeconds===180 && THEMES.glass_furnace.cycleSeconds===210);
check('craft paths + requestable', THEME_PATH.brick_kiln==='craft' && THEME_PATH.glass_furnace==='craft' && getRequestableBusinessThemes().includes('brick_kiln') && getRequestableBusinessThemes().includes('glass_furnace'));
check('stores persist', CHAIN_THEME_IDS.includes('brick_kiln') && CHAIN_THEME_IDS.includes('glass_furnace'));
check('traded anchors 1-20', TRADED_RESOURCES.includes('brick') && TRADED_RESOURCES.includes('glass') && BASE_BUY_PRICES.brick===14 && BASE_BUY_PRICES.glass===20);
check('weight binds shop', GOOD_PHYSICAL.brick.weightGrams===2500 && GOOD_PHYSICAL.glass.weightGrams===800);
check('cycles not loss-making', !chainCycleLossMaking('brick_kiln',BASE_BUY_PRICES) && !chainCycleLossMaking('glass_furnace',BASE_BUY_PRICES));
check('difficulty limits future housing needs', RESOURCE_SPECIALIZATION_PROFILES.filter(x=>x.resource==='brick'||x.resource==='glass').length===2 && RESOURCE_SPECIALIZATION_PROFILES.find(x=>x.resource==='glass')?.difficulty===5);
console.log(`v3144 ${pass}/${pass+fail}`); if(fail)process.exit(1);
