// V3.774 — bridge-build success toast obeys under-12-words law
// (owner 2026-12-17), joined and standalone variants alike.
import { readFileSync } from 'node:fs';
import { GAME_VERSION } from '../src/game/updateGuard';
let pass=0, fail=0;
const check=(n:string,c:boolean,d='')=>{c?(pass++,console.log(`PASS  ${n}`)):(fail++,console.log(`FAIL  ${n} ${d}`));};
const words=(s:string)=>s.split(/\s+/).filter(w=>/[\p{L}\p{N}]/u.test(w)).length;
const src=readFileSync('src/game/gameState.ts','utf8');
const joined=(src.match(/joinsBridgeIds\?\.length \?\? 0\) > 0\s*\?\s*`([^`]*)`/)?.[1]??'')
  .replace('${def.nameAr}','كوبري خشبي').replace(/\$\{[^}]*\}/g,'X').replace(/\\n/g,' ');
const alone=(src.match(/هتعبر[^`]*`/)?.[0]??'');
const standalone=(src.match(/:\s*`(اتبنى[^`]*)`, 'success'/)?.[1]??'')
  .replace('${def.nameAr}','كوبري خشبي').replace(/\$\{[^}]*\}/g,'X').replace(/\\n/g,' ');
check('version is V3.x',/^V3\.\d+$/.test(GAME_VERSION),GAME_VERSION);
check('joined toast found',joined.length>0);
check('standalone toast found',standalone.length>0,alone);
check('joined toast under 12 words',words(joined)<12,`${words(joined)} words: ${joined}`);
check('standalone toast under 12 words',words(standalone)<12,`${words(standalone)} words: ${standalone}`);
check('keeps plot cost crossing',standalone.includes('X')&&standalone.includes('ذهب')&&standalone.includes('هتعبر'),standalone);
check('keeps joined meaning',joined.includes('هيكل واحد')&&joined.includes('ذهب')&&joined.includes('هتعبر'),joined);
console.log(`\n==== V3.774 BRIDGE TOAST UNDER 12 WORDS: ${pass} passed, ${fail} failed ====`);
if(fail)process.exit(1);
