// V3.146 rubber+gears closes 10: grove water->rubber shoe soles;
// steel+copper->gears mechanized carpentry. Alternatives remain.
import { CHAIN_RECIPES, CHAIN_THEME_IDS, chainCycleLossMaking } from '../src/game/chains';
import { getRequestableBusinessThemes, THEME_PATH, RESOURCE_SPECIALIZATION_PROFILES } from '../src/game/businessSignals';
import { BASE_BUY_PRICES, TRADED_RESOURCES, THEMES } from '../src/game/constants';
import { GOOD_PHYSICAL } from '../src/game/storageDistribution';
let pass=0,fail=0; const check=(n:string,ok:boolean,d='')=>{ok?pass++:fail++;console.log(`${ok?'ok':'FAIL'} - ${n} ${ok?'':d}`);};
check('grove 2 water -> 2 rubber', CHAIN_RECIPES.rubber_grove?.usesWarehouseWater===2 && CHAIN_RECIPES.rubber_grove?.outputResource==='rubber' && CHAIN_RECIPES.rubber_grove?.outputAmount===2);
check('rubber slow limited cycle', THEMES.rubber_grove.cycleSeconds===240 && THEMES.rubber_grove.workers===2);
check('gears steel+copper -> 3', CHAIN_RECIPES.gear_workshop?.warehouseInputs?.[0]?.resource==='steel' && CHAIN_RECIPES.gear_workshop?.warehouseInputs?.[1]?.resource==='copper' && CHAIN_RECIPES.gear_workshop?.outputAmount===3);
check('shoe rubber alt leather remains', CHAIN_RECIPES.shoe_workshop?.inputResource==='leather' && CHAIN_RECIPES.shoe_workshop?.altInputResource==='rubber');
check('carpenter gears 3 tools wood remains', CHAIN_RECIPES.carpenter?.warehouseInputs?.[0]?.resource==='wood' && CHAIN_RECIPES.carpenter?.altWarehouseInputs?.[0]?.resource==='gears' && CHAIN_RECIPES.carpenter?.altOutputAmount===3);
check('craft requestable', THEME_PATH.rubber_grove==='craft' && THEME_PATH.gear_workshop==='craft' && getRequestableBusinessThemes().includes('rubber_grove') && getRequestableBusinessThemes().includes('gear_workshop'));
check('stores persist', CHAIN_THEME_IDS.includes('rubber_grove') && CHAIN_THEME_IDS.includes('gear_workshop'));
check('traded anchors', TRADED_RESOURCES.includes('rubber') && TRADED_RESOURCES.includes('gears') && BASE_BUY_PRICES.rubber===16 && BASE_BUY_PRICES.gears===20);
check('physical binds', GOOD_PHYSICAL.rubber.volumeMl===1500 && GOOD_PHYSICAL.gears.weightGrams===1500);
check('cycles not loss', !chainCycleLossMaking('gear_workshop',BASE_BUY_PRICES) && !chainCycleLossMaking('shoe_workshop',BASE_BUY_PRICES) && !chainCycleLossMaking('carpenter',BASE_BUY_PRICES));
check('difficulty future machines', RESOURCE_SPECIALIZATION_PROFILES.length===8 && RESOURCE_SPECIALIZATION_PROFILES.find(x=>x.resource==='gears')?.difficulty===5 && RESOURCE_SPECIALIZATION_PROFILES.find(x=>x.resource==='rubber')?.difficulty===4);
console.log(`v3146 ${pass}/${pass+fail}`); if(fail)process.exit(1);
