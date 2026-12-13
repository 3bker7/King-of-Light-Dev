// V3.179: jobsEqual direct field comparison — exact-preserving
// cert speed. Fingerprint equality proven by seed11 cells.
// Rejected by measurement (not shipped): cafe founding signal +
// cheaper cafe (both cells founded cafe, similarity 27.27 ->
// 36.67%); cheaper hotel + merchant guest nights (similarity
// 25.76% hotel-only but wallet poverty 29.41%; with guest income
// mill replaced weaver, similarity 42.42%). Alternative income
// seats still needed before wheat can be removed (Instinct).
import { readFileSync } from 'node:fs';
let pass = 0, fail = 0;
const check = (n: string, ok: boolean) => { if (ok) { pass++; console.log('ok -', n); } else { fail++; console.log('FAIL -', n); } };
const src = readFileSync(new URL('../src/game/absenceProduction.ts', import.meta.url), 'utf8');
check('direct job fields', src.includes('a.carrierCitizenId !== b.carrierCitizenId'));
check('order fields exact', src.includes('ao.priceSilver !== bo.priceSilver'));
check('no Object.keys in jobsEqual', !src.slice(src.indexOf('function jobsEqual'), src.indexOf('function cycleSecondsFor')).includes('Object.keys'));
console.log(`v3179-cert-speed: ${pass} pass, ${fail} fail`);
if (fail) process.exit(1);
