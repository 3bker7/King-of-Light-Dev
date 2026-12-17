// V3.601: kingdom-path monthly evidence counted degraded (stopped,
// unpaid upkeep) buildings as welfare/coercive/market/resource
// capacity, although a stopped building serves nobody (V3.552+ law).
// A stopped mosque must move the path exactly like no mosque; a
// standing one still counts (control).
import { GAME_VERSION } from '../src/game/updateGuard';
import { createFreshGameState } from '../src/game/gameState';
import { runMonthlyProcessor } from '../src/game/monthlyProcessor';
import { sumCitizenWealth } from '../src/game/citizens';
let fails = 0;
const ok = (n: string, c: boolean, d = '') => { if (!c) { fails++; console.log('FAIL', n, d); } };
ok('version >=V3.601', parseFloat(GAME_VERSION.slice(1)) >= 3.601, GAME_VERSION);

const s = createFreshGameState(1000);
const run = (mosque: 'standing' | 'degraded' | 'absent', population = s.population, gold = 0) => {
  const cubes = s.cubes.map((c) => {
    const isMosque = c.themeId === 'mosque' || c.secondThemeId === 'mosque';
    if (!isMosque) return { ...c };
    if (mosque === 'absent') return { ...c, themeId: null, secondThemeId: null };
    return { ...c, degraded: mosque === 'degraded' };
  });
  const res = runMonthlyProcessor({
    cubes: cubes as never,
    warehouse: { ...s.warehouse },
    prices: s.prices,
    inflationIndex: s.inflationIndex,
    population,
    gold,
    arrears: 0,
    citizenWealth: sumCitizenWealth(s.citizens),
    citizens: s.citizens,
    nextCitizenId: s.nextCitizenId,
    totalMonths: s.totalMonths + 240,
    officeFaxes: s.officeFaxes,
    policeRecords: s.policeRecords,
    monthlyBusinessTax: 0,
    landRequests: s.landRequests,
    privateAds: s.privateAds,
    lastSpentMonth: 0,
    palaceOfPeople: { gold: 0, heldEstates: 0 },
    peoplesBank: s.peoplesBank,
    taxPolicy: s.taxPolicy,
    day: 30,
    now: 1000,
    rng: () => 0.5,
  } as never);
  return res.kingdomPath.institutions.welfareCapacity;
};

// Treasury truly cannot pay upkeep this month: the mosque stays
// stopped at evidence time, standing or degraded alike.
const broke = 100000; // kingdom upkeep terms drain the treasury first
const degraded = run('degraded', broke);
const standingBroke = run('standing', broke);
const absent = run('absent', broke);
ok('degraded mosque is no welfare evidence', degraded === absent,
  `degraded=${degraded} absent=${absent}`);
ok('unpaid mosque is no welfare evidence', standingBroke === absent,
  `standingBroke=${standingBroke} absent=${absent}`);
ok('control: paid standing mosque still counts', run('standing', s.population, 100000) > run('absent', s.population, 100000),
  `standing=${run('standing', s.population, 100000)} absent=${run('absent', s.population, 100000)}`);

console.log(fails ? `${fails} FAIL` : 'v3601 ok');
process.exit(fails ? 1 : 0);
