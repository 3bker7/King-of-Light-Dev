// AUD-21 (2026-12-15): founding viability — a new kingdom must
// survive its first day with NO player intervention.
//
// Defect proven by real run before the fix (classic + seeded
// multi-household kingdoms, TICK to day 2): satisfaction 1,
// food/water needs 0 (warehouse crops/water with no real source —
// the genesis "shop" was diamond_shop, and no well stood), seeded
// households 3+ homeless despite spare aggregate capacity, zero
// employed at genesis, daily job matching ran AFTER the
// day-rollover emigration decision, and 1-2 citizens emigrated on
// day one in every seed probed.
//
// Fix pinned here: founding farm + food shop + well + second
// houses stand at genesis, every founding citizen has a real home,
// founders are seated in real jobs at genesis, matching runs
// before the rollover population decision, and day 2 arrives with
// zero deaths and zero emigration. No fake satisfaction floor:
// satisfaction is high because food/water/housing are real.
import { createFreshGameState, gameReducer } from '../src/game/gameState';
import { hasRealFoodSource } from '../src/game/needs';
import { hasRealWaterSource } from '../src/game/people';
import { GAME_VERSION } from '../src/game/updateGuard';

let pass = 0;
let fail = 0;
function check(name: string, ok: boolean, detail = '') {
  if (ok) { pass++; console.log(`ok - ${name}`); }
  else { fail++; console.log(`FAIL - ${name} ${detail}`); }
}

function lcg(seed: number) {
  let a = seed >>> 0;
  return () => {
    a = (Math.imul(a, 1664525) + 1013904223) >>> 0;
    return a / 4294967296;
  };
}

const NOW = 1_767_225_600_000;
check('version stamped V3.241', GAME_VERSION === 'V3.241', GAME_VERSION);

for (const seed of [undefined, 1, 2, 3, 7, 11, 42, 99, 123, 777, 2026] as const) {
  const label = seed === undefined ? 'classic' : `seed ${seed}`;
  let s = seed === undefined
    ? createFreshGameState(NOW, undefined, lcg(5))
    : createFreshGameState(NOW, seed, lcg(seed));

  const themes = s.cubes
    .filter((c) => c.owner === 'player')
    .flatMap((c) => [c.themeId, c.secondThemeId])
    .filter(Boolean);
  check(`${label}: founding farm stands`, themes.includes('farm'));
  check(`${label}: founding food shop stands (not only diamond_shop)`,
    themes.includes('shop') && themes.includes('diamond_shop'));
  check(`${label}: founding well stands`, themes.includes('well'));
  check(`${label}: real food source at genesis`, hasRealFoodSource(s.cubes));
  check(`${label}: real water source at genesis`, hasRealWaterSource(s.cubes));
  check(`${label}: food need is real at genesis`, s.needs.food > 0, `food=${s.needs.food}`);
  check(`${label}: water need is real at genesis`, s.needs.water > 0, `water=${s.needs.water}`);
  check(`${label}: every founding citizen has a real home`,
    s.citizens.every((c) => c.homeCubeId !== null),
    `homeless=${s.citizens.filter((c) => c.homeCubeId === null).length}`);
  check(`${label}: founders employed in real seats at genesis`,
    s.citizens.filter((c) => c.jobCubeId !== null).length >= 5,
    `employed=${s.citizens.filter((c) => c.jobCubeId !== null).length}`);
  check(`${label}: no fake floor — satisfaction follows real basics`,
    s.satisfaction >= 60 && s.needs.food >= 60 && s.needs.water >= 60,
    `sat=${s.satisfaction}`);

  const pop0 = s.population;
  const crops0 = s.warehouse.crops;
  const water0 = s.warehouse.water;
  let ticks = 0;
  while (s.day < 2 && ticks < 4000) {
    s = gameReducer(s, { type: 'TICK' });
    ticks++;
  }
  check(`${label}: reached day 2 by TICK`, s.day === 2, `day=${s.day} ticks=${ticks}`);
  check(`${label}: zero emigration on day one`,
    s.departureRecord.length === 0 && s.population >= pop0,
    `dep=${s.departureRecord.length} pop ${pop0}->${s.population}`);
  check(`${label}: zero deaths on day one`, s.cemetery.graves.length === 0);
  check(`${label}: nobody homeless on day 2`,
    s.citizens.every((c) => c.homeCubeId !== null));
  check(`${label}: food/water actually used and renewed`,
    s.warehouse.crops !== crops0 && s.warehouse.water !== water0 && !s.hungerFlag,
    `crops ${crops0}->${s.warehouse.crops} water ${water0}->${s.warehouse.water}`);
}

console.log(`\n${pass}/${pass + fail} passed`);
if (fail > 0) process.exit(1);
