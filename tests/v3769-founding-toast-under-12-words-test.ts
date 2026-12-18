// V3.769 — founding toast obeys under-12-words law (owner
// 2026-12-17). It read ~40 words on the player's first screen;
// short text must keep food/water buffers and covered wording.
import { readFileSync } from 'node:fs';
import { STRINGS } from '../src/game/strings';
import { GAME_VERSION } from '../src/game/updateGuard';
let pass=0, fail=0;
const check=(n:string,c:boolean,d='')=>{c?(pass++,console.log(`PASS  ${n}`)):(fail++,console.log(`FAIL  ${n} ${d}`));};
const words=(s:string)=>s.split(/\s+/).filter(w=>/[\p{L}\p{N}]/u.test(w)).length;
const src=readFileSync('src/game/strings.ts','utf8');
check('version is V3.769',GAME_VERSION==='V3.769',GAME_VERSION);
check('long founding literal is gone',!src.includes('وسلسلة خبز كاملة من مزرعة القمح'));
for (const [name,f,w] of [['finite',13,5],['covered',null,null],['mixed',13,null]] as const) {
  const msg=STRINGS.toasts.foundingMissionWithWater(f,w);
  check(`${name} under 12 words`,words(msg)<12,`${words(msg)} words: ${msg}`);
}
const finite=STRINGS.toasts.foundingMissionWithWater(13,5);
check('keeps both buffers',finite.includes('13 أيام')&&finite.includes('الماء نحو 5 أيام'),finite);
const covered=STRINGS.toasts.foundingMissionWithWater(null,null);
check('keeps covered wording, no Infinity',covered.includes('إنتاج البئر مغطي')&&!/Infinity|NaN/.test(covered),covered);
console.log(`\n==== V3.769 FOUNDING TOAST UNDER 12 WORDS: ${pass} passed, ${fail} failed ====`);
if(fail)process.exit(1);
