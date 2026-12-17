// V3.592: population-dashboard homeless advice says build new
// houses, but its fix route visited an existing (full) house —
// the same false cure V3.277 removed from the satisfaction
// housing reason. Homeless fix must open building a house.
import { populationDashboard } from '../src/game/hudDetails';
import { GAME_VERSION } from '../src/game/updateGuard';

let fails = 0;
const ok = (n: string, c: boolean, d = '') => { if (!c) { fails++; console.log('FAIL', n, d); } };
ok('version >=V3.592', parseFloat(GAME_VERSION.slice(1)) >= 3.592, GAME_VERSION);

const citizen = (over: Record<string, unknown>) => ({
  id: 1, name: 'مواطن', birthMonth: 70, jobCubeId: null, jobSlot: null,
  jobThemeId: null, employerId: null, homeCubeId: null, householdId: 1,
  spouseId: null, illness: null, ...over,
});
const homelessStat = (cubes: unknown[], citizens: unknown[] = [citizen({})]) =>
  populationDashboard({
    totalMonths: 100, cubes, eternalRecord: [], citizens,
  } as never).stats.find((s) => s.id === 'homeless')!;

const existing = homelessStat([
  { id: 9, owner: 'player', themeId: 'house', secondThemeId: null, degraded: false },
]);
ok('existing house: fix builds a new house, not a visit',
  existing.fix?.kind === 'build' &&
  (existing.fix as { themeId?: string }).themeId === 'house',
  JSON.stringify(existing.fix));

const secondSlot = homelessStat([
  { id: 10, owner: 'player', themeId: 'shop', secondThemeId: 'house', degraded: true },
]);
ok('second-slot house: fix still builds a new house',
  secondSlot.fix?.kind === 'build' &&
  (secondSlot.fix as { themeId?: string }).themeId === 'house',
  JSON.stringify(secondSlot.fix));

const none = homelessStat([]);
ok('no house: fix builds a house',
  none.fix?.kind === 'build' &&
  (none.fix as { themeId?: string }).themeId === 'house',
  JSON.stringify(none.fix));

const housed = homelessStat(
  [{ id: 9, owner: 'player', themeId: 'house', secondThemeId: null, degraded: false }],
  [citizen({ homeCubeId: 9 })],
);
ok('nobody homeless: no fix offered', housed.value === 0 && housed.fix === undefined,
  JSON.stringify(housed));

console.log(fails ? `${fails} FAIL` : 'v3592 ok');
process.exit(fails ? 1 : 0);
