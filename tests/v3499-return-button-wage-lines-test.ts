import { readFileSync } from 'fs';
import { createFreshGameState, gameReducer } from '../src/game/gameState';
import { citizenWageAmbitionView } from '../src/game/payroll';
let fails=0;const ok=(n:string,c:boolean,d='')=>{if(!c){fails++;console.log('FAIL',n,d)}else console.log('ok',n,d)};
const app=readFileSync('src/App.tsx','utf8');
ok('return button above cards',app.includes('z-[130]')&&app.includes('data-return-button'));
const s:any=createFreshGameState(99);
for(const c of s.citizens){
  const v=citizenWageAmbitionView(c,s);
  for(const line of v.linesAr)ok('wage line <12',line.split(/\s+/).filter(Boolean).length<12,line);
}
const worker=s.citizens.find((c:any)=>c.jobThemeId);
if(worker){const v=citizenWageAmbitionView(worker,s);
  ok('silver explained',v.linesAr.some(l=>l.includes('فضة')));}
let sim:any=s;const T=Date.now();
for(let i=0;i<60;i++)sim=gameReducer(sim,{type:'TICK',now:T+i*1000} as never);
ok('sim',sim.citizens.length>0);
console.log(fails?`${fails} FAIL`:'v3499 ok');process.exit(fails?1:0);
