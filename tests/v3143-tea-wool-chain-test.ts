// V3.143 tea+wool (احمد 10 long chains, batch C): tea farm
// 2 water -> 3 tea/180s, cafe brews tea OR crops -> drink citizens
// buy; sheep pasture 1 crops -> 3 wool/180s, weaver third fiber
// (cotton/flax/wool) -> cloth -> clothes citizens wear. Substitutes
// always exist = chosen dependence, never hostage.
import { CHAIN_RECIPES, CHAIN_THEME_IDS, chainCycleLossMaking, pickCafeInputKind, pickWeaverFiberKind, normalizeStore } from '../src/game/chains';
import { getRequestableBusinessThemes, THEME_PATH, RESOURCE_SPECIALIZATION_PROFILES } from '../src/game/businessSignals';
import { BASE_BUY_PRICES, TRADED_RESOURCES, THEMES } from '../src/game/constants';
import { GOOD_PHYSICAL } from '../src/game/storageDistribution';
let pass = 0, fail = 0;
const check = (n: string, ok: boolean, d = '') => { ok ? pass++ : fail++; console.log(`${ok ? 'ok' : 'FAIL'} - ${n} ${ok ? '' : d}`); };
check('tea farm 2 water -> 3 tea', CHAIN_RECIPES.tea_farm?.usesWarehouseWater === 2 && CHAIN_RECIPES.tea_farm?.outputResource === 'tea' && CHAIN_RECIPES.tea_farm?.outputAmount === 3);
check('sheep pasture crops -> 3 wool', CHAIN_RECIPES.sheep_pasture?.inputResource === 'crops' && CHAIN_RECIPES.sheep_pasture?.outputResource === 'wool' && CHAIN_RECIPES.sheep_pasture?.outputAmount === 3);
check('cafe tea alternative', CHAIN_RECIPES.cafe?.altInputResource === 'tea' && CHAIN_RECIPES.cafe?.outputResource === 'drink');
check('weaver wool third fiber', CHAIN_RECIPES.weaver?.alt2InputResource === 'wool' && CHAIN_RECIPES.weaver?.alt2InputAmount === 2);
check('cycles 180s', THEMES.tea_farm.cycleSeconds === 180 && THEMES.sheep_pasture.cycleSeconds === 180);
check('paths + requestable', THEME_PATH.tea_farm === 'sustenance' && THEME_PATH.sheep_pasture === 'craft' && getRequestableBusinessThemes().includes('tea_farm') && getRequestableBusinessThemes().includes('sheep_pasture'));
check('stores persist', CHAIN_THEME_IDS.includes('tea_farm') && CHAIN_THEME_IDS.includes('sheep_pasture'));
check('traded + anchors 1-20', TRADED_RESOURCES.includes('tea') && TRADED_RESOURCES.includes('wool') && BASE_BUY_PRICES.tea === 14 && BASE_BUY_PRICES.wool === 10);
check('weight/volume bind', GOOD_PHYSICAL.tea.weightGrams === 200 && GOOD_PHYSICAL.wool.weightGrams === 400 && GOOD_PHYSICAL.wool.volumeMl === 1800);
check('cycles not loss-making', !chainCycleLossMaking('tea_farm', BASE_BUY_PRICES) && !chainCycleLossMaking('sheep_pasture', BASE_BUY_PRICES) && !chainCycleLossMaking('cafe', BASE_BUY_PRICES) && !chainCycleLossMaking('weaver', BASE_BUY_PRICES));
const s1 = normalizeStore({ tea: 2 }); check('cafe picks tea when only tea', pickCafeInputKind(s1) === 'tea');
const s2 = normalizeStore({ wool: 4 }); check('weaver picks wool when only wool', pickWeaverFiberKind(s2, 2, 2, BASE_BUY_PRICES, 2) === 'wool');
check('substitutes exist (never hostage)', CHAIN_RECIPES.cafe?.inputResource === 'crops' && CHAIN_RECIPES.weaver?.inputResource === 'cotton' && CHAIN_RECIPES.weaver?.altInputResource === 'flax');
check('difficulty/limits/future-need profiles', RESOURCE_SPECIALIZATION_PROFILES.length>=2 && RESOURCE_SPECIALIZATION_PROFILES.slice(0,2).every(x=>x.difficulty===3 && x.conditionsAr.length>5 && x.futureNeedAr.length>5 && x.substituteAr.length>5));
console.log(`v3143 ${pass}/${pass + fail}`);
if (fail) process.exit(1);
