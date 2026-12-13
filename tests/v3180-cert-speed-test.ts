// V3.180: computeStaffingUncached allocation removal — exact-
// preserving cert speed. Fingerprint equality proven by seed11
// cells (no-tax 02b1f867, welfare 045fff31, silverDelta 0).
// Similarity/poverty unchanged by design: this slice buys faster
// measurement for the alternative-seats work, it does not claim
// similarity <15% or economy certification.
import { readFileSync } from 'node:fs';
let pass = 0, fail = 0;
const check = (n: string, ok: boolean) => { if (ok) { pass++; console.log('ok -', n); } else { fail++; console.log('FAIL -', n); } };
const src = readFileSync(new URL('../src/game/production.ts', import.meta.url), 'utf8');
const body = src.slice(src.indexOf('function computeStaffingUncached'), src.indexOf('export function', src.indexOf('function computeStaffingUncached') + 10));
check('nested numeric private-worker map', body.includes('Map<number, Map<number, number>>'));
check('no template-string worker key', !body.includes('${c.jobCubeId}:${c.employerId}') && !body.includes('${cube.id}:${cube.privateOwnerId}'));
check('slots walked by index, no slots array', body.includes('for (let slotIndex = 0; slotIndex < 2; slotIndex++)') && !body.includes('const slots:'));
check('private owners built by loop', body.includes('privateOwners.add(c.privateOwnerId)') && !body.includes('.map((c) => c.privateOwnerId)'));
check('eligible workers counted by loop', body.includes('eligibleWorkers++'));
console.log(`v3180-cert-speed: ${pass} pass, ${fail} fail`);
if (fail) process.exit(1);
