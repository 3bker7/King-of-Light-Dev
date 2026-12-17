import { readFileSync } from 'fs';
import { createFreshGameState, gameReducer } from '../src/game/gameState';
import { boursePriceDealSourceView } from '../src/game/bourseView';
let fails=0;const ok=(n:string,c:boolean,d='')=>{if(!c){fails++;console.log('FAIL',n,d)}};
const s:any=createFreshGameState(99);
for(const w of [false,true])for(const line of boursePriceDealSourceView(s,w).linesAr)
  ok('bourse line <12',line.split(/\s+/).filter(Boolean).length<12,line);
const adv=readFileSync('src/game/advisor.ts','utf8');
let long=0;
for(const line of adv.split('\n'))for(const m of line.matchAll(/`([^`]*)`|'([^']*)'/g)){
  const t=(m[1]||m[2]||'').replace(/\$\{[^}]*\}/g,'X');
  if(/[\u0600-\u06ff]/.test(t)&&t.split('\\n').some(seg=>seg.split(/\s+/).filter(Boolean).length>=12))long++;
}
ok('advisor long literals 0',long===0,String(long));
let sim:any=s;const T=Date.now();
for(let i=0;i<60;i++)sim=gameReducer(sim,{type:'TICK',now:T+i*1000} as never);
ok('sim',sim.citizens.length>0);
console.log(fails?`${fails} FAIL`:'v3494 ok');process.exit(fails?1:0);
