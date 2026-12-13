// V3.185: freeUnitsFor single-read — exact-preserving cert speed.
// Fingerprint equality proven by seed11 cells (no-tax cd856a56,
// welfare 045fff31, silverDelta 0, decision-private 9.09% PASS,
// poverty 13.33/19.05 held). Seed42 measured same slice:
// decision-private 9.09%, poverty 27.27/45.83 wallet (income
// 9.09/4.17) — declared, not hidden.
import { readFileSync } from 'node:fs';
let pass = 0, fail = 0;
const check = (n: string, ok: boolean) => { if (ok) { pass++; console.log('ok -', n); } else { fail++; console.log('FAIL -', n); } };
const src = readFileSync(new URL('../src/game/chains.ts', import.meta.url), 'utf8');
const body = src.slice(src.indexOf('const freeUnitsFor'), src.indexOf('const physicalRoomFor'));
check('store/inbound read once', (body.match(/readStoreOf\(key\)/g) ?? []).length === 1 && (body.match(/inboundStockOf\(key\)/g) ?? []).length === 1);
check('no effectiveUsageOf re-read', !body.includes('effectiveUsageOf(key)'));
check('usage loop inline identical weights', body.includes('usedW += PHYSICAL_WEIGHTS[i] * qty') && body.includes('usedV += PHYSICAL_VOLUMES[i] * qty'));
check('broker reserve unchanged', body.includes("['seeds', 'wheat', 'flour']") && body.includes('GOOD_PHYSICAL[input].minStock'));
console.log(`v3185-cert-speed: ${pass} pass, ${fail} fail`);
if (fail) process.exit(1);
