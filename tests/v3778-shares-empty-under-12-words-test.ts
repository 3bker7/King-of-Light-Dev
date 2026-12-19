// V3.778 — shares empty-state obeys under-12-words law (owner 2026-12-17).
import { readFileSync } from 'node:fs';
import { GAME_VERSION } from '../src/game/updateGuard';
let pass=0, fail=0;
const check=(n:string,c:boolean,d='')=>{c?(pass++,console.log(`PASS  ${n}`)):(fail++,console.log(`FAIL  ${n} ${d}`));};
const src=readFileSync('src/components/SharesPanel.tsx','utf8');
const block=src.match(/records\.length === 0[\s\S]*?<p className="text-\[#6F5C43\]">([\s\S]*?)<\/p>/)?.[1]??'';
const text=block.replace(/<br\s*\/>/g,' ').replace(/\s+/g,' ').trim();
const words=text.split(/\s+/).filter(w=>/[\p{L}\p{N}]/u.test(w)).length;
check('empty shares text found',text.length>0,text);
check('empty shares text under 12 words',words<12,`${words}: ${text}`);
check('empty state kept',text.includes('لا حاجات مشتركة بعد'),text);
check('house/project estate kept',text.includes('بيت')&&text.includes('مشروع')&&text.includes('تركة'),text);
check('heir shares kept',text.includes('بأنصبة الورثة'),text);
check('version is V3.778',GAME_VERSION==='V3.778',GAME_VERSION);
console.log(`\n==== V3.778 SHARES EMPTY UNDER 12 WORDS: ${pass} passed, ${fail} failed ====`);
if(fail)process.exit(1);
