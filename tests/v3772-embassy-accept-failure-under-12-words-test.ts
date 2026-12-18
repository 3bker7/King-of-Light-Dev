// V3.772 — embassy-accept failure fallback obeys under-12-words law
// (owner 2026-12-17), keeping refusal, unknown cause, refresh+retry.
import { readFileSync } from 'node:fs';
import { GAME_VERSION } from '../src/game/updateGuard';
let pass=0, fail=0;
const check=(n:string,c:boolean,d='')=>{c?(pass++,console.log(`PASS  ${n}`)):(fail++,console.log(`FAIL  ${n} ${d}`));};
const words=(s:string)=>s.split(/\s+/).filter(w=>/[\p{L}\p{N}]/u.test(w)).length;
const src=readFileSync('src/App.tsx','utf8');
check('version is V3.772',GAME_VERSION==='V3.772',GAME_VERSION);
check('long fallback text is gone',!src.includes('لم يصل سبب محدد'));
const m=src.match(/res\.errorAr \?\? '([^']*اقتراح السفارة[^']*)'/);
const msg=(m?.[1]??'').replace(/\\n/g,' ').replace(/\s+/g,' ').trim();
check('short fallback is shown',msg.length>0);
check('fallback under 12 words',words(msg)<12,`${words(msg)} words: ${msg}`);
check('keeps refusal unknown-cause refresh retry',msg.includes('تعذر قبول اقتراح السفارة')&&msg.includes('السبب مش معروف')&&msg.includes('حدّث اللوحة')&&msg.includes('حاول مجددًا'),msg);
console.log(`\n==== V3.772 EMBASSY ACCEPT FAILURE UNDER 12 WORDS: ${pass} passed, ${fail} failed ====`);
if(fail)process.exit(1);
