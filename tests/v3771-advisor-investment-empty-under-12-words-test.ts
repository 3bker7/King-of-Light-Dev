// V3.771 — advisor empty-investment note obeys under-12-words law
// (owner 2026-12-17), keeping job, half land/project saving, real need.
import { readFileSync } from 'node:fs';
import { GAME_VERSION } from '../src/game/updateGuard';
let pass=0, fail=0;
const check=(n:string,c:boolean,d='')=>{c?(pass++,console.log(`PASS  ${n}`)):(fail++,console.log(`FAIL  ${n} ${d}`));};
const words=(s:string)=>s.split(/\s+/).filter(w=>/[\p{L}\p{N}]/u.test(w)).length;
const src=readFileSync('src/components/AdvisorOverlay.tsx','utf8');
check('version is V3.771',GAME_VERSION==='V3.771',GAME_VERSION);
check('long empty-investment text is gone',!src.includes('ومفيش مواطن جاهز يبدأ مشروع'));
const m=src.match(/مفيش طلبات استثمار[^\n<]*(?:\n\s*يحتاج[^\n<]*)?/);
const msg=(m?.[0]??'').replace(/\s+/g,' ').trim();
check('short note is shown',msg.length>0);
check('note under 12 words',words(msg)<12,`${words(msg)} words: ${msg}`);
check('keeps job half-saving real need',msg.includes('شغل')&&msg.includes('نصف')&&msg.includes('الأرض والمشروع')&&msg.includes('حاجة حقيقية'),msg);
console.log(`\n==== V3.771 ADVISOR INVESTMENT EMPTY UNDER 12 WORDS: ${pass} passed, ${fail} failed ====`);
if(fail)process.exit(1);
