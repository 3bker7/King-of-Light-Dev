// V3.768 — referral claim-failure message obeys under-12-words law
// (owner 2026-12-17). It read 14 words; short text must keep both
// real causes (already claimed / connection cut) and the retry step.
import { readFileSync } from 'node:fs';
import { GAME_VERSION } from '../src/game/updateGuard';
let pass=0, fail=0;
const check=(n:string,c:boolean,d='')=>{c?(pass++,console.log(`PASS  ${n}`)):(fail++,console.log(`FAIL  ${n} ${d}`));};
const words=(s:string)=>s.split(/\s+/).filter(w=>/[\p{L}\p{N}]/u.test(w)).length;
const app=readFileSync('src/App.tsx','utf8');
check('version is V3.768',GAME_VERSION==='V3.768',GAME_VERSION);
check('long failure literal is gone',!app.includes('ممكن تكون اتستلمت قبل كده'));
const msg='الجائزة ما اتستلمتش: يمكن اتستلمت أو الاتصال قطع. حدّث وحاول تاني.';
check('short message under 12 words',words(msg)<12,`${words(msg)} words`);
check('short message is what App renders',app.includes(msg));
check('keeps both causes and retry',msg.includes('اتستلمت')&&msg.includes('الاتصال قطع')&&msg.includes('حاول تاني'));
check('claim handler still wired (control)',app.includes('claimReferralGrant(uid, grantId)'));
console.log(`\n==== V3.768 REFERRAL CLAIM FAILURE UNDER 12 WORDS: ${pass} passed, ${fail} failed ====`);
if(fail)process.exit(1);
