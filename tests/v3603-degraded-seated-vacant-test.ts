// V3.603: vacant seats subtracted every registered worker,
// including one seated in a degraded stopped building, so a
// standing building's real vacancy was hidden in the labor
// office; and the wage market counted "seated" from jobThemeId
// alone, so a worker in a stopped (or demolished) building
// filled a standing seat and suppressed the vacancy signal.
// Seated/vacant now read standing validated seats only;
// registered employment itself is unchanged.
import { GAME_VERSION } from '../src/game/updateGuard';
import { THEMES } from '../src/game/constants';
import { createFreshGameState } from '../src/game/gameState';
import { computeWorkerCounts } from '../src/game/workerCounts';
import { computeWageMarket } from '../src/game/wagePressure';
import type { Citizen, Cube, ThemeId } from '../src/game/types';

let fails = 0;
const ok = (n: string, c: boolean, d = '') => { if (!c) { fails++; console.log('FAIL', n, d); } };
ok('version >=V3.603', parseFloat(GAME_VERSION.slice(1)) >= 3.603, GAME_VERSION);

const state = createFreshGameState();
const TM = 12;
function citizen(id: number, patch: Partial<Citizen>): Citizen {
  return {
    ...state.citizens[0],
    id, spouseId: null, parentIds: null, birthMonth: -360,
    jobCubeId: null, jobSlot: null, jobThemeId: null, employerId: null,
    jobSinceMonth: null, cvFiled: false, cvFiledMonth: null, wealth: 500,
    ...patch,
  } as Citizen;
}
function cube(patch: Partial<Cube>): Cube {
  return {
    id: 0, row: 0, col: 0, owner: 'player', themeId: null,
    secondThemeId: null, naturalFeature: null, degraded: false,
    privateOwnerId: null, builtAt: 1, secondBuiltAt: 1,
    ...patch,
  } as Cube;
}
const theme = 'bakery' as ThemeId;
const crew = THEMES[theme].workers;

// Worker seated in stopped bakery + standing empty bakery:
// standing vacancy is the full crew, not crew-1.
{
  const stopped = cube({ id: 10, themeId: theme, degraded: true });
  const standing = cube({ id: 11, themeId: theme });
  const worker = citizen(2, { jobCubeId: 10, jobSlot: 0, jobThemeId: theme });
  const counts = computeWorkerCounts([stopped, standing], [worker], 1, TM);
  ok('registered unchanged', counts.registered === 1, String(counts.registered));
  ok('needed standing only', counts.needed === crew, String(counts.needed));
  ok('vacant standing full crew', counts.vacant === crew, String(counts.vacant));
  const market = computeWageMarket([worker], [stopped, standing], TM);
  ok('market seats standing', market[theme]?.seats === crew, JSON.stringify(market[theme]));
  ok('market seated standing only', market[theme]?.seated === 0, JSON.stringify(market[theme]));
  ok('market vacant full crew', market[theme]?.vacant === crew, JSON.stringify(market[theme]));
}

// Stale jobThemeId with no cube fills nothing.
{
  const standing = cube({ id: 11, themeId: theme });
  const ghost = citizen(3, { jobThemeId: theme });
  const market = computeWageMarket([ghost], [standing], TM);
  ok('ghost seated 0', market[theme]?.seated === 0, JSON.stringify(market[theme]));
  ok('ghost vacant full', market[theme]?.vacant === crew, JSON.stringify(market[theme]));
}

// Control: worker in standing bakery fills one seat everywhere.
{
  const standing = cube({ id: 11, themeId: theme });
  const worker = citizen(2, { jobCubeId: 11, jobSlot: 0, jobThemeId: theme });
  const counts = computeWorkerCounts([standing], [worker], 1, TM);
  ok('control vacant crew-1', counts.vacant === crew - 1, String(counts.vacant));
  const market = computeWageMarket([worker], [standing], TM);
  ok('control seated 1', market[theme]?.seated === 1, JSON.stringify(market[theme]));
  ok('control market vacant crew-1', market[theme]?.vacant === crew - 1, JSON.stringify(market[theme]));
}

console.log(fails ? `${fails} FAIL` : 'v3603 ok');
if (fails) process.exit(1);
