// V3.166: canonical save serialization exact-preserving speed.
// Rejected by measurement (seed11, 12mo, not shipped): suppressing
// wheat/mill/bakery founding in trade-dominant kingdom + plain
// bread surplus (wheat14/bread12) — no-tax poor 2/15 -> 6/17,
// adults 15 -> 17, jobless 2 -> 4; hotel depth signal never
// founded (founder capital/grant slot consumed by cotton/weaver).
// Similarity gain is not earned while poverty pays for it.
import { canonicalizeSaveValue } from '../src/game/saveIntegrity';
let pass=0, fail=0;
const check=(n:string,ok:boolean)=>{ if(ok){pass++;console.log('ok -',n);}else{fail++;console.log('FAIL -',n);} };
// Reference: pre-V3.166 recursive joined-string implementation.
function ref(value: unknown): string {
  if (value === null) return 'null';
  const t = typeof value;
  if (t === 'number') return Number.isFinite(value as number) ? JSON.stringify(value) : 'null';
  if (t === 'string') return JSON.stringify(value);
  if (t === 'boolean') return value ? 'true' : 'false';
  if (Array.isArray(value)) return '[' + value.map((i)=> i===undefined||typeof i==='function'?'null':ref(i)).join(',') + ']';
  if (t === 'object') {
    const o=value as Record<string,unknown>;
    const keys=Object.keys(o).filter(k=>o[k]!==undefined&&typeof o[k]!=='function').sort();
    return '{'+keys.map(k=>JSON.stringify(k)+':'+ref(o[k])).join(',')+'}';
  }
  return 'null';
}
const cases: unknown[] = [
  null, 0, -1.5, Number.NaN, Number.POSITIVE_INFINITY, 'قمح "x"', true, false,
  [], [1, undefined, () => 1, 'a', [null, { b: 2, a: 1 }]],
  {}, { z: [3, { y: undefined, x: () => 2, w: 'v' }], a: null, m: 1e21 },
  { nested: { deep: [{ k: 'v' }, [true, false]] }, empty: {}, list: [] },
];
cases.forEach((c,i)=>check(`case ${i} byte-identical`, canonicalizeSaveValue(c)===ref(c)));
check('key order canonical', canonicalizeSaveValue({b:1,a:2})==='{"a":2,"b":1}');
console.log(`v3166-cert-speed: ${pass}/${pass+fail}`);
if (fail) process.exit(1);
