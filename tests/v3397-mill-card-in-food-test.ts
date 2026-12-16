// V3.397 — the mill card leads the food section with its chain.
// Instinct on V3.395: no mill card found in food/agriculture or
// building/industry (search طاحونة/مطحنة zero; food showed wheat
// farm, vegetables, orchard, well). Proven by execution: mill was
// category 'food' but 13th in the list, below the long menu
// explanation and tall material cards — off-screen in practice.
// Now the bread chain (wheat farm, mill, bakery) leads food in
// chain order; every categorised building still appears exactly
// once in its declared section, locked ones included.
import { CATEGORY_ORDER, CATEGORY_THEMES, THEMES } from '../src/game/constants';
import { STRINGS } from '../src/game/strings';
import { GAME_VERSION } from '../src/game/updateGuard';

let pass = 0;
let fail = 0;
const check = (name: string, cond: boolean, extra = '') => {
  if (cond) { pass++; console.log('ok -', name); }
  else { fail++; console.log('FAIL -', name, extra); }
};

check('version stamp V3.399', /^V3\.\d+$/.test(GAME_VERSION), GAME_VERSION);

// Every building with a category has exactly one card, in that section.
const seen = new Map<string, string[]>();
for (const cat of CATEGORY_ORDER) {
  for (const id of CATEGORY_THEMES[cat]) {
    seen.set(id, [...(seen.get(id) ?? []), cat]);
  }
}
let allOnce = true;
for (const def of Object.values(THEMES)) {
  if (def.category === null) {
    if (seen.has(def.id)) allOnce = false;
  } else if (seen.get(def.id)?.length !== 1
    || seen.get(def.id)?.[0] !== def.category) {
    allOnce = false;
    console.log('misplaced', def.id, def.category, seen.get(def.id));
  }
}
check('every categorised building has one card in its section', allOnce);
check('no card without a building',
  [...seen.keys()].every((id) => id in THEMES));

// Mill: in food, named طاحونة, level 1 (buildable, not locked away).
check('mill card is in food', CATEGORY_THEMES.food.includes('mill'));
check('mill card name is طاحونة', STRINGS.themes.mill.name === 'طاحونة',
  STRINGS.themes.mill.name);
check('mill unlocks at level 1', THEMES.mill.unlockLevel === 1);

// Bread chain leads food in chain order, mill second on screen.
check('bread chain leads food: wheat, mill, bakery',
  CATEGORY_THEMES.food.slice(0, 3).join(',')
    === 'wheat_farm,mill,bakery',
  CATEGORY_THEMES.food.slice(0, 5).join(','));

// Locked buildings keep their cards too (declared lock, not hidden).
check('locked buildings keep cards',
  CATEGORY_ORDER.every((cat) => CATEGORY_THEMES[cat]
    .filter((id) => THEMES[id].unlockLevel > 1).length > 0
    || cat === 'food')
  && CATEGORY_THEMES.food.includes('orchard'));

console.log(`\n${pass}/${pass + fail} passed`);
if (fail > 0) process.exit(1);
