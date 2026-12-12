// V3.114 sim speed round 2: exact-preserving only.
// - segment layout hints equal per-tick recomputation
// - normalizeStore complete-clone vs forged/partial rebuild identical
// - chain tick with hints equals chain tick without hints
import { advanceChainTick, chainSlotKeys, normalizeStore, transportRouteSignature } from '../src/game/chains';
import { createFreshGameState } from '../src/game/gameState';

let pass = 0, fail = 0;
const check = (n: string, ok: boolean, d = '') => {
  if (ok) { pass++; console.log(`PASS ${n}`); }
  else { fail++; console.log(`FAIL ${n} ${d}`); }
};

const state: any = createFreshGameState(1767225600000, 11);
const cubes = state.cubes;
check('hint signature equals recomputed',
  transportRouteSignature(cubes, state.bridges) === transportRouteSignature(cubes, state.bridges));
const keys = chainSlotKeys(cubes);
check('slot keys deterministic', JSON.stringify([...keys].sort()) === JSON.stringify([...chainSlotKeys(cubes)].sort()));

// normalizeStore: complete store clones, forged extra key dropped,
// partial/invalid repaired exactly as before.
const full: any = normalizeStore({ wheat: 5, flour: 3 } as any);
check('partial store filled', full.wheat === 5 && full.flour === 3 && full.bread === 0);
const clone = normalizeStore(full);
check('complete store clone equal, not same object', clone !== full && JSON.stringify(clone) === JSON.stringify(full));
clone.wheat = 99;
check('clone mutation does not leak', full.wheat === 5);
const forged: any = normalizeStore({ ...full, evil: 1000, bread: -4, flour: 2.9 } as any);
check('forged extra key dropped, invalid repaired',
  !('evil' in forged) && forged.bread === 0 && forged.flour === 2);

// Chain tick with hints === without hints (same input state).
const baseInput = (): any => ({
  cubes: state.cubes,
  warehouse: { ...state.warehouse },
  chains: JSON.parse(JSON.stringify(state.chains)),
  population: state.population,
  citizens: state.citizens,
  prices: state.prices,
  bridges: state.bridges,
  totalMonths: state.totalMonths,
  nowTotalGameMinutes: 0,
});
const plain = advanceChainTick(baseInput());
const hinted = advanceChainTick({
  ...baseInput(),
  routeSignatureHint: transportRouteSignature(cubes, state.bridges),
  validSlotKeysHint: chainSlotKeys(cubes),
});
check('hinted tick stores equal', JSON.stringify(hinted.chains.stores) === JSON.stringify(plain.chains.stores));
check('hinted tick jobs equal', JSON.stringify(hinted.chains.jobs) === JSON.stringify(plain.chains.jobs));
check('hinted tick totals equal', JSON.stringify(hinted.chains.totals) === JSON.stringify(plain.chains.totals));
check('hinted tick warehouse equal', JSON.stringify(hinted.warehouse) === JSON.stringify(plain.warehouse));

console.log(`v3114-sim-speed: ${pass}/${pass + fail}`);
if (fail) process.exit(1);
