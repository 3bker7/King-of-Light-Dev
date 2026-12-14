// AUD-06 anchor (2026-12-14 audit): the honest fresh-kingdom truth.
//
// Owner law: there is NO fake satisfaction floor. A fresh kingdom has
// warehouse stock but no real food/water source yet, so satisfaction
// is 1/100 — not the legacy 85 that ~45 older tests still assert
// (those failures are reported honestly by `npm run test:legacy`;
// they must be updated to this law, never satisfied by restoring 85).
//
// What must stay true so the start is playable, not a wall:
//   1. fresh satisfaction is exactly 1 with food/water needs at 0,
//      even though the warehouse holds starting crops/water;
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

check('anchor: fresh satisfaction is exactly 1 (no fake 85 floor)',
  fresh.satisfaction === 1, `got ${fresh.satisfaction}`);
check('anchor: fresh food need is 0 without a real source',
  fresh.needs.food === 0, `got ${fresh.needs.food}`);
check('anchor: fresh water need is 0 without a real source',
  fresh.needs.water === 0, `got ${fresh.needs.water}`);
check('anchor: starting warehouse stock exists but does not fake satisfaction',
  fresh.warehouse.crops > 0 && fresh.warehouse.water > 0 && fresh.satisfaction === 1,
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
