import { readFileSync } from 'node:fs';
import { GAME_VERSION } from '../src/game/updateGuard';
import { createFreshGameState, gameReducer } from '../src/game/gameState';
let pass=0,fail=0;const ok=(n:string,c:boolean,d='')=>{c?pass++:fail++;console.log(`${c?'PASS':'FAIL'} ${n}${c?'':' '+d}`)};
// V3.2540: V3.2537 dropped the closing brace of attemptRetry() in
// the inline boot watchdog (index.html) — line 178 closed only the
// outer else, so the whole early script failed to parse and the
// 20s retry / asset-error recovery never armed.
const html=readFileSync('index.html','utf8');
ok('version at least V3.2541',
  Number(GAME_VERSION.replace('V3.', '')) >= 2541, GAME_VERSION);
ok('guard listed',readFileSync('scripts/run-tests.mjs','utf8').includes("'tests/v32540-boot-watchdog-brace-test.ts'"));
const inline=[...html.matchAll(/<script(?![^>]*\bsrc=)[^>]*>([\s\S]*?)<\/script>/g)].map(m=>m[1]);
ok('inline watchdog script present',inline.some(s=>s.includes('function attemptRetry()')));
for(const [i,src] of inline.entries()){
  let err='';
  try{ new Function(src); }catch(e:any){ err=String(e?.message??e); }
  ok(`inline script ${i} parses`,err==='',err);
}
// Brace balance inside attemptRetry itself, strings/comments aside
// (the function body carries no brace-bearing literals).
const start=html.indexOf('function attemptRetry()');
const tail=html.slice(start);
const end=tail.indexOf('setTimeout(attemptRetry, 20000);');
ok('watchdog timer after attemptRetry',start>-1&&end>-1);
const body=tail.slice(0,end);
const opens=(body.match(/\{/g)??[]).length;
const closes=(body.match(/\}/g)??[]).length;
ok('attemptRetry braces balanced',opens===closes,`opens=${opens} closes=${closes}`);
ok('attemptRetry closed before timer',/\}\s*$/.test(body.trimEnd().slice(-40))&&opens===closes);
let sim:any=createFreshGameState(1700000000000,4242);for(let i=0;i<60;i++)sim=gameReducer(sim,{type:'TICK'} as any);
ok('60 tick',Number.isFinite(sim.gold)&&sim.population>=0);
console.log(`\n${pass} passed, ${fail} failed`);if(fail)process.exit(1);
