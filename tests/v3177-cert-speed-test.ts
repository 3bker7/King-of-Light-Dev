// V3.177: dispatchFlow early-out for absent source themes,
// single-theme cache key without join, no target copy for 0/1
// targets, sortByDistance no-op for 0/1 lists — exact-preserving
// cert speed. Fingerprint equality is proven by the seed11
// certificate cells (02b1f867 / 045fff31).
import { readFileSync } from 'node:fs';
let pass = 0, fail = 0;
const check = (n: string, ok: boolean) => { if (ok) { pass++; console.log('ok -', n); } else { fail++; console.log('FAIL -', n); } };
const chains = readFileSync(new URL('../src/game/chains.ts', import.meta.url), 'utf8');
check('sort no-op for 0/1 lists', chains.includes('if (list.length <= 1) return list;'));
check('dispatch early-out absent source', chains.includes('if (!sources || sources.length === 0) return;'));
check('single-theme cache key', chains.includes('targetThemes.length === 1'));
check('no target copy for 0/1 targets', chains.includes('baseTargets.length <= 1'));
check('multi-target still copies before sort', chains.includes('sortByDistance([...baseTargets], entry.cube)'));
console.log(`v3177-cert-speed: ${pass} pass, ${fail} fail`);
if (fail) process.exit(1);
