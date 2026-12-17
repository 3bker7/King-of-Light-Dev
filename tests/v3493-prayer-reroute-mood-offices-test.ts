import { readFileSync } from 'fs';
import { createFreshGameState, gameReducer } from '../src/game/gameState';
import { citizenSatisfactionView } from '../src/game/needs';
let fails=0;const ok=(n:string,c:boolean,d='')=>{if(!c){fails++;console.log('FAIL',n,d)}else console.log('ok',n,d)};
const s:any=createFreshGameState(99);
const c={...s.citizens[0],homeCubeId:1,hotelCubeId:null,opinionOfKing:0};
const m5=citizenSatisfactionView(c,s,5),m9=citizenSatisfactionView(c,s,9);
ok('mood +5 vs +9 differ',m9.feelingDelta>m5.feelingDelta,`${m5.feelingDelta}/${m9.feelingDelta}`);
ok('mood cap',citizenSatisfactionView({...c,opinionOfKing:100},s,100).feelingDelta===15);
const agents=readFileSync('src/world3d/peopleAgents.ts','utf8');
ok('prayer reroutes interrupted attendee',agents.includes('a.prayerSessionId === session.id && this.isInPrayerFlow(a.state)'));
const offices=readFileSync('src/components/PalaceOfficesOverlay.tsx','utf8');
ok('offices backdrop target check',offices.includes('e.target === e.currentTarget'));
// one-minute simulation
let sim:any=s;const T=Date.now();
for(let i=0;i<60;i++)sim=gameReducer(sim,{type:'TICK',now:T+i*1000} as never);
ok('sim bounded',sim.citizens.length>0);
console.log(fails?`${fails} FAIL`:'v3493 ok');process.exit(fails?1:0);
