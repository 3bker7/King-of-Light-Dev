// V3.175: carrier pointer, dispatch target cache, theme codes —
// exact-preserving cert speed. Fingerprint equality is proven by
// the seed11 certificate cells (02b1f867 / 045fff31).
import { readFileSync } from 'node:fs';
import { computeStaffing } from '../src/game/production';
import { createFreshGameState } from '../src/game/gameState';
let pass = 0, fail = 0;
const check = (n: string, ok: boolean) => { if (ok) { pass++; console.log('ok -', n); } else { fail++; console.log('FAIL -', n); } };
const chains = readFileSync(new URL('../src/game/chains.ts', import.meta.url), 'utf8');
const prod = readFileSync(new URL('../src/game/production.ts', import.meta.url), 'utf8');
check('carrier pointer present', chains.includes('firstFreeCarrier') && chains.includes('carrierPtr'));
check('no tier find rescan', !chains.includes('tier.find((c) => !reservedCarriers.has(c.id))'));
check('dispatch target cache present', chains.includes('dispatchTargetsCache'));
check('theme codes precomputed', prod.includes('THEME_CODES') && prod.includes('Object.keys(THEMES)'));
const state = createFreshGameState(1700000000000, 11);
const a = computeStaffing(state.cubes, state.population, state.citizens);
const b = computeStaffing(state.cubes, state.population, state.citizens);
check('staffing deterministic', JSON.stringify([...a.staffedSlots].sort()) === JSON.stringify([...b.staffedSlots].sort())
  && a.totalWorkersEmployed === b.totalWorkersEmployed);
check('staffing counts sane', a.totalWorkersNeeded >= a.totalWorkersEmployed && a.totalWorkersEmployed >= 0);
console.log(`v3175-cert-speed: ${pass} pass, ${fail} fail`);
if (fail) process.exit(1);
