// V3.572: the monthly tool service counted degraded stopped
// buildings as working — a stopped mill demanded repairs, paid for
// them and drew a consumable unit although it grinds nothing, and a
// stopped blacksmith's seated craftsmen repaired other workplaces
// and collected the fee although the smithy serves nobody. Same
// class as V3.552-V3.571: a degraded building grants no standing
// benefit and makes no standing demand.
import { GAME_VERSION } from '../src/game/updateGuard';
import { createFreshGameState } from '../src/game/gameState';
import { createInitialPrices } from '../src/game/constants';
import { makeSlotKey } from '../src/game/production';
import { runMonthlyToolService } from '../src/game/toolService';
import type { Citizen, Cube, GameState, ThemeId } from '../src/game/types';

let fails = 0;
const ok = (n: string, c: boolean, d = '') => { if (!c) { fails++; console.log('FAIL', n, d); } };
ok('version >=V3.572', parseFloat(GAME_VERSION.slice(1)) >= 3.572, GAME_VERSION);

const PRICES = createInitialPrices();
let nextId = 9100;

function fixture(
  demandTheme: ThemeId, demandDegraded: boolean, smithDegraded: boolean
) {
  const state: GameState = createFreshGameState(99);
  const templateCube = state.cubes[0];
  const mkCube = (over: Partial<Cube>): Cube => ({
    ...templateCube, themeId: null, secondThemeId: null,
    privateOwnerId: null, privateIntendedTheme: null,
    collateralLoanId: null, residenceRight: null, owner: 'player',
    degraded: false, builtAt: 1, ...over,
  });
  const demand = mkCube({ id: 910, themeId: demandTheme, degraded: demandDegraded });
  const smith = mkCube({ id: 911, themeId: 'blacksmith', degraded: smithDegraded });
  const template = state.citizens[0];
  const mkSmith = (): Citizen => ({
    ...template, id: nextId++, jobCubeId: smith.id, jobSlot: 0,
    jobThemeId: 'blacksmith', employerId: null, wealth: 0,
  } as Citizen);
  const citizens = [mkSmith(), mkSmith()];
  return runMonthlyToolService({
    cubes: [demand, smith], citizens,
    staffedSlots: new Set([makeSlotKey(demand.id, 0), makeSlotKey(smith.id, 0)]),
    prices: PRICES, warehouse: { ...state.warehouse, tools: 5 },
    gold: 1000, citizenWealth: 0,
    palaceOfPeople: state.palaceOfPeople, peoplesBank: state.peoplesBank, day: 30,
  });
}

// Degraded mill (2 wearing tools + 1 consumable) + standing smith:
// only the smith's own kit (4) demands service; no consumable drawn.
{
  const res = fixture('mill', true, false);
  ok('degraded mill demands no repairs',
    res.stats.repairsDemanded === 4, JSON.stringify(res.stats));
  ok('degraded mill draws no consumable',
    res.stats.consumablesUsed === 0 && res.warehouse.tools === 5,
    `used=${res.stats.consumablesUsed} tools=${res.warehouse.tools}`);
}

// Standing bakery (3 wearing tools) + degraded smith with 2 seated
// craftsmen: nobody repairs, demand honestly unmet, no fee collected.
{
  const res = fixture('bakery', false, true);
  ok('degraded smith provides no craftsmen',
    res.stats.craftsmen === 0, JSON.stringify(res.stats));
  ok('bakery demand unmet, nothing collected',
    res.stats.repairsDemanded === 3 && res.stats.repairsServed === 0
      && res.stats.repairsUnmet === 3 && res.stats.repairCollected === 0,
    JSON.stringify(res.stats));
}

// Control: standing mill + standing smith unchanged — 2 + 4 repairs,
// one consumable drawn, all served.
{
  const res = fixture('mill', false, false);
  ok('standing mill and smith unchanged',
    res.stats.repairsDemanded === 6 && res.stats.repairsServed === 6
      && res.stats.consumablesUsed === 1 && res.warehouse.tools === 4,
    JSON.stringify(res.stats));
}

console.log(fails ? `${fails} FAIL` : 'v3572 ok');
if (fails) process.exit(1);
