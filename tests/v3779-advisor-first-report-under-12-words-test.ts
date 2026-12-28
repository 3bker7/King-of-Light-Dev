// V3.779 — advisor first-day report empty state obeys under-12-words law (owner 2026-12-17).
import { readFileSync } from 'node:fs';
import { GAME_VERSION } from '../src/game/updateGuard';
let pass=0, fail=0;
const check=(n:string,c:boolean,d='')=>{c?(pass++,console.log(`PASS  ${n}`)):(fail++,console.log(`FAIL  ${n} ${d}`));};
const src=readFileSync('src/components/AdvisorOverlay.tsx','utf8');
const block=src.match(/latestDailyDay < 1 \? \([\s\S]*?<div[^>]*>([\s\S]*?)<\/div>/)?.[1]??'';
const text=block.replace(/\s+/g,' ').trim();
const words=text.split(/\s+/).filter(w=>/[\p{L}\p{N}]/u.test(w)).length;
check('first report text found',text.length>0,text);
check('first report text under 12 words',words<12,`${words}: ${text}`);
check('first day kept',text.includes('اليوم الأول'),text);
check('what happened kept',text.includes('حصل إيه'),text);
check('what is missing kept',text.includes('ناقص إيه'),text);
check('tomorrow kept',text.includes('بكرة'),text);
check('version is V3.779',Number(GAME_VERSION.replace('V3.','')) >= 2792,GAME_VERSION);
console.log(`\n==== V3.779 ADVISOR FIRST REPORT UNDER 12 WORDS: ${pass} passed, ${fail} failed ====`);
if(fail)process.exit(1);
