// V3.775 — degraded-producer food cause obeys under-12-words law
// (owner 2026-12-17), even with a two-word producer name.
import { readFileSync } from 'node:fs';
import { GAME_VERSION } from '../src/game/updateGuard';
let pass=0, fail=0;
const check=(n:string,c:boolean,d='')=>{c?(pass++,console.log(`PASS  ${n}`)):(fail++,console.log(`FAIL  ${n} ${d}`));};
const words=(s:string)=>s.split(/\s+/).filter(w=>/[\p{L}\p{N}]/u.test(w)).length;
const src=readFileSync('src/game/foodChannel.ts','utf8');
const tpl=(src.match(/found\.cube\.degraded\) \{\s*return \{\s*good,\s*sentenceAr: `([^`]*)`/)?.[1]??'');
const rendered=tpl.replace('${goodAr}','سمك').replace('${PRODUCER_AR[good]}','المنطقة البحرية').replace(/\\n/g,' ');
check('version is V3.775',GAME_VERSION==='V3.775',GAME_VERSION);
check('degraded food cause found',tpl.length>0);
check('cause under 12 words (two-word producer)',words(rendered)<12,`${words(rendered)} words: ${rendered}`);
check('keeps empty warehouse root',rendered.includes('المخزن')&&rendered.includes('فارغ'),rendered);
check('keeps maintenance remedy',rendered.includes('صيانة')&&rendered.includes('ينتج'),rendered);
console.log(`\n==== V3.775 FOOD DEGRADED CAUSE UNDER 12 WORDS: ${pass} passed, ${fail} failed ====`);
if(fail)process.exit(1);
