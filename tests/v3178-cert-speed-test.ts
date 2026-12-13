// V3.178: numericMapEqual single-keys fast path — exact-preserving
// cert speed. Fingerprint equality is proven by the seed11
// certificate cells (02b1f867 / 045fff31). The undefined fallback
// keeps defined-count semantics: {a:1,b:undefined} equals {a:1}.
import { readFileSync } from 'node:fs';
let pass = 0, fail = 0;
const check = (n: string, ok: boolean) => { if (ok) { pass++; console.log('ok -', n); } else { fail++; console.log('FAIL -', n); } };
const src = readFileSync(new URL('../src/game/absenceProduction.ts', import.meta.url), 'utf8');
check('fast path gated on no undefined', src.includes('if (!sawUndefined) return keys.length === Object.keys(b).length;'));
check('undefined fallback kept', src.includes('return count === other;'));
check('mismatch still early-exits', src.includes('if (b[k] !== v) return false;'));
console.log(`v3178-cert-speed: ${pass} pass, ${fail} fail`);
if (fail) process.exit(1);
