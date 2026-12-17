// V3.633: tool-service craftsmen read registered seats only — a
// child/minor carrying a job record, or a seated record whose
// profession no longer matches the smithy slot, repaired other
// workplaces and split the fee although no registered craftsman
// sits there. Same registered-seat law as V3.611/V3.629.
import { GAME_VERSION } from '../src/game/updateGuard';
import { createFreshGameState } from '../src/game/gameState';
import { createInitialPrices } from '../src/game/constants';
import { makeSlotKey } from '../src/game/production';
import { runMonthlyToolService } from '../src/game/toolService';
import type { Citizen, Cube, GameState, ThemeId } from '../src/game/types';

let fails = 0;
const ok = (n: string, c: boolean, d = '') => { if (!c) { fails++; console.log('FAIL', n, d); } };
ok('version >=V3.633', parseFloat(GAME_VERSION.slice(1)) >= 3.633, GAME_VERSION);

const PRICES = createInitialPrices();
const TOTAL_MONTHS = 100;
let nextId = 9200;

function fixture(seated: Array<Partial<Citizen>>) {
  const state: GameState = createFreshGameState(99);
  const templateCube = state.cubes[0];
  const mkCube = (over: Partial<Cube>): Cube => ({
    ...templateCube, themeId: null, secondThemeId: null,
    privateOwnerId: null, privateIntendedTheme: null,
    collateralLoanId: null, residenceRight: null, owner: 'player',
    degraded: false, builtAt: 1, ...over,
  });
  const bakery = mkCube({ id: 920, themeId: 'bakery' as ThemeId });
  const smith = mkCube({ id: 921, themeId: 'blacksmith' as ThemeId });
  const template = state.citizens[0];
  const citizens = seated.map((over) => ({
    ...template, id: nextId++, jobCubeId: smith.id, jobSlot: 0,
    jobThemeId: 'blacksmith', employerId: null, wealth: 0,
    birthMonth: TOTAL_MONTHS - 30, ...over,
  } as Citizen));
  return runMonthlyToolService({
    cubes: [bakery, smith], citizens,
    staffedSlots: new Set([makeSlotKey(bakery.id, 0), makeSlotKey(smith.id, 0)]),
    prices: PRICES, warehouse: { ...state.warehouse, tools: 5 },
    gold: 1000, citizenWealth: 0, totalMonths: TOTAL_MONTHS,
    palaceOfPeople: state.palaceOfPeople, peoplesBank: state.peoplesBank, day: 30,
  } as Parameters<typeof runMonthlyToolService>[0]);
}

// Child smith record: no craftsman, bakery demand honestly unmet.
{
  const res = fixture([{ birthMonth: TOTAL_MONTHS - 10 }]);
  ok('child smith is no craftsman', res.stats.craftsmen === 0, JSON.stringify(res.stats));
  ok('child smith serves nothing', res.stats.repairsServed === 0 && res.stats.repairCollected === 0, JSON.stringify(res.stats));
}
// Minor (17) smith record: same.
{
  const res = fixture([{ birthMonth: TOTAL_MONTHS - 17 }]);
  ok('minor smith is no craftsman', res.stats.craftsmen === 0, JSON.stringify(res.stats));
}
// Wrong-profession record seated at the smithy: no craftsman.
{
  const res = fixture([{ jobThemeId: 'bakery' as ThemeId }]);
  ok('wrong-profession seat is no craftsman', res.stats.craftsmen === 0, JSON.stringify(res.stats));
}
// Control: adult registered smith still repairs and collects.
{
  const res = fixture([{}, {}]);
  ok('adult smiths still craftsmen', res.stats.craftsmen === 2, JSON.stringify(res.stats));
  ok('adult smiths still serve', res.stats.repairsServed > 0, JSON.stringify(res.stats));
}

console.log(fails === 0 ? 'v3633 PASS' : `v3633 ${fails} FAIL`);
process.exit(fails === 0 ? 0 : 1);
