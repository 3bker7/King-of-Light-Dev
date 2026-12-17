// V3.584: the chain broker quote counted a degraded stopped
// shop as a competitor, so a phantom rival moved the standing
// shop's bid for a private producer's goods — while the bourse
// house already excluded the degraded shop (V3.567). A stopped
// shop sells nothing and competes with nobody.
import { GAME_VERSION } from '../src/game/updateGuard';
import { createFreshGameState } from '../src/game/gameState';
import { advanceChainTick, createEmptyChainState, normalizeStore } from '../src/game/chains';
import { makeSlotKey } from '../src/game/production';
import { sumCitizenWealth } from '../src/game/citizens';
import type { ThemeId } from '../src/game/types';
let fails = 0;
const ok = (n: string, c: boolean, d = '') => { if (!c) { fails++; console.log('FAIL', n, d); } };
ok('version >=V3.584', parseFloat(GAME_VERSION.slice(1)) >= 3.584, GAME_VERSION);

// Private orchard sells fruit to the crown shop; a second shop
// is absent, degraded, or standing. The frozen order price is
// the standing shop's bid — competitors move it.
function bidPrice(second: 'absent' | 'degraded' | 'standing'): number {
  const state = createFreshGameState(1_000_000);
  for (const c of state.cubes) { c.themeId = null; c.secondThemeId = null; c.degraded = false; c.privateOwnerId = null; }
  const place = (t: ThemeId, row: number, col: number) => {
    const c = state.cubes.find((x) => x.row === row && x.col === col)!;
    c.owner = 'player'; c.themeId = t; c.secondThemeId = null; c.builtAt = 1;
    return c;
  };
  place('palace', 9, 8);
  const orchard = place('orchard', 9, 9);
  orchard.privateOwnerId = state.citizens[0].id;
  const shop = place('shop', 10, 9);
  if (second !== 'absent') {
    const rival = place('shop', 11, 9);
    if (second === 'degraded') rival.degraded = true;
  }
  const chains = createEmptyChainState();
  chains.stores[makeSlotKey(orchard.id, 0)] = normalizeStore({ fruit: 40 } as never);
  const res = advanceChainTick({
    cubes: state.cubes,
    warehouse: { ...state.warehouse, water: 5000 },
    chains,
    population: 30,
    citizens: state.citizens,
    prices: { ...state.prices },
    gold: {
      gold: state.gold, treasurySilver: state.treasurySilver,
      citizenWealth: sumCitizenWealth(state.citizens),
      palaceOfPeople: state.palaceOfPeople, peoplesBank: state.peoplesBank,
      ledger: [], day: state.day, citizens: state.citizens,
    },
  });
  const job = res.chains.jobs.find(
    (j) => j.resource === 'fruit' && j.toCubeId === shop.id && j.order);
  if (!job?.order) return -1;
  return job.order.priceSilver / job.amount;
}

const absent = bidPrice('absent');
const degraded = bidPrice('degraded');
const standing = bidPrice('standing');
ok('fruit order priced in all scenes', absent > 0 && degraded > 0 && standing > 0,
  `absent=${absent} degraded=${degraded} standing=${standing}`);
// A degraded rival is no competitor: same bid as no rival.
ok('degraded shop is no competitor', degraded === absent,
  `absent=${absent} degraded=${degraded}`);
// Control: a standing rival really competes (bid moves).
ok('standing rival moves the bid', standing !== absent,
  `absent=${absent} standing=${standing}`);

console.log(fails ? `${fails} FAIL` : 'v3584 ok');
process.exit(fails ? 1 : 0);
