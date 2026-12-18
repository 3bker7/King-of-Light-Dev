// V3.770 — max-loan refusal toast obeys under-12-words law
// (owner 2026-12-17), keeping max, trust, excess and remedy.
import { readFileSync } from 'node:fs';
import { executeTakeLoan, getMaxLoan } from '../src/game/bank';
import { GAME_VERSION } from '../src/game/updateGuard';
let pass=0, fail=0;
const check=(n:string,c:boolean,d='')=>{c?(pass++,console.log(`PASS  ${n}`)):(fail++,console.log(`FAIL  ${n} ${d}`));};
const words=(s:string)=>s.split(/\s+/).filter(w=>/[\p{L}\p{N}]/u.test(w)).length;
const src=readFileSync('src/game/bank.ts','utf8');
check('version is V3.770',GAME_VERSION==='V3.770',GAME_VERSION);
check('long refusal literal is gone',!src.includes('أو ارفع\\nالثقة بالسداد في معاده'));
const state={bankTrust:10} as any;
const max=getMaxLoan(10);
const res=executeTakeLoan(state,{principal:max+25,termMonths:3,collateralCubeIds:[1]});
const msg=res.errorAr??'';
check('refusal still fails',res.success===false);
check('refusal under 12 words',words(msg)<12,`${words(msg)} words: ${msg}`);
check('keeps max trust excess remedy',msg.includes(String(max))&&msg.includes('10٪')&&msg.includes('25')&&msg.includes('قلّل'),msg);
console.log(`\n==== V3.770 MAX LOAN REFUSAL UNDER 12 WORDS: ${pass} passed, ${fail} failed ====`);
if(fail)process.exit(1);
