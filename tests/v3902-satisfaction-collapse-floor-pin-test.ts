// V3.902 — claim check: "satisfaction can drop to 1 at basic-needs
// collapse" vs no-floor law. Execution: kingdom satisfaction falls
// to 0 when food/water/housing/entertainment are all zero (the
// weakest-basic cap is Math.max(1, weakest) but hungerCapped is 0
// and min() wins) — no artificial floor holds it up. Personal
// score floor of 1 is the documented V3.192 shape. Pin, no change.
import { createFreshGameState } from '../src/game/gameState';
import { computeNeedsAndSatisfaction } from '../src/game/people';
import { GAME_VERSION } from '../src/game/updateGuard';

let pass = 0, fail = 0;
const check = (n: string, c: boolean, d = '') => {
  c ? pass++ : fail++;
  console.log(`${c ? 'PASS' : 'FAIL'}  ${n} ${c ? '' : d}`);
};

const s = createFreshGameState(42);
const bare = s.cubes.map((c) => ({
  ...c, themeId: null, secondThemeId: null, owner: 'neutral' as const,
}));
const collapsed = computeNeedsAndSatisfaction(bare, {} as never, 10, true, 0, [], 0);
check('all basics zero', collapsed.needs.food === 0 &&
  collapsed.needs.water === 0 && collapsed.needs.housing === 0);
check('kingdom satisfaction falls to 0, no floor',
  collapsed.satisfaction === 0, `sat=${collapsed.satisfaction}`);

const healthy = computeNeedsAndSatisfaction(
  s.cubes, s.warehouse, s.population, false, 0, s.citizens, s.totalMonths
);
check('control healthy kingdom well above collapse',
  healthy.satisfaction > 50, `sat=${healthy.satisfaction}`);
check('version at least V3.902', Number(GAME_VERSION.replace('V3.', '')) >= 902, GAME_VERSION);

console.log(fail ? `${fail} FAIL (${pass} pass)` : `v3902 ok ${pass}/${pass}`);
process.exit(fail ? 1 : 0);
