// V3.2601 — wheat-farm panel reads the same staffing
// truth as the tick. Instinct live: the farm sheet named
// the seed stop, then below claimed «يعمل» with an 85s
// countdown. Root: Inspector passed only the selected
// slot to getChainBuildingStatus, so a staffed broker
// shop elsewhere vanished; with saved wheat in the farm
// store the panel used the no-broker sowing fallback,
// while the tick (full staffing) correctly stopped for
// seeds that must come through the broker.
import { readFileSync } from 'node:fs';
import { createFreshGameState, gameReducer }
  from '../src/game/gameState';
import { getChainBuildingStatus, normalizeStore }
  from '../src/game/chains';
import { makeSlotKey } from '../src/game/production';
import { GAME_VERSION } from '../src/game/updateGuard';

let pass = 0, fail = 0;
const ok = (n: string, c: boolean, d = '') => {
  c ? pass++ : fail++;
  console.log(`${c ? 'PASS' : 'FAIL'} ${n}${c ? '' : ' ' + d}`);
};
const num = (v: string) => Number(v.replace('V3.', ''));
ok('version at least V3.2601', num(GAME_VERSION) >= 2601,
  GAME_VERSION);
ok('guard listed', readFileSync('scripts/run-tests.mjs', 'utf8')
  .includes(
    "'tests/v32601-wheat-panel-broker-staffing-test.ts'"));

function fixture(brokerTheme: string | null,
  brokerSlot: 0 | 1 = 0, brokerDegraded = false) {
  const s: any = createFreshGameState(
    Date.UTC(2026, 11, 24, 12), 4242);
  const farm = s.cubes[10];
  const broker = s.cubes[11];
  s.cubes = s.cubes.map((c: any) => ({
    ...c, owner: 'player', themeId: null,
    secondThemeId: null, degraded: false,
    privateOwnerId: null,
  }));
  const farmCube = s.cubes.find((c: any) => c.id === farm.id);
  farmCube.themeId = 'wheat_farm';
  const brokerCube = s.cubes.find(
    (c: any) => c.id === broker.id);
  if (brokerTheme) {
    if (brokerSlot === 0) brokerCube.themeId = brokerTheme;
    else brokerCube.secondThemeId = brokerTheme;
    brokerCube.degraded = brokerDegraded;
  }
  s.warehouse = { ...s.warehouse, water: 10, seeds: 0 };
  s.chains = {
    stores: {
      [makeSlotKey(farm.id, 0)]: normalizeStore({
        wheat: 1, seeds: 0,
      }),
    },
    jobs: [], progress: {},
  };
  return { s, farmId: farm.id, brokerId: broker.id };
}

const status = (f: any, staffed: Set<string>) =>
  getChainBuildingStatus(f.s.cubes, f.s.chains,
    f.s.warehouse, f.farmId, 0, staffed);

// The live contradiction, reproduced at the status seam:
// selected-slot-only staffing hides the staffed broker
// and reads working; full staffing reads the seed stop.
{
  const f = fixture('shop');
  const selectedOnly = new Set([makeSlotKey(f.farmId, 0)]);
  const full = new Set([
    makeSlotKey(f.farmId, 0), makeSlotKey(f.brokerId, 0),
  ]);
  ok('selected-only staffing reproduces false working',
    status(f, selectedOnly)?.state === 'working',
    JSON.stringify(status(f, selectedOnly)));
  const stopped = status(f, full);
  ok('full staffing names the seed stop',
    stopped?.state === 'no_input' &&
    stopped.conditionsAr.length > 0 &&
    Boolean(stopped.blockerAr),
    JSON.stringify(stopped));
}

// Honest neighbours: no broker / unstaffed broker /
// degraded broker keep the saved-wheat fallback working;
// a staffed grand market in slot 1 is a real broker.
{
  const none = fixture(null);
  ok('no broker: saved wheat still sows',
    status(none, new Set([makeSlotKey(none.farmId, 0)]))
      ?.state === 'working');
  const unstaffed = fixture('shop');
  ok('unstaffed broker: saved wheat still sows',
    status(unstaffed,
      new Set([makeSlotKey(unstaffed.farmId, 0)]))
      ?.state === 'working');
  const degraded = fixture('shop', 0, true);
  ok('degraded broker: saved wheat still sows',
    status(degraded, new Set([
      makeSlotKey(degraded.farmId, 0),
      makeSlotKey(degraded.brokerId, 0),
    ]))?.state === 'working');
  const market = fixture('grand_market', 1);
  ok('staffed grand market slot 1 stops for seeds',
    status(market, new Set([
      makeSlotKey(market.farmId, 0),
      makeSlotKey(market.brokerId, 1),
    ]))?.state === 'no_input');
}

// Wiring: every SlotCard receives the full staffing set
// and the chain status consumes it — never a singleton
// built from the selected slot alone.
{
  const src = readFileSync(
    'src/components/Inspector.tsx', 'utf8');
  const slotCardBlocks = src.split('<SlotCard').slice(1)
    .map((part) => part.slice(0, part.indexOf('/>')));
  const slotCards = slotCardBlocks.length;
  const fullPasses = slotCardBlocks.filter((block) =>
    block.includes('staffedSlots={staffing.staffedSlots}'))
    .length;
  ok('every SlotCard receives full staffing',
    slotCards > 0 && fullPasses === slotCards,
    `cards=${slotCards} full=${fullPasses}`);
  ok('chain status consumes full staffing prop',
    /getChainBuildingStatus\([\s\S]{0,400}?staffedSlots,/.test(src));
  ok('no selected-slot singleton for chain status',
    !/getChainBuildingStatus\([\s\S]{0,400}?new Set\(isStaffed/.test(src));
}

let sim: any = createFreshGameState(1_700_000_000_000, 4242);
for (let i = 0; i < 60; i++)
  sim = gameReducer(sim, { type: 'TICK' } as any);
ok('60 tick simulation sound',
  Number.isFinite(sim.gold) && sim.population >= 0,
  `gold=${sim.gold} pop=${sim.population}`);

console.log(`\n${pass} passed, ${fail} failed`);
if (fail) process.exit(1);
