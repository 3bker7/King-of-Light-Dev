// V3.773 — bulk-buy warning obeys under-12-words law (owner 2026-12-17),
// including when unavailable plots and insufficient gold appear together.
import { readFileSync } from 'node:fs';
import { GAME_VERSION } from '../src/game/updateGuard';
let pass=0, fail=0;
const check=(n:string,c:boolean,d='')=>{c?(pass++,console.log(`PASS  ${n}`)):(fail++,console.log(`FAIL  ${n} ${d}`));};
const words=(s:string)=>s.split(/\s+/).filter(w=>/[\p{L}\p{N}]/u.test(w)).length;
const src=readFileSync('src/App.tsx','utf8');
check('version is V3.773',GAME_VERSION==='V3.773',GAME_VERSION);
check('long insufficient-gold text is gone',!src.includes('قد لا يكفي مالك للكل'));
const blocked=src.match(/bulkSummary\.blockedIds\.length > 0\s*\?\s*`([^`]*)`/)?.[1]?.replace(/\$\{[^}]*\}/g,'3')??'';
const insufficient=(src.match(/bulkSummary\.buyableIds\.length > 0\s*\?\s*'([^']*)'/)?.[1]??'').replace(/\\n/g,' ');
check('short blocked text is shown',blocked.length>0);
check('short insufficient-gold text is shown',insufficient.length>0);
check('combined warning under 12 words',words(`${blocked} ${insufficient}`)<12,`${words(`${blocked} ${insufficient}`)} words: ${blocked} ${insufficient}`);
check('keeps unavailable count',src.includes('unavailableLandsCountAr(bulkSummary.blockedIds.length)'),blocked);
check('keeps order and refused announcement',insufficient.includes('بالترتيب')&&insufficient.includes('نعلن المتعذر'),insufficient);
console.log(`\n==== V3.773 BULK BUY WARNING UNDER 12 WORDS: ${pass} passed, ${fail} failed ====`);
if(fail)process.exit(1);
