// AUD-06 anchor (2026-12-14 audit): the honest fresh-kingdom truth.
//
// Owner law: there is NO fake satisfaction floor. AUD-21
// (2026-12-15) proved a fresh kingdom with warehouse stock but no
// real food/water source sat at satisfaction 1 and lost citizens
// to emigration on day one, so founding farm/food-shop/well/houses
// now stand at genesis and satisfaction follows those real basics
// — never a restored fake 85.
//
// What must stay true so the start is playable, not a wall:
//   1. fresh food/water needs are real (> 0) because real founding
//      sources stand, and satisfaction follows them;
//   2. the whole first food path is buildable at level 1:
//      farm / wheat_farm / sea / well / mill / bakery / shop;
//   3. the first objectives point at a food source before any
//      satisfaction target.
import { createFreshGameState } from '../src/game/gameState';
import { THEMES } from '../src/game/constants';

let pass = 0;
let fail = 0;
function check(name: string, ok: boolean, detail = '') {
  if (ok) { pass++; console.log(`ok - ${name}`); }
  else { fail++; console.log(`FAIL - ${name} ${detail}`); }
}

const NOW = 1_767_225_600_000;
const fresh = createFreshGameState(NOW);

check('anchor: fresh satisfaction follows real founding basics (no fake floor)',
  fresh.satisfaction >= 60 && fresh.needs.food > 0 && fresh.needs.water > 0,
  `sat=${fresh.satisfaction} food=${fresh.needs.food} water=${fresh.needs.water}`);
check('anchor: founding farm, food shop and well stand at genesis',
  ['farm', 'shop', 'well'].every((t) =>
    fresh.cubes.some((c) => c.owner === 'player' && (c.themeId === t || c.secondThemeId === t))));
check('anchor: starting warehouse stock is usable through real sources',
  fresh.warehouse.crops > 0 && fresh.warehouse.water > 0 && fresh.needs.food > 0,
  `crops=${fresh.warehouse.crops} water=${fresh.warehouse.water} sat=${fresh.satisfaction}`);
check('anchor: fresh population is 10', fresh.population === 10, `got ${fresh.population}`);

for (const id of ['farm', 'wheat_farm', 'sea', 'well', 'mill', 'bakery', 'shop'] as const) {
  check(`level-1 food path: ${id} unlocks at level 1`,
    THEMES[id].unlockLevel === 1, `unlockLevel=${THEMES[id].unlockLevel}`);
}

const ids = fresh.objectives.map((o) => o.id);
const firstFood = Math.min(
  ...['build_farm', 'build_sea'].map((id) => ids.indexOf(id)).filter((i) => i >= 0),
);
const satTarget = ids.indexOf('reach_60_satisfaction');
check('first objectives point at a food source before the satisfaction target',
  firstFood >= 0 && satTarget > firstFood,
  `objectives=${ids.join(',')}`);

console.log(`\n${pass}/${pass + fail} passed`);
if (fail > 0) process.exit(1);
