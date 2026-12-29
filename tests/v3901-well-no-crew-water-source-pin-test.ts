// V3.901 — claim check, disproven by execution: "hasRealWaterSource
// counts a well with no working crew while production is stopped".
// The well theme needs ZERO workers by design (THEMES.well.workers
// === 0) and computeStaffing marks zero-worker slots staffed, so a
// standing non-degraded well really produces and really is the
// water source. A degraded well is neither. Pin, no wrong change.
import { createFreshGameState } from '../src/game/gameState';
import { hasRealWaterSource } from '../src/game/people';
import { computeStaffing } from '../src/game/production';
import { THEMES } from '../src/game/constants';
import { GAME_VERSION } from '../src/game/updateGuard';

let pass = 0, fail = 0;
const check = (n: string, c: boolean, d = '') => {
  c ? pass++ : fail++;
  console.log(`${c ? 'PASS' : 'FAIL'}  ${n} ${c ? '' : d}`);
};

check('well needs zero workers by design', THEMES.well.workers === 0);

const s = createFreshGameState(42);
const empty = s.cubes.find(
  (c) => c.owner === 'player' && (c.themeId === 'well' || c.secondThemeId === 'well')
)!;
const withWell = s.cubes;
check('standing well is a real water source', hasRealWaterSource(withWell));
const staffing = computeStaffing(withWell, s.citizens, s.population, s.totalMonths);
check('zero-worker well slot counts staffed (produces)',
  [...staffing.staffedSlots].some((k) => String(k).startsWith(`${empty.id}:`)),
  [...staffing.staffedSlots].join(','));

const degraded = withWell.map((c) =>
  c.id === empty.id ? { ...c, degraded: true } : c
);
check('degraded well is not a water source', !hasRealWaterSource(degraded));
check('version bumped', Number(GAME_VERSION.replace('V3.', '')) >= 901, GAME_VERSION);

console.log(fail ? `${fail} FAIL (${pass} pass)` : `v3901 ok ${pass}/${pass}`);
process.exit(fail ? 1 : 0);
