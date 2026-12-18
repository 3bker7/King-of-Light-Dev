// V3.780 — world-save unconfirmed message obeys under-12-words law (owner 2026-12-17).
import { readFileSync } from 'node:fs';
import { GAME_VERSION } from '../src/game/updateGuard';
let pass=0, fail=0;
const check=(n:string,c:boolean,d='')=>{c?(pass++,console.log(`PASS  ${n}`)):(fail++,console.log(`FAIL  ${n} ${d}`));};
const src=readFileSync('src/App.tsx','utf8');
const m=src.match(/messageAr:\s*'([^']*العالم المشترك ما أكّدش[^']*)'/);
const text=(m?.[1]??'').replace(/\\n/g,' ').replace(/\s+/g,' ').trim();
const words=text.split(/\s+/).filter(w=>/[\p{L}\p{N}]/u.test(w)).length;
check('message found',text.length>0,text);
check('message under 12 words',words<12,`${words}: ${text}`);
check('local save kept',text.includes('اتحفظ'),text);
check('unconfirmed kept',text.includes('ما أكّدش'),text);
check('retry kept',text.includes('حاول تاني'),text);
check('version is V3.780',GAME_VERSION==='V3.780',GAME_VERSION);
console.log(`\n==== V3.780 WORLD SAVE UNCONFIRMED UNDER 12 WORDS: ${pass} passed, ${fail} failed ====`);
if(fail)process.exit(1);
