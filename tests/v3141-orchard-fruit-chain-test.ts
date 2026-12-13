// V3.141 orchard fruit chain — first smallest complete specialization
// chain (احمد 2026-12-13: many new chains, kingdoms specialize, costly
// alternatives, no hostage). Orchard: 1 water -> 3 fruit / 150s,
// sustenance path, requestable via chain recipe, fruit already traded
// on bourse, stocked by broker shops, bought by citizens, 300g/550ml.
// Pool-expansion to all THEME_PATH themes was measured worse and
// rejected (pasture died, welfare employment 100->80%).
import { CHAIN_RECIPES, chainCycleLossMaking } from '../src/game/chains';
import { getRequestableBusinessThemes, THEME_PATH } from '../src/game/businessSignals';
import { BASE_BUY_PRICES, TRADED_RESOURCES, THEMES } from '../src/game/constants';
let pass = 0, fail = 0;
const check = (n: string, ok: boolean, d = '') => { ok ? pass++ : fail++; console.log(`${ok ? 'ok' : 'FAIL'} - ${n} ${ok ? '' : d}`); };
const r = CHAIN_RECIPES.orchard;
check('orchard recipe exists', !!r);
check('orchard water -> 3 fruit', r?.usesWarehouseWater === 1 && r?.outputResource === 'fruit' && r?.outputAmount === 3);
check('orchard theme cycle 150s cost 55', THEMES.orchard.cycleSeconds === 150 && THEMES.orchard.cost === 55);
check('orchard sustenance path', THEME_PATH.orchard === 'sustenance');
check('orchard requestable', getRequestableBusinessThemes().includes('orchard'));
check('fruit traded on bourse', TRADED_RESOURCES.includes('fruit'));
check('fruit anchor 14 silver in 1-20 start range', BASE_BUY_PRICES.fruit === 14);
check('orchard cycle not loss-making at anchors', !chainCycleLossMaking('orchard', BASE_BUY_PRICES));
// V3.142: apiary chooses fruit (dependence by choice); no other
// recipe requires fruit, alternative foods exist, never hostage.
check('only apiary requires fruit input',
  Object.entries(CHAIN_RECIPES).every(([t, x]) => t === 'apiary' || (x?.inputResource !== 'fruit' && x?.altInputResource !== 'fruit')));
// Rejected pool expansion stays rejected until survival economics.
for (const t of ['pasture', 'clothing_shop'] as const) {
  check(`${t} not yet requestable (measured rejection)`, !getRequestableBusinessThemes().includes(t));
}
console.log(`v3141 ${pass}/${pass + fail}`);
if (fail) process.exit(1);
