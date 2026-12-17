import { readFileSync } from 'fs';
import { createFreshGameState, gameReducer } from '../src/game/gameState';
let fails=0;const ok=(n:string,c:boolean,d='')=>{if(!c){fails++;console.log('FAIL',n,d)}else console.log('ok',n,d)};
const src=readFileSync('src/world3d/peopleAgents.ts','utf8');
const start=src.indexOf('private addFace(');
const body=src.slice(start,src.indexOf('\n  private ',start+10));
for(const bad of ['eyeGeo','noseGeo','mouthGeo','browGeo','hairGeo','beardGeo','hairBackGeo'])
  ok(`no ${bad} in face`,!body.includes(bad));
ok('scarf cover sphere',body.includes('scarfCoverGeo'));
ok('scarf drape',body.includes('scarfDrapeGeo'));
let sim:any=createFreshGameState(99);const T=Date.now();
for(let i=0;i<60;i++)sim=gameReducer(sim,{type:'TICK',now:T+i*1000} as never);
ok('sim',sim.citizens.length>0);
console.log(fails?`${fails} FAIL`:'v3497 ok');process.exit(fails?1:0);
