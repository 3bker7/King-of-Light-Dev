// V3.186: job snapshot by reference + captured order prices —
// exact-preserving cert speed. Jobs are cloned per chain tick
// (chains.ts jobs map spread), so before-state job objects are
// never mutated; only the shared frozen order's priceSilver can
// be rewritten in place (chains.ts order.priceSilver = price),
// and payer/payee are never rewritten. Fingerprint equality
// proven by seed11 cells in the checkpoint.
import { readFileSync } from 'node:fs';
let pass = 0, fail = 0;
const check = (n: string, ok: boolean) => { if (ok) { pass++; console.log('ok -', n); } else { fail++; console.log('FAIL -', n); } };
const src = readFileSync(new URL('../src/game/absenceProduction.ts', import.meta.url), 'utf8');
const body = src.slice(src.indexOf('interface JobSnapshot'), src.indexOf('function cycleSecondsFor'));
check('snapshot holds references, no per-job spread clone', body.includes('return { jobs, orderPrices }') && !body.includes('...j'));
check('only order priceSilver captured', body.includes('orderPrices[i] = jobs[i].order?.priceSilver'));
check('jobsEqual compares captured price', body.includes('before.orderPrices[i] !== bo.priceSilver'));
check('all job fields still compared', body.includes('a.queueDelayTicks !== b.queueDelayTicks') && body.includes('ao.payer !== bo.payer'));
const chains = readFileSync(new URL('../src/game/chains.ts', import.meta.url), 'utf8');
check('chain tick clones jobs per tick (invariant)', chains.includes('input.chains.jobs.map((j) => ({ ...j }))'));
console.log(`v3186-cert-speed: ${pass} pass, ${fail} fail`);
if (fail) process.exit(1);
