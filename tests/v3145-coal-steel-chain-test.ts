// V3.145 coal+steel: rocky coal mine -> steel furnace iron+coal
// -> steel carried to broker shop; blacksmith prefers steel
// (3 tools) over iron (2); wood/iron tools substitute.
import { CHAIN_RECIPES, CHAIN_THEME_IDS, chainCycleLossMaking } from '../src/game/chains';
import { getRequestableBusinessThemes, THEME_PATH, RESOURCE_SPECIALIZATION_PROFILES } from '../src/game/businessSignals';
import { BASE_BUY_PRICES, TRADED_RESOURCES, THEMES } from '../src/game/constants';
import { GOOD_PHYSICAL } from '../src/game/storageDistribution';
let pass=0,fail=0; const check=(n:string,ok:boolean,d='')=>{ok?pass++:fail++;console.log(`${ok?'ok':'FAIL'} - ${n} ${ok?'':d}`);};
check('coal mine yields 2 coal', CHAIN_RECIPES.coal_mine?.outputResource==='coal' && CHAIN_RECIPES.coal_mine?.outputAmount===2);
check('coal rockyOnly limited', THEMES.coal_mine.rockyOnly===true && THEMES.coal_mine.cycleSeconds===180);
check('steel furnace iron+coal -> 2 steel', CHAIN_RECIPES.steel_furnace?.warehouseInputs?.[0]?.resource==='iron' && CHAIN_RECIPES.steel_furnace?.warehouseInputs?.[1]?.resource==='coal' && CHAIN_RECIPES.steel_furnace?.outputAmount===2);
check('blacksmith steel alt 3 tools', CHAIN_RECIPES.blacksmith?.altWarehouseInputs?.[0]?.resource==='steel' && CHAIN_RECIPES.blacksmith?.altOutputAmount===3 && CHAIN_RECIPES.blacksmith?.outputAmount===2);
check('steel cycle 240 difficulty time', THEMES.steel_furnace.cycleSeconds===240);
check('craft paths + requestable', THEME_PATH.coal_mine==='craft' && THEME_PATH.steel_furnace==='craft' && getRequestableBusinessThemes().includes('coal_mine') && getRequestableBusinessThemes().includes('steel_furnace'));
check('stores persist', CHAIN_THEME_IDS.includes('coal_mine') && CHAIN_THEME_IDS.includes('steel_furnace'));
check('traded anchors 1-20', TRADED_RESOURCES.includes('coal') && TRADED_RESOURCES.includes('steel') && BASE_BUY_PRICES.coal===12 && BASE_BUY_PRICES.steel===20);
check('weight binds shop', GOOD_PHYSICAL.coal.weightGrams===1500 && GOOD_PHYSICAL.steel.weightGrams===2000);
check('cycles not loss-making', !chainCycleLossMaking('steel_furnace',BASE_BUY_PRICES) && !chainCycleLossMaking('blacksmith',BASE_BUY_PRICES));
check('difficulty limits future needs', RESOURCE_SPECIALIZATION_PROFILES.filter(x=>x.resource==='coal'||x.resource==='steel').length===2 && RESOURCE_SPECIALIZATION_PROFILES.find(x=>x.resource==='steel')?.difficulty===5);
console.log(`v3145 ${pass}/${pass+fail}`); if(fail)process.exit(1);
