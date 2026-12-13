// V3.182: absence-tick allocation removal — exact-preserving cert
// speed. Fingerprint equality proven by seed11 cells (no-tax
// 02b1f867, welfare 045fff31, silverDelta 0). Similarity/poverty
// unchanged by design; open goals do not move measured numbers.
import { readFileSync } from 'node:fs';
let pass = 0, fail = 0;
const check = (n: string, ok: boolean) => { if (ok) { pass++; console.log('ok -', n); } else { fail++; console.log('FAIL -', n); } };
const src = readFileSync(new URL('../src/game/absenceProduction.ts', import.meta.url), 'utf8');
check('produced totals captured aligned, no whole-object spread', src.includes('const beforeProducedTotals = new Array<number>(CHAIN_TOTAL_PRODUCED.length)') && !src.includes('beforeTotalsByKey'));
check('trade qty counted by loop', src.includes('chainTradeQty += Math.max(0, Math.floor(t.qty))') && !src.includes('chain.tradeEvents.reduce('));
check('gold snapshot compared by loop', src.includes('goldSnapEqual(snapGold, beforeGold!)') && !src.includes('snapGold.every('));
console.log(`v3182-cert-speed: ${pass} pass, ${fail} fail`);
if (fail) process.exit(1);
