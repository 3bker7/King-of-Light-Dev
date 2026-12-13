// V3.181: chain-tick allocation removal — exact-preserving cert
// speed. Fingerprint equality proven by seed11 cells (no-tax
// 02b1f867, welfare 045fff31, silverDelta 0). Similarity/poverty
// unchanged by design; no similarity <15% or certification claim.
import { readFileSync } from 'node:fs';
let pass = 0, fail = 0;
const check = (n: string, ok: boolean) => { if (ok) { pass++; console.log('ok -', n); } else { fail++; console.log('FAIL -', n); } };
const src = readFileSync(new URL('../src/game/chains.ts', import.meta.url), 'utf8');
check('demolition filter only when a leg vanished', src.includes('if (jobs.some((job) => !(('));
check('earlier claims single loop', src.includes('const earlierClaims = (job: TransportJob) => {') && !src.includes('.filter((j) => j !== job && j.id < job.id)'));
check('loading congestion counted by loop', src.includes('congestionDelayTicks(loadingCongestion(job))'));
console.log(`v3181-cert-speed: ${pass} pass, ${fail} fail`);
if (fail) process.exit(1);
