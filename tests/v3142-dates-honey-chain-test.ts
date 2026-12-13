// V3.142 dates+honey (احمد 10 long chains, batch B): palm grove
// 1 water -> 3 dates/180s; apiary 1 fruit -> 2 honey/180s (depends on
// orchard/shop fruit = chosen dependence, substitutes exist, no
// recipe requires dates/honey = never hostage). Both shelf foods in
// broker shops, bourse-traded, weighted, requestable private themes.
import { CHAIN_RECIPES, CHAIN_THEME_IDS, chainCycleLossMaking } from '../src/game/chains';
import { getRequestableBusinessThemes, THEME_PATH } from '../src/game/businessSignals';
import { BASE_BUY_PRICES, TRADED_RESOURCES, THEMES, FOOD_RESOURCES } from '../src/game/constants';
import { GOOD_PHYSICAL } from '../src/game/storageDistribution';
import { SHELF_FOOD_KEYS } from '../src/game/foodChannel';
let pass = 0, fail = 0;
const check = (n: string, ok: boolean, d = '') => { ok ? pass++ : fail++; console.log(`${ok ? 'ok' : 'FAIL'} - ${n} ${ok ? '' : d}`); };
check('palm water -> 3 dates', CHAIN_RECIPES.palm_grove?.usesWarehouseWater === 1 && CHAIN_RECIPES.palm_grove?.outputResource === 'dates' && CHAIN_RECIPES.palm_grove?.outputAmount === 3);
check('apiary fruit -> 2 honey', CHAIN_RECIPES.apiary?.inputResource === 'fruit' && CHAIN_RECIPES.apiary?.inputAmount === 1 && CHAIN_RECIPES.apiary?.outputResource === 'honey' && CHAIN_RECIPES.apiary?.outputAmount === 2);
check('cycles 180s', THEMES.palm_grove.cycleSeconds === 180 && THEMES.apiary.cycleSeconds === 180);
check('sustenance path + requestable', THEME_PATH.palm_grove === 'sustenance' && THEME_PATH.apiary === 'sustenance' && getRequestableBusinessThemes().includes('palm_grove') && getRequestableBusinessThemes().includes('apiary'));
check('stores persist (chain themes)', CHAIN_THEME_IDS.includes('orchard') && CHAIN_THEME_IDS.includes('palm_grove') && CHAIN_THEME_IDS.includes('apiary'));
check('traded + food + shelf', TRADED_RESOURCES.includes('dates') && TRADED_RESOURCES.includes('honey') && FOOD_RESOURCES.includes('dates') && FOOD_RESOURCES.includes('honey') && SHELF_FOOD_KEYS.includes('dates') && SHELF_FOOD_KEYS.includes('honey'));
check('anchors in 1-20 start', BASE_BUY_PRICES.dates === 16 && BASE_BUY_PRICES.honey === 20);
check('weight/volume bind shop', GOOD_PHYSICAL.dates.weightGrams === 250 && GOOD_PHYSICAL.honey.weightGrams === 500 && GOOD_PHYSICAL.honey.volumeMl === 350);
check('cycles not loss-making at anchors', !chainCycleLossMaking('palm_grove', BASE_BUY_PRICES) && !chainCycleLossMaking('apiary', BASE_BUY_PRICES));
check('no recipe requires dates/honey (never hostage)', Object.values(CHAIN_RECIPES).every((x) => x?.inputResource !== 'dates' && x?.inputResource !== 'honey' && x?.altInputResource !== 'dates' && x?.altInputResource !== 'honey'));
console.log(`v3142 ${pass}/${pass + fail}`);
if (fail) process.exit(1);
